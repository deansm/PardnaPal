import { storage } from './storage';
import { addDays, isBefore, isAfter, startOfDay, endOfDay } from 'date-fns';
import { sendSMS, SMSNotification } from './twilio';

type PaymentReminderMetadata = { paymentId: number };
type PayoutReminderMetadata = { payoutId: number };

export class ReminderService {
  async checkAndSendPaymentReminders(): Promise<number> {
    const now = new Date();
    const sevenDaysAgo = addDays(now, -7);
    const threeDaysFromNow = addDays(now, 3);
    let remindersSent = 0;
    
    // Get all payments due from 7 days ago to 3 days from now (captures overdue + upcoming)
    const allPayments = await storage.getPaymentsDueBetween(
      startOfDay(sevenDaysAgo),
      endOfDay(threeDaysFromNow)
    );
    
    for (const payment of allPayments) {
      const group = await storage.getGroup(payment.groupId);
      const member = await storage.getGroupMember(payment.memberId);
      
      if (!group || !member || !member.userId) continue;
      
      // Check if payment is overdue
      if (isBefore(payment.dueDate, startOfDay(now)) && payment.status === 'pending') {
        // Send late payment notification
        const existingNotification = await storage.getNotificationsByUserId(member.userId, 50);
        const alreadyNotified = existingNotification.some(n => {
          if (n.type !== 'payment_late' || !n.createdAt) return false;
          const metadata = n.metadata as PaymentReminderMetadata | null;
          return (
            metadata?.paymentId === payment.id &&
            isAfter(new Date(n.createdAt), addDays(now, -1)) // Sent in last 24h
          );
        });
        
        if (!alreadyNotified) {
          const notificationMessage = `Your payment of $${payment.amount} for ${group.name} is overdue. Please make your payment as soon as possible.`;
          
          await storage.createNotification({
            userId: member.userId,
            groupId: payment.groupId,
            type: 'payment_late',
            title: 'Payment Overdue',
            message: notificationMessage,
            actionUrl: `/group/${payment.groupId}`,
            metadata: { paymentId: payment.id },
            isRead: false,
          });
          
          // Send SMS if enabled and phone number available
          const user = await storage.getUserById(member.userId);
          if (user?.smsNotificationsEnabled && user?.phone) {
            await sendSMS({
              to: user.phone,
              message: `Pardna Alert: ${notificationMessage}`
            });
          }
          
          remindersSent++;
        }
      } 
      // Check if payment is due soon (within 3 days)
      else if (payment.status === 'pending') {
        const existingNotification = await storage.getNotificationsByUserId(member.userId, 50);
        const alreadyNotified = existingNotification.some(n => {
          if (n.type !== 'payment_reminder' || !n.createdAt) return false;
          const metadata = n.metadata as PaymentReminderMetadata | null;
          return (
            metadata?.paymentId === payment.id &&
            isAfter(new Date(n.createdAt), addDays(now, -3)) // Sent in last 72h
          );
        });
        
        if (!alreadyNotified) {
          const daysUntilDue = Math.ceil(
            (payment.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          
          const notificationMessage = `Your payment of $${payment.amount} for ${group.name} is due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}.`;
          
          await storage.createNotification({
            userId: member.userId,
            groupId: payment.groupId,
            type: 'payment_reminder',
            title: 'Payment Due Soon',
            message: notificationMessage,
            actionUrl: `/group/${payment.groupId}`,
            metadata: { paymentId: payment.id },
            isRead: false,
          });
          
          // Send SMS if enabled and phone number available
          const user = await storage.getUserById(member.userId);
          if (user?.smsNotificationsEnabled && user?.phone) {
            await sendSMS({
              to: user.phone,
              message: `Pardna Reminder: ${notificationMessage}`
            });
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
