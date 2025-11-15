import { storage } from './storage';
import { addDays, isBefore, isAfter, startOfDay, endOfDay } from 'date-fns';
import { sendSMS, SMSNotification } from './twilio';

type PaymentReminderMetadata = { paymentId: number };
type PayoutReminderMetadata = { payoutId: number };

export class ReminderService {
  async checkAndSendPaymentReminders(): Promise<number> {
    const now = new Date();
    const sevenDaysAgo = addDays(now, -7);
    const tomorrow = addDays(now, 1);
    let remindersSent = 0;
    
    // Get all payments due from 7 days ago to tomorrow (captures overdue + due today/tomorrow)
    const allPayments = await storage.getPaymentsDueBetween(
      startOfDay(sevenDaysAgo),
      endOfDay(tomorrow)
    );
    
    for (const payment of allPayments) {
      const group = await storage.getGroup(payment.groupId);
      const member = await storage.getGroupMember(payment.memberId);
      
      if (!group || !member || !member.userId) continue;
      
      const daysSincedue = Math.floor(
        (now.getTime() - payment.dueDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      const daysUntilDue = Math.floor(
        (payment.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Skip if payment is already paid
      if (payment.status !== 'pending') continue;
      
      let reminderType: 'payment_due_today' | 'payment_late_1day' | 'payment_late_3days' | 'payment_reminder' | null = null;
      let title = '';
      let message = '';
      let urgency: 'low' | 'medium' | 'high' | 'critical' = 'low';
      
      // Determine which reminder to send based on escalation pattern
      if (daysUntilDue === 0) {
        // Payment due today
        reminderType = 'payment_due_today';
        title = 'Payment Due Today!';
        message = `Your payment of $${payment.amount} for ${group.name} is due TODAY. Please make your payment immediately.`;
        urgency = 'high';
      } else if (daysSincedue === 1) {
        // 1 day overdue
        reminderType = 'payment_late_1day';
        title = 'Payment Overdue - 1 Day Late';
        message = `URGENT: Your payment of $${payment.amount} for ${group.name} is now 1 day overdue. This affects all group members. Please pay immediately.`;
        urgency = 'critical';
      } else if (daysSincedue === 3) {
        // 3 days overdue
        reminderType = 'payment_late_3days';
        title = 'FINAL NOTICE - Payment 3 Days Overdue';
        message = `CRITICAL: Your payment of $${payment.amount} for ${group.name} is now 3 DAYS OVERDUE. Your late payment is impacting the entire group. Immediate action required.`;
        urgency = 'critical';
      } else if (daysUntilDue === 3) {
        // 3 days before due date (existing reminder)
        reminderType = 'payment_reminder';
        title = 'Payment Due Soon';
        message = `Your payment of $${payment.amount} for ${group.name} is due in 3 days.`;
        urgency = 'low';
      }
      
      if (reminderType) {
        // Check if we've already sent this specific reminder
        const existingNotifications = await storage.getNotificationsByUserId(member.userId, 100);
        const alreadySentToday = existingNotifications.some(n => {
          if (!n.createdAt) return false;
          const metadata = n.metadata as PaymentReminderMetadata | null;
          // Check if we sent this exact type of reminder for this payment in the last 20 hours
          return (
            metadata?.paymentId === payment.id &&
            n.message?.includes(message.substring(0, 30)) && // Check message similarity
            isAfter(new Date(n.createdAt), addDays(now, -0.83)) // Sent in last 20 hours
          );
        });
        
        if (!alreadySentToday) {
          // Create notification for the late member
          await storage.createNotification({
            userId: member.userId,
            groupId: payment.groupId,
            type: urgency === 'critical' ? 'payment_late' : 'payment_reminder',
            title,
            message,
            actionUrl: `/submit-payment/${payment.groupId}/${payment.id}`,
            metadata: { 
              paymentId: payment.id,
              reminderType,
              daysLate: daysSincedue > 0 ? daysSincedue : undefined
            },
            isRead: false,
          });
          
          // Send SMS if enabled and payment is urgent
          const user = await storage.getUserById(member.userId);
          if (user?.smsNotificationsEnabled && user?.phone && urgency !== 'low') {
            await sendSMS({
              to: user.phone,
              message: `Pardna ${urgency === 'critical' ? 'URGENT' : 'Alert'}: ${message}`
            });
          }
          
          // For late payments, notify ALL group members (except the late payer)
          if (daysSincedue > 0) {
            const allMembers = await storage.getGroupMembers(payment.groupId);
            for (const otherMember of allMembers) {
              if (otherMember.userId && otherMember.userId !== member.userId) {
                const lateUser = await storage.getUserById(member.userId);
                const lateNotificationMessage = daysSincedue === 1 
                  ? `${lateUser?.firstName || 'A member'}'s payment of $${payment.amount} is now 1 day overdue.`
                  : `ALERT: ${lateUser?.firstName || 'A member'}'s payment is now ${daysSincedue} days overdue. This may affect payout schedules.`;
                
                await storage.createNotification({
                  userId: otherMember.userId,
                  groupId: payment.groupId,
                  type: 'payment_late',
                  title: `Group Member Payment Late`,
                  message: lateNotificationMessage,
                  actionUrl: `/group/${payment.groupId}`,
                  metadata: { 
                    paymentId: payment.id,
                    lateMemberId: member.userId,
                    daysLate: daysSincedue
                  },
                  isRead: false,
                });
              }
            }
          }
          
          remindersSent++;
        }
      }
    }
    
    return remindersSent;
  }
  
  async checkAndSendPayoutReminders(): Promise<number> {
    const now = new Date();
    const threeDaysFromNow = addDays(now, 3);
    let remindersSent = 0;
    
    // Get all upcoming scheduled payouts
    const upcomingPayouts = await storage.getPayoutsScheduledBetween(
      startOfDay(now),
      endOfDay(threeDaysFromNow)
    );
    
    for (const payout of upcomingPayouts) {
      if (payout.status !== 'scheduled') continue;
      
      const group = await storage.getGroup(payout.groupId);
      const member = await storage.getGroupMember(payout.memberId);
      
      if (!group || !member || !member.userId) continue;
      
      const existingNotification = await storage.getNotificationsByUserId(member.userId, 50);
      const alreadyNotified = existingNotification.some(n => {
        if (n.type !== 'payout_upcoming' || !n.createdAt) return false;
        const metadata = n.metadata as PayoutReminderMetadata | null;
        return (
          metadata?.payoutId === payout.id &&
          isAfter(new Date(n.createdAt), addDays(now, -3)) // Sent in last 3 days
        );
      });
      
      if (!alreadyNotified) {
        const daysUntilPayout = Math.ceil(
          (payout.scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        
        await storage.createNotification({
          userId: member.userId,
          groupId: payout.groupId,
          type: 'payout_upcoming',
          title: 'Payout Coming Soon',
          message: `You will receive a payout of $${payout.amount} from ${group.name} in ${daysUntilPayout} day${daysUntilPayout === 1 ? '' : 's'}.`,
          actionUrl: `/group/${payout.groupId}`,
          metadata: { payoutId: payout.id },
          isRead: false,
        });
        remindersSent++;
      }
    }
    
    return remindersSent;
  }
  
  async runAllReminderChecks(): Promise<{ paymentReminders: number; payoutReminders: number }> {
    const paymentReminders = await this.checkAndSendPaymentReminders();
    const payoutReminders = await this.checkAndSendPayoutReminders();
    
    return {
      paymentReminders,
      payoutReminders,
    };
  }
}

export const reminderService = new ReminderService();
