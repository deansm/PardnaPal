import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import { users, userSubscriptions, groups, payments, groupMembers, memberMetrics, appRatings, satisfactionSurveys, betaInviteCodes, betaCodeRedemptions, referrals } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { setupWebSocketServer, wsServer } from "./websocket";
import { calculateTrustScore, updateMemberMetrics, getTrustScoreBreakdown } from "./trustScore";
import { twoFactorService } from "./twoFactorService";
import { dataPrivacyService } from "./dataPrivacyService";
import { consentService } from "./consentService";
import { complianceService } from "./complianceService";
import { auditService } from "./auditService";
import { ReceiptService } from "./receiptService";
import { emailService } from "./emailService";
import { registerSubscriptionRoutes } from "./subscriptionRoutes";
import { canCreateGroup, canAddGroupMembers, getUserPlanLimits, calculateTransactionFee } from "./featureGating";
import { isAdmin } from "./adminAuth";
import Stripe from "stripe";
import {
  insertAppRatingSchema,
  insertSatisfactionSurveySchema,
  insertGroupSchema, 
  insertGroupMemberSchema, 
  insertPaymentSchema, 
  updatePaymentSchema,
  insertUserProfileSchema,
  insertInvitationSchema,
  updateInvitationSchema,
  insertMemberMetricSchema,
  insertPaymentEventSchema,
  insertMessageSchema,
  updateMessageSchema,
  insertNotificationSchema,
  updateNotificationSchema,
  insertVideoMeetingSchema,
  insertMemberVerificationSchema,
  insertBlacklistSchema,
  insertReferenceSchema,
  insertInsuranceFundSchema,
  insertInsuranceContributionSchema,
  insertInsuranceClaimSchema
} from "@shared/schema";
import { z } from "zod";

// Custom error class for validation errors with HTTP status codes
class ValidationError extends Error {
  constructor(public message: string, public statusCode: number = 400) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Validation schemas for new launch features
const generateBetaCodesSchema = z.object({
  count: z.number().int().min(1).max(100).default(1),
  maxUses: z.number().int().min(1).max(1000).default(1),
  groupLimit: z.number().int().min(1).max(100).default(3),
  expiresIn: z.number().int().min(1).max(365).nullable().optional(),
  notes: z.string().max(500).optional().default(''),
});

const validateBetaCodeSchema = z.object({
  code: z.string().min(1).max(50),
});

const trackReferralSchema = z.object({
  referralCode: z.string().min(1).max(20),
  email: z.string().email().optional(),
});

const updateLocationSchema = z.object({
  country: z.string().max(100).optional(),
  region: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  timezone: z.string().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  locationShared: z.boolean().optional(),
});

// Initialize Stripe if configured
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-10-29.clover" })
  : null;

// Initialize Receipt service
const receiptService = new ReceiptService();

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Group routes
  app.get('/api/groups', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Get all groups where user is creator OR member
      const groups = await storage.getAllUserGroups(userId);
      res.json(groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  app.get('/api/groups/:id', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.id);
      const group = await storage.getGroup(groupId);
      
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }

      // Check if user is the creator or a member (without fetching all members)
      const userId = req.user.claims.sub;
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }

      res.json(group);
    } catch (error) {
      console.error("Error fetching group:", error);
      res.status(500).json({ message: "Failed to fetch group" });
    }
  });

  app.post('/api/groups', isAuthenticated, canCreateGroup, canAddGroupMembers, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("Creating group with data:", JSON.stringify(req.body, null, 2));
      console.log("User ID:", userId);
      
      const groupData = insertGroupSchema.parse({
        ...req.body,
        createdById: userId,
      });
      
      console.log("Parsed group data:", JSON.stringify(groupData, null, 2));
      const group = await storage.createGroup(groupData);
      
      // Check if AML review is required for this group
      const amlCheck = await complianceService.checkAmlRequirement(
        group.id,
        parseFloat(group.handAmount),
        group.totalMembers
      );
      
      if (amlCheck.required) {
        console.log(`AML review triggered for group ${group.id}: ${amlCheck.triggerReason}, total amount: $${amlCheck.totalAmount}`);
        await complianceService.createAmlReview(
          group.id,
          parseFloat(group.handAmount),
          group.totalMembers,
          amlCheck.triggerReason!
        );
      }
      
      res.status(201).json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Zod validation error:", JSON.stringify(error.errors, null, 2));
        return res.status(400).json({ message: "Invalid group data", errors: error.errors });
      }
      console.error("Error creating group:", error);
      res.status(500).json({ message: "Failed to create group" });
    }
  });

  // Group member routes
  app.get('/api/groups/:id/members', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Verify user is the creator or a member (without fetching all members first)
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Only fetch members after authorization check passes
      const members = await storage.getGroupMembers(groupId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching group members:", error);
      res.status(500).json({ message: "Failed to fetch group members" });
    }
  });

  app.post('/api/groups/:id/members', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const memberData = insertGroupMemberSchema.parse({
        ...req.body,
        groupId,
      });
      
      const member = await storage.createGroupMember(memberData);
      res.status(201).json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid member data", errors: error.errors });
      }
      console.error("Error adding group member:", error);
      res.status(500).json({ message: "Failed to add group member" });
    }
  });

  // Payment routes
  app.get('/api/groups/:id/payments', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Verify user is a member of the group (transparency - all members can see payment status)
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      // Check if user is creator or member
      const members = await storage.getGroupMembers(groupId);
      const isMember = members.some(m => m.userId === userId);
      
      if (!isMember && group.createdById !== userId) {
        return res.status(403).json({ message: "You must be a group member to view payments" });
      }
      
      const payments = await storage.getPaymentsByGroupId(groupId);
      
      // Mark payments as late if they're overdue and still pending
      const now = new Date();
      const paymentsWithLateStatus = payments.map(payment => ({
        ...payment,
        // If payment is pending and past due date, mark as late
        status: payment.status === 'pending' && new Date(payment.dueDate) < now 
          ? 'late' as const
          : payment.status
      }));
      
      res.json(paymentsWithLateStatus);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.post('/api/payments', isAuthenticated, async (req: any, res) => {
    try {
      const paymentData = insertPaymentSchema.parse(req.body);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group that this payment belongs to
      const group = await storage.getGroup(paymentData.groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const payment = await storage.createPayment(paymentData);
      res.status(201).json(payment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid payment data", errors: error.errors });
      }
      console.error("Error creating payment:", error);
      res.status(500).json({ message: "Failed to create payment" });
    }
  });

  app.patch('/api/payments/:id', isAuthenticated, async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Get the existing payment to verify ownership
      const existingPayment = await storage.getPayment(paymentId);
      if (!existingPayment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      
      // Verify user owns the group
      const group = await storage.getGroup(existingPayment.groupId);
      if (!group || group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Validate the update payload - only allowed fields can be updated
      const updateData = updatePaymentSchema.parse(req.body);
      
      // Now update the payment with validated fields
      const payment = await storage.updatePayment(paymentId, updateData);
      res.json(payment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid payment data", errors: error.errors });
      }
      console.error("Error updating payment:", error);
      res.status(500).json({ message: "Failed to update payment" });
    }
  });

  // Payment confirmation route (for banker to confirm receipt)
  app.patch('/api/payments/:id/confirm', isAuthenticated, async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Get the existing payment
      const existingPayment = await storage.getPayment(paymentId);
      if (!existingPayment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      
      // Verify user is the group creator (banker)
      const group = await storage.getGroup(existingPayment.groupId);
      if (!group || group.createdById !== userId) {
        return res.status(403).json({ message: "Only the group banker can confirm payments" });
      }
      
      // Update payment confirmation status
      const { confirmed, confirmedDate, notes, status } = req.body;
      
      const updateData: any = {};
      if (confirmed !== undefined) updateData.confirmed = confirmed;
      if (confirmedDate !== undefined) updateData.confirmedDate = new Date(confirmedDate);
      if (notes !== undefined) updateData.notes = notes;
      if (status !== undefined) updateData.status = status;
      
      const payment = await storage.updatePayment(paymentId, updateData);
      
      // Get member for transaction fee calculation
      const member = await storage.getGroupMember(existingPayment.memberId);
      
      // Calculate and record transaction fee if payment is confirmed
      let transactionFee = null;
      if (confirmed && member?.userId) {
        const feeCalculation = await calculateTransactionFee(
          member.userId,
          parseFloat(existingPayment.amount.toString())
        );
        
        if (feeCalculation.feeAmount > 0) {
          transactionFee = await storage.createTransactionFee({
            userId: member.userId,
            groupId: existingPayment.groupId,
            paymentId: existingPayment.id,
            paymentAmount: existingPayment.amount.toString(),
            feePercent: feeCalculation.feePercent.toString(),
            feeAmount: feeCalculation.feeAmount.toString(),
            status: 'collected',
          });
        }
      }
      
      // Create notification for the member
      if (member?.userId) {
        const feeMessage = transactionFee 
          ? ` A transaction fee of $${transactionFee.feeAmount} (${transactionFee.feePercent}%) was applied.`
          : '';
        
        await storage.createNotification({
          userId: member.userId,
          groupId: existingPayment.groupId,
          type: confirmed ? 'payment_confirmed' : 'payment_rejected',
          title: confirmed ? 'Payment Confirmed' : 'Payment Rejected',
          message: confirmed 
            ? `Your payment of $${existingPayment.amount} for ${group.name} has been confirmed by the banker.${feeMessage}`
            : `Your payment of $${existingPayment.amount} for ${group.name} was rejected. Please contact the banker.`,
          actionUrl: `/group/${existingPayment.groupId}`,
          metadata: { paymentId, transactionFeeId: transactionFee?.id },
          isRead: false,
        });
      }
      
      // Generate and send receipt if payment is confirmed as paid
      if (confirmed && status === 'paid' && member && group) {
        try {
          // Generate receipt number
          const receiptNumber = receiptService.generateReceiptNumber();
          
          // Generate PDF receipt
          const receiptPdf = await receiptService.generateReceipt({
            receiptNumber,
            payment: { ...existingPayment, ...updateData },
            group,
            member,
          });
          
          // Store receipt in database
          const paymentAmount = parseFloat(existingPayment.amount.toString());
          const lateFee = parseFloat(existingPayment.lateFeeApplied?.toString() || '0');
          const totalAmount = paymentAmount + lateFee;
          
          const receiptRecord = await storage.createPaymentReceipt({
            paymentId: existingPayment.id,
            groupId: existingPayment.groupId,
            memberId: existingPayment.memberId,
            receiptNumber,
            pdfGenerated: true,
            emailSent: false,
            emailTo: member.email,
            amount: paymentAmount.toString(),
            lateFee: lateFee.toString(),
            totalAmount: totalAmount.toString(),
            paymentMethod: existingPayment.paymentMethod,
            transactionId: existingPayment.externalTransactionId || existingPayment.stripePaymentId || existingPayment.paypalTransactionId,
            paidDate: existingPayment.paidDate || new Date(),
          });
          
          // Send receipt via email
          const emailSent = await emailService.sendReceiptEmail(
            { ...existingPayment, ...updateData },
            group,
            member,
            receiptPdf,
            receiptNumber
          );
          
          // Update payment with receipt info
          if (emailSent) {
            await storage.updatePayment(paymentId, {
              receiptSentAt: new Date(),
            });
          }
        } catch (receiptError) {
          console.error('Error generating/sending receipt:', receiptError);
          // Don't fail the whole request if receipt generation fails
        }
      }
      
      // Broadcast payment update via WebSocket
      if (wsServer) {
        wsServer.broadcastPaymentUpdate(existingPayment.groupId, {
          paymentId,
          status: status || existingPayment.status,
          confirmed,
          confirmedDate,
        });
      }
      
      // TODO: If payment was confirmed, check if cycle is complete
      // This would require implementing cycle progression logic
      
      res.json(payment);
    } catch (error) {
      console.error("Error confirming payment:", error);
      res.status(500).json({ message: "Failed to confirm payment" });
    }
  });

  // Manual payment submission route (for non-Stripe payments)
  app.post('/api/payments/:id/manual-payment', isAuthenticated, async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const { paymentMethod, externalTransactionId, notes } = req.body;
      
      // Get the existing payment
      const existingPayment = await storage.getPayment(paymentId);
      if (!existingPayment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      
      // Get group and member info
      const group = await storage.getGroup(existingPayment.groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const member = await storage.getGroupMember(existingPayment.memberId);
      if (!member || member.userId !== userId) {
        return res.status(403).json({ message: "You can only submit your own payments" });
      }
      
      // Update payment with manual payment details
      const payment = await storage.updatePayment(paymentId, {
        paymentMethod,
        externalTransactionId,
        notes: notes || `Manual payment via ${paymentMethod}`,
        paidDate: new Date(),
        status: 'pending', // Requires banker confirmation
      });
      
      // Create audit log
      await auditService.createAuditLog({
        userId,
        action: 'payment.manual_submitted',
        entityType: 'payment',
        entityId: paymentId.toString(),
        metadata: {
          paymentMethod,
          externalTransactionId,
          amount: existingPayment.amount.toString(),
          groupId: existingPayment.groupId,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      
      // Notify the banker
      await storage.createNotification({
        userId: group.createdById,
        groupId: existingPayment.groupId,
        type: 'payment_pending',
        title: 'Payment Pending Confirmation',
        message: `${member.name} submitted a payment of $${existingPayment.amount} via ${paymentMethod}. Please confirm receipt.`,
        actionUrl: `/group/${existingPayment.groupId}`,
        metadata: { 
          paymentId: existingPayment.id,
          paymentMethod,
          transactionId: externalTransactionId,
        },
        isRead: false,
      });
      
      res.json({ payment, message: 'Payment submitted successfully. Awaiting banker confirmation.' });
    } catch (error) {
      console.error("Error submitting manual payment:", error);
      res.status(500).json({ message: "Failed to submit manual payment" });
    }
  });

  // Payout routes
  app.post('/api/payouts/:id/confirm', isAuthenticated, async (req: any, res) => {
    try {
      const payoutId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Get the existing payout
      const existingPayout = await storage.getPayout(payoutId);
      if (!existingPayout) {
        return res.status(404).json({ message: "Payout not found" });
      }
      
      // Verify user is the group creator (banker)
      const group = await storage.getGroup(existingPayout.groupId);
      if (!group || group.createdById !== userId) {
        return res.status(403).json({ message: "Only the group banker can confirm payouts" });
      }
      
      // Get member information
      const member = await storage.getGroupMember(existingPayout.memberId);
      if (!member) {
        return res.status(404).json({ message: "Member not found" });
      }
      
      // Extract confirmation data from request
      const { paymentMethod, notes, cycleNumber } = req.body;
      
      // Generate receipt number and calculate amount
      const receiptNumber = receiptService.generatePayoutReceiptNumber();
      const payoutAmount = parseFloat(existingPayout.amount.toString());
      const paidDate = new Date();
      
      try {
        // Step 1: Generate PDF receipt (before database transaction)
        const receiptPdf = await receiptService.generatePayoutReceipt({
          receiptNumber,
          payout: existingPayout,
          group,
          member,
          cycleNumber,
        });
        
        // Step 2: Execute atomic database transaction
        const { payout, receipt } = await storage.confirmPayoutWithReceipt(
          payoutId,
          {
            status: 'paid',
            paidDate,
            receiptNumber,
            confirmedBy: userId,
            paymentMethod: paymentMethod || 'Manual',
            notes: notes || existingPayout.notes,
          },
          {
            payoutId: existingPayout.id,
            groupId: existingPayout.groupId,
            memberId: existingPayout.memberId,
            receiptNumber,
            pdfGenerated: true,
            emailSent: false,
            emailTo: member.email || null,
            amount: payoutAmount.toString(),
            paymentMethod: paymentMethod || 'Manual',
            paidDate,
            cycleNumber,
          }
        );
        
        // Step 3: Send email (optional - failure acceptable if member has no email)
        let emailSent = false;
        let emailError: string | null = null;
        
        if (member.email) {
          try {
            emailSent = await emailService.sendPayoutReceiptEmail(
              payout,
              group,
              member,
              receiptPdf,
              receiptNumber
            );
            
            // Update payout with receipt sent timestamp if successful
            if (emailSent) {
              await storage.updatePayout(payoutId, {
                receiptSentAt: new Date(),
              });
            } else {
              emailError = 'Email delivery failed';
            }
          } catch (err) {
            console.error('Email sending error:', err);
            emailError = err instanceof Error ? err.message : 'Unknown email error';
          }
        }
        
        // Step 4: Create notification for the member
        if (member.userId) {
          await storage.createNotification({
            userId: member.userId,
            groupId: existingPayout.groupId,
            type: 'payout_confirmed',
            title: 'Payout Distributed',
            message: `Your payout of $${payoutAmount.toFixed(2)} from ${group.name} has been distributed by the banker.`,
            actionUrl: `/group/${existingPayout.groupId}`,
            metadata: { payoutId, receiptNumber },
            isRead: false,
          });
        }
        
        // Step 5: Create audit log
        await auditService.createAuditLog({
          userId,
          action: 'payout.confirmed',
          entityType: 'payout',
          entityId: payoutId.toString(),
          metadata: {
            paymentMethod: paymentMethod || 'Manual',
            amount: payoutAmount.toString(),
            groupId: existingPayout.groupId,
            memberId: existingPayout.memberId,
            receiptNumber,
            cycleNumber,
            emailSent,
            emailError,
          },
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });
        
        // Step 6: Return structured response
        res.json({ 
          payout, 
          receipt,
          emailSent,
          emailError,
          hasEmail: !!member.email,
          message: !member.email
            ? 'Payout confirmed successfully (member has no email address)'
            : emailSent 
              ? 'Payout confirmed and receipt sent successfully' 
              : `Payout confirmed but email delivery failed: ${emailError}`
        });
      } catch (error) {
        console.error('Error during payout confirmation:', error);
        return res.status(500).json({ 
          message: 'Failed to confirm payout',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    } catch (error) {
      console.error("Error confirming payout:", error);
      return res.status(500).json({ message: "Failed to confirm payout" });
    }
  });

  // Stripe Payment Routes
  app.post('/api/stripe/create-payment-intent', isAuthenticated, async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Payment system not configured" });
      }

      const userId = req.user.claims.sub;
      const { paymentId, amount, groupId } = req.body;

      // Verify the payment exists and belongs to the user
      const payment = await storage.getPayment(paymentId);
      if (!payment) {
        return res.status(404).json({ message: "Payment not found" });
      }

      // Verify user is a member of the group
      const isMember = await storage.isUserGroupMember(groupId, userId);
      if (!isMember) {
        return res.status(403).json({ message: "You are not a member of this group" });
      }

      // Create a payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: 'usd',
        metadata: {
          paymentId: paymentId.toString(),
          groupId: groupId.toString(),
          userId,
        },
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Failed to create payment intent" });
    }
  });

  app.post('/api/stripe/webhook', async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Payment system not configured" });
      }

      const sig = req.headers['stripe-signature'];
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      if (!webhookSecret) {
        // If no webhook secret is configured, skip webhook processing
        return res.status(200).json({ received: true });
      }

      let event: Stripe.Event;
      
      try {
        event = stripe.webhooks.constructEvent(req.body, sig as string, webhookSecret);
      } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }

      // Handle the event
      switch (event.type) {
        case 'payment_intent.succeeded':
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          const { paymentId, groupId, userId } = paymentIntent.metadata;
          
          // Update payment status to paid
          await storage.updatePayment(parseInt(paymentId), {
            status: 'paid',
            paidDate: new Date(),
            paymentMethod: 'stripe',
          });

          // Create notification for group banker
          const group = await storage.getGroup(parseInt(groupId));
          if (group) {
            await storage.createNotification({
              userId: group.createdById,
              groupId: parseInt(groupId),
              type: 'payment_received',
              title: 'Payment Received',
              message: `A payment has been received for ${group.name}`,
              actionUrl: `/group/${groupId}`,
              metadata: { paymentId: parseInt(paymentId) },
              isRead: false,
            });

            // Update member metrics for on-time payment
            const members = await storage.getGroupMembers(parseInt(groupId));
            const member = members.find(m => m.userId === userId);
            if (member) {
              await updateMemberMetrics(userId, parseInt(groupId), paymentIntent.amount / 100, true);
            }

            // Broadcast payment update via WebSocket
            if (wsServer) {
              wsServer.broadcastPaymentUpdate(parseInt(groupId), {
                paymentId: parseInt(paymentId),
                status: 'paid',
                memberId: member?.id,
                amount: paymentIntent.amount / 100,
                paidDate: new Date().toISOString(),
              });
            }
          }
          
          break;
        
        case 'payment_intent.payment_failed':
          const failedPayment = event.data.object as Stripe.PaymentIntent;
          const failedMetadata = failedPayment.metadata;
          console.error('Payment failed:', failedPayment.id);
          
          if (failedMetadata.paymentId && failedMetadata.groupId && failedMetadata.userId) {
            const failedGroup = await storage.getGroup(parseInt(failedMetadata.groupId));
            if (failedGroup) {
              await storage.createNotification({
                userId: failedMetadata.userId,
                groupId: parseInt(failedMetadata.groupId),
                type: 'payment_failed',
                title: 'Payment Failed',
                message: `Your payment of $${(failedPayment.amount / 100).toFixed(2)} for ${failedGroup.name} could not be processed. Please try again or use a different payment method.`,
                actionUrl: `/submit-payment/${failedMetadata.paymentId}`,
                metadata: { paymentId: parseInt(failedMetadata.paymentId), reason: failedPayment.last_payment_error?.message },
                isRead: false,
              });
            }
          }
          break;
        
        default:
          console.log(`Unhandled event type ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  // Dashboard stats route
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const groups = await storage.getGroupsByUserId(userId);
      
      // Calculate stats
      let totalMembers = 0;
      let totalContributions = 0;
      let pendingPayments = 0;
      
      for (const group of groups) {
        const members = await storage.getGroupMembers(group.id);
        totalMembers += members.length;
        
        const payments = await storage.getPaymentsByGroupId(group.id);
        for (const payment of payments) {
          if (payment.status === 'paid') {
            totalContributions += parseFloat(payment.amount);
          } else if (payment.status === 'pending') {
            pendingPayments++;
          }
        }
      }
      
      res.json({
        totalGroups: groups.length,
        totalMembers,
        totalContributions,
        pendingPayments,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // User Profile routes
  app.get('/api/profile/me', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getUserProfile(userId);
      
      // Create profile if it doesn't exist
      if (!profile) {
        profile = await storage.upsertUserProfile({ userId });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.get('/api/profiles/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const profile = await storage.getUserProfile(userId);
      
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.post('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profileData = insertUserProfileSchema.parse({
        ...req.body,
        userId,
      });
      
      const profile = await storage.upsertUserProfile(profileData);
      res.status(201).json(profile);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid profile data", errors: error.errors });
      }
      console.error("Error creating profile:", error);
      res.status(500).json({ message: "Failed to create profile" });
    }
  });

  app.patch('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Prevent userId from being modified by client input
      const updates = insertUserProfileSchema.omit({ userId: true }).partial().parse(req.body);
      
      const profile = await storage.updateUserProfile(userId, updates);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid profile data", errors: error.errors });
      }
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Invitation routes
  app.post('/api/groups/:groupId/invitations', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Check if group is full
      const members = await storage.getGroupMembers(groupId);
      if (members.length >= group.totalMembers) {
        return res.status(400).json({ message: "Group is full" });
      }
      
      // Set expiration to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      const invitationData = insertInvitationSchema.parse({
        ...req.body,
        groupId,
        invitedBy: userId,
        position: members.length + 1,
        expiresAt,
      });
      
      const invitation = await storage.createInvitation(invitationData);
      res.status(201).json(invitation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid invitation data", errors: error.errors });
      }
      console.error("Error creating invitation:", error);
      res.status(500).json({ message: "Failed to create invitation" });
    }
  });

  app.get('/api/invitations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { status, groupId } = req.query;
      
      let invitations;
      
      if (groupId) {
        invitations = await storage.getInvitationsByGroupId(parseInt(groupId as string));
      } else {
        // Get invitations for current user (both sent and received)
        const receivedInvitations = await storage.getInvitationsByUserId(userId);
        
        // Also check for pending invitations by email/phone
        const user = await storage.getUser(userId);
        const pendingByContact = user?.email 
          ? await storage.getPendingInvitationsForUser(user.email)
          : [];
        
        // Merge and deduplicate
        const invitationMap = new Map();
        [...receivedInvitations, ...pendingByContact].forEach(inv => {
          invitationMap.set(inv.id, inv);
        });
        invitations = Array.from(invitationMap.values());
      }
      
      // Filter by status if provided
      if (status) {
        invitations = invitations.filter((inv: any) => inv.status === status);
      }
      
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching invitations:", error);
      res.status(500).json({ message: "Failed to fetch invitations" });
    }
  });

  // Get single invitation by ID
  app.get('/api/invitations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const invitation = await storage.getInvitation(invitationId);
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      // Verify this invitation is for or from the current user
      const isForUser = invitation.invitedUserId === userId ||
                        invitation.invitedEmail === user?.email ||
                        invitation.invitedBy === userId;
      
      if (!isForUser) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(invitation);
    } catch (error) {
      console.error("Error fetching invitation:", error);
      res.status(500).json({ message: "Failed to fetch invitation" });
    }
  });

  // Get group details for pending invitation (allows invited users to view agreement)
  app.get('/api/invitations/:id/group', isAuthenticated, async (req: any, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const invitation = await storage.getInvitation(invitationId);
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      // Verify this invitation is for the current user
      const isForUser = invitation.invitedUserId === userId ||
                        invitation.invitedEmail === user?.email;
      
      if (!isForUser) {
        return res.status(403).json({ message: "This invitation is not for you" });
      }
      
      // Get group details
      const group = await storage.getGroup(invitation.groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      res.json(group);
    } catch (error) {
      console.error("Error fetching group for invitation:", error);
      res.status(500).json({ message: "Failed to fetch group details" });
    }
  });

  app.post('/api/invitations/:id/accept', isAuthenticated, async (req: any, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const invitation = await storage.getInvitation(invitationId);
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      // Verify this invitation is for the current user
      const isForUser = invitation.invitedUserId === userId ||
                        invitation.invitedEmail === user?.email;
      
      if (!invitation.invitedUserId && invitation.invitedEmail === user?.email) {
        // First time accepting - link invitation to user
        await storage.updateInvitation(invitationId, { invitedUserId: userId });
      } else if (!isForUser) {
        return res.status(403).json({ message: "This invitation is not for you" });
      }
      
      if (invitation.status !== 'pending') {
        return res.status(400).json({ message: "Invitation already responded to" });
      }
      
      // Check if invitation expired
      if (invitation.expiresAt && new Date(invitation.expiresAt) < new Date()) {
        await storage.updateInvitation(invitationId, { 
          status: 'expired',
          respondedAt: new Date()
        });
        return res.status(400).json({ message: "Invitation has expired" });
      }
      
      // Update invitation status
      const updatedInvitation = await storage.updateInvitation(invitationId, {
        status: 'accepted',
        invitedUserId: userId,
        respondedAt: new Date(),
      });
      
      // Add user as group member
      const newMember = await storage.createGroupMember({
        groupId: invitation.groupId,
        userId: userId,
        name: invitation.invitedName,
        email: invitation.invitedEmail || undefined,
        phone: invitation.invitedPhone || undefined,
        position: invitation.position!,
        status: 'active',
      });
      
      // Now check if group is full after member was successfully added
      const group = await storage.getGroup(invitation.groupId);
      const allMembers = await storage.getGroupMembers(invitation.groupId);
      
      console.log(`[Group Full Check] Group: ${group?.name} (ID: ${group?.id}) - Members: ${allMembers.length}/${group?.totalMembers}`);
      
      if (group && allMembers.length === group.totalMembers) {
        // Group is now full! Notify all members
        console.log(`[Group Full] Group ${group.name} (ID: ${group.id}) is now FULL with ${allMembers.length} members. Triggering notifications and payment creation.`);
        
        try {
          // Create notifications for all members
          const notificationPromises = allMembers.map(async (member) => {
            if (!member.userId) {
              console.warn(`[Warning] Member ${member.name} (ID: ${member.id}) has no userId - cannot create notification`);
              return null;
            }
            
            try {
              console.log(`[Notification] Creating for member: ${member.name} (userId: ${member.userId})`);
              return await storage.createNotification({
                userId: member.userId,
                groupId: group.id,
                type: 'group_full',
                title: 'Group is Full - First Cycle Starting!',
                message: `Great news! Your pardna group "${group.name}" now has all ${group.totalMembers} members. The first contribution cycle will begin on ${new Date(group.startDate).toLocaleDateString()}. Your first payment of $${group.handAmount} will be due then.`,
                actionUrl: `/group/${group.id}`,
                isRead: false,
              });
            } catch (error) {
              console.error(`[Error] Failed to create notification for member ${member.name}:`, error);
              return null;
            }
          });
          
          const notificationResults = await Promise.allSettled(notificationPromises);
          const successfulNotifications = notificationResults.filter(r => r.status === 'fulfilled' && r.value).length;
          console.log(`[Notifications Complete] Created ${successfulNotifications} of ${allMembers.length} notifications`);
          
          // Create initial payment records for the first cycle
          const firstPaymentDate = new Date(group.startDate);
          const handAmountNumber = parseFloat(group.handAmount);
          
          console.log(`[Payments] Creating payment records - Due date: ${firstPaymentDate.toISOString()}, Amount: $${handAmountNumber}`);
          
          const paymentPromises = allMembers.map(async (member) => {
            try {
              console.log(`[Payment] Creating for member: ${member.name} (memberId: ${member.id})`);
              return await storage.createPayment({
                groupId: group.id,
                memberId: member.id,
                amount: handAmountNumber.toString(), // Convert back to string for decimal column
                dueDate: firstPaymentDate,
                status: 'pending',
              });
            } catch (error) {
              console.error(`[Error] Failed to create payment for member ${member.name}:`, error);
              return null;
            }
          });
          
          const paymentResults = await Promise.allSettled(paymentPromises);
          const successfulPayments = paymentResults.filter(r => r.status === 'fulfilled' && r.value).length;
          console.log(`[Payments Complete] Created ${successfulPayments} of ${allMembers.length} payment records for group ${group.name}`);
          
        } catch (error) {
          console.error(`[Critical Error] Failed to process group full actions for group ${group.id}:`, error);
          // Don't throw - invitation was accepted successfully, these are secondary actions
        }
      } else {
        console.log(`[Group Status] Not yet full - Current: ${allMembers.length}, Required: ${group?.totalMembers}`);
      }
      
      res.json(updatedInvitation);
    } catch (error) {
      console.error("Error accepting invitation:", error);
      res.status(500).json({ message: "Failed to accept invitation" });
    }
  });

  app.post('/api/invitations/:id/decline', isAuthenticated, async (req: any, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const invitation = await storage.getInvitation(invitationId);
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      // Verify this invitation is for the current user
      const isForUser = invitation.invitedUserId === userId ||
                        invitation.invitedEmail === user?.email;
      
      if (!isForUser) {
        return res.status(403).json({ message: "This invitation is not for you" });
      }
      
      if (invitation.status !== 'pending') {
        return res.status(400).json({ message: "Invitation already responded to" });
      }
      
      const updatedInvitation = await storage.updateInvitation(invitationId, {
        status: 'declined',
        respondedAt: new Date(),
      });
      
      res.json(updatedInvitation);
    } catch (error) {
      console.error("Error declining invitation:", error);
      res.status(500).json({ message: "Failed to decline invitation" });
    }
  });

  // Member metrics routes
  app.get('/api/users/:userId/metrics', isAuthenticated, async (req: any, res) => {
    try {
      let { userId } = req.params;
      const requestingUserId = req.user.claims.sub;
      
      // Handle "me" as a special case to fetch own metrics
      if (userId === "me") {
        userId = requestingUserId;
      }
      
      // Users can only view their own metrics
      if (userId !== requestingUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const metrics = await storage.getMemberMetricsByUserId(userId);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching user metrics:", error);
      res.status(500).json({ message: "Failed to fetch user metrics" });
    }
  });

  app.get('/api/groups/:groupId/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const metrics = await storage.getMemberMetricsByGroupId(groupId);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching group metrics:", error);
      res.status(500).json({ message: "Failed to fetch group metrics" });
    }
  });

  // Payment event routes
  app.get('/api/payments/:paymentId/events', isAuthenticated, async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.paymentId);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group containing this payment
      const payment = await storage.getPayment(paymentId);
      if (!payment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      
      const group = await storage.getGroup(payment.groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const events = await storage.getPaymentEventsByPaymentId(paymentId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching payment events:", error);
      res.status(500).json({ message: "Failed to fetch payment events" });
    }
  });

  app.get('/api/groups/:groupId/payment-events', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const events = await storage.getPaymentEventsByGroupId(groupId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching payment events:", error);
      res.status(500).json({ message: "Failed to fetch payment events" });
    }
  });

  // Multi-group membership routes
  app.get('/api/my-groups', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const groups = await storage.getAllUserGroups(userId);
      res.json(groups);
    } catch (error) {
      console.error("Error fetching user groups:", error);
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  // Group agreement routes
  app.post('/api/groups/:groupId/agree', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      // Check if user has already agreed
      const existingAgreement = await storage.getGroupAgreement(userId, groupId);
      if (existingAgreement) {
        return res.status(400).json({ message: "Already agreed to this group" });
      }
      
      const agreement = await storage.createGroupAgreement({
        userId,
        groupId,
        agreedToTerms: true,
        ipAddress: req.ip || null,
        userAgent: req.get('user-agent') || null,
      });
      
      res.status(201).json(agreement);
    } catch (error) {
      console.error("Error creating agreement:", error);
      res.status(500).json({ message: "Failed to create agreement" });
    }
  });

  app.get('/api/groups/:groupId/has-agreed', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      const hasAgreed = await storage.hasUserAgreedToGroup(userId, groupId);
      res.json({ hasAgreed });
    } catch (error) {
      console.error("Error checking agreement:", error);
      res.status(500).json({ message: "Failed to check agreement" });
    }
  });

  app.get('/api/groups/:groupId/agreements', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const agreements = await storage.getGroupAgreementsByGroupId(groupId);
      res.json(agreements);
    } catch (error) {
      console.error("Error fetching agreements:", error);
      res.status(500).json({ message: "Failed to fetch agreements" });
    }
  });

  // Messaging routes
  app.get('/api/groups/:groupId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      
      // Verify user is creator or member
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const messages = await storage.getMessagesByGroupId(groupId, limit);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/groups/:groupId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user is creator or member
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Only group creator can send announcements
      if (req.body.messageType === 'announcement' && !isCreator) {
        return res.status(403).json({ message: "Only group creator can send announcements" });
      }
      
      const messageData = insertMessageSchema.parse({
        ...req.body,
        groupId,
        userId,
      });
      
      const message = await storage.createMessage(messageData);
      
      // Create notifications for all group members AND the group creator (except sender)
      const members = await storage.getGroupMembers(groupId);
      const recipientIds = new Set<string>();
      
      // Add all members with userIds
      members.forEach(member => {
        if (member.userId && member.userId !== userId) {
          recipientIds.add(member.userId);
        }
      });
      
      // Always include group creator (unless they're the sender)
      if (group.createdById !== userId) {
        recipientIds.add(group.createdById);
      }
      
      const notificationPromises = Array.from(recipientIds).map(recipientId => 
        storage.createNotification({
          userId: recipientId,
          groupId,
          type: req.body.messageType === 'announcement' ? 'announcement' : 'group_message',
          title: req.body.messageType === 'announcement' ? 'New Announcement' : 'New Message',
          message: `${req.body.messageType === 'announcement' ? 'Announcement' : 'Message'} in ${group.name}`,
          actionUrl: `/group/${groupId}`,
          metadata: { messageId: message.id },
          isRead: false,
        })
      );
      
      await Promise.all(notificationPromises);
      
      // Broadcast new message to WebSocket clients
      if (wsServer) {
        wsServer.broadcastMessage(groupId, message);
      }
      
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  app.patch('/api/messages/:id', isAuthenticated, async (req: any, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const message = await storage.getMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Only message author can edit
      if (message.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const messageData = updateMessageSchema.parse(req.body);
      const updatedMessage = await storage.updateMessage(messageId, messageData);
      
      // Broadcast message update to WebSocket clients
      if (wsServer && updatedMessage) {
        wsServer.broadcastMessageUpdate(message.groupId, updatedMessage);
      }
      
      res.json(updatedMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error("Error updating message:", error);
      res.status(500).json({ message: "Failed to update message" });
    }
  });

  app.delete('/api/messages/:id', isAuthenticated, async (req: any, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const message = await storage.getMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Verify user is message author or group creator
      const group = await storage.getGroup(message.groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isAuthor = message.userId === userId;
      const isGroupCreator = group.createdById === userId;
      
      if (!isAuthor && !isGroupCreator) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      await storage.deleteMessage(messageId);
      
      // Broadcast message deletion to WebSocket clients
      if (wsServer) {
        wsServer.broadcastMessageDeletion(message.groupId, messageId);
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting message:", error);
      res.status(500).json({ message: "Failed to delete message" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      
      const notifications = await storage.getNotificationsByUserId(userId, limit);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get('/api/notifications/unread-count', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ message: "Failed to fetch unread count" });
    }
  });

  app.patch('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const notification = await storage.getNotification(notificationId);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      if (notification.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      await storage.markNotificationAsRead(notificationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch('/api/notifications/read-all', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.markAllNotificationsAsRead(userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  // Reminder system endpoint - can be called by a scheduler/cron job
  app.post('/api/reminders/check', isAuthenticated, async (req: any, res) => {
    try {
      const { reminderService } = await import('./reminders');
      const results = await reminderService.runAllReminderChecks();
      res.json({
        success: true,
        paymentReminders: results.paymentReminders,
        payoutReminders: results.payoutReminders,
        message: `Sent ${results.paymentReminders} payment reminders and ${results.payoutReminders} payout reminders`,
      });
    } catch (error) {
      console.error("Error running reminder checks:", error);
      res.status(500).json({ message: "Failed to run reminder checks" });
    }
  });

  // Video meeting routes
  app.get('/api/groups/:groupId/meetings', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user is creator or member
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const meetings = await storage.getVideoMeetingsByGroupId(groupId);
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  app.post('/api/groups/:groupId/meetings', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user is creator or member
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const meetingDataInput = {
        ...req.body,
        groupId,
        createdBy: userId,
      };
      
      const meetingData = insertVideoMeetingSchema.parse(meetingDataInput);
      const meeting = await storage.createVideoMeeting(meetingData);
      
      // Create notifications for all group members
      const members = await storage.getGroupMembers(groupId);
      const notificationPromises = members
        .filter(member => member.userId)
        .map(member => 
          storage.createNotification({
            userId: member.userId!,
            groupId,
            type: 'announcement',
            title: 'New Meeting Scheduled',
            message: `A new meeting has been scheduled for ${group.name}`,
            actionUrl: `/group/${groupId}`,
            metadata: { meetingId: meeting.id },
            isRead: false,
          })
        );
      
      await Promise.all(notificationPromises);
      
      res.status(201).json(meeting);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid meeting data", errors: error.errors });
      }
      console.error("Error creating meeting:", error);
      res.status(500).json({ message: "Failed to create meeting" });
    }
  });

  // Trust Score routes
  app.get('/api/users/:userId/trust-score', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const breakdown = await getTrustScoreBreakdown(userId);
      res.json(breakdown);
    } catch (error) {
      console.error("Error fetching trust score:", error);
      res.status(500).json({ message: "Failed to fetch trust score" });
    }
  });

  app.post('/api/users/:userId/recalculate-trust-score', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const requestingUserId = req.user.claims.sub;
      
      // Only allow users to recalculate their own score or admins
      if (userId !== requestingUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const score = await calculateTrustScore(userId);
      res.json({ trustScore: score });
    } catch (error) {
      console.error("Error recalculating trust score:", error);
      res.status(500).json({ message: "Failed to recalculate trust score" });
    }
  });

  // Member Verification routes
  app.get('/api/verifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const verifications = await storage.getVerificationsByUserId(userId);
      res.json(verifications);
    } catch (error) {
      console.error("Error fetching verifications:", error);
      res.status(500).json({ message: "Failed to fetch verifications" });
    }
  });

  app.post('/api/verifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const verificationData = insertMemberVerificationSchema.parse({
        ...req.body,
        userId,
      });
      
      const verification = await storage.createVerification(verificationData);
      res.status(201).json(verification);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid verification data", errors: error.errors });
      }
      console.error("Error creating verification:", error);
      res.status(500).json({ message: "Failed to create verification" });
    }
  });

  app.get('/api/users/:userId/verifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const requestingUserId = req.user.claims.sub;
      
      // Only allow users to access their own verification records
      if (userId !== requestingUserId) {
        return res.status(403).json({ message: "Forbidden: You can only access your own verification records" });
      }
      
      const verifications = await storage.getVerificationsByUserId(userId);
      res.json(verifications);
    } catch (error) {
      console.error("Error fetching user verifications:", error);
      res.status(500).json({ message: "Failed to fetch user verifications" });
    }
  });

  // Blacklist routes
  app.get('/api/blacklist', isAuthenticated, async (req: any, res) => {
    try {
      const requestingUserId = req.user.claims.sub;
      
      // Only allow viewing blacklist for group creators checking potential members
      // In the future, this could be enhanced with role-based access
      const blacklistEntries = await storage.getAllBlacklistEntries();
      
      // Filter to only show active blacklist entries, hide sensitive details
      const filteredEntries = blacklistEntries
        .filter(entry => entry.status === 'active')
        .map(entry => ({
          userId: entry.userId,
          severity: entry.severity,
          isPlatformBan: entry.isPlatformBan,
          createdAt: entry.createdAt,
        }));
      
      res.json(filteredEntries);
    } catch (error) {
      console.error("Error fetching blacklist:", error);
      res.status(500).json({ message: "Failed to fetch blacklist" });
    }
  });

  app.get('/api/blacklist/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const requestingUserId = req.user.claims.sub;
      
      // Users can only see their own blacklist entries in full detail
      // Others can see limited info (for trust checking)
      const entries = await storage.getBlacklistEntriesByUserId(userId);
      
      if (userId === requestingUserId) {
        // Own entries: show everything
        res.json(entries);
      } else {
        // Other users: show limited info
        const filteredEntries = entries
          .filter(entry => entry.status === 'active')
          .map(entry => ({
            severity: entry.severity,
            isPlatformBan: entry.isPlatformBan,
            createdAt: entry.createdAt,
          }));
        res.json(filteredEntries);
      }
    } catch (error) {
      console.error("Error fetching blacklist entries:", error);
      res.status(500).json({ message: "Failed to fetch blacklist entries" });
    }
  });

  app.post('/api/blacklist', isAuthenticated, async (req: any, res) => {
    try {
      const reportedBy = req.user.claims.sub;
      const blacklistData = insertBlacklistSchema.parse({
        ...req.body,
        reportedBy,
      });
      
      const entry = await storage.createBlacklistEntry(blacklistData);
      
      // Recalculate trust score for the reported user
      await calculateTrustScore(entry.userId);
      
      res.status(201).json(entry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid blacklist data", errors: error.errors });
      }
      console.error("Error creating blacklist entry:", error);
      res.status(500).json({ message: "Failed to create blacklist entry" });
    }
  });

  app.patch('/api/blacklist/:id/resolve', isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, resolutionNotes } = req.body;
      
      const entry = await storage.updateBlacklistEntry(id, {
        status,
        resolutionNotes,
        resolvedAt: new Date(),
      });
      
      // Recalculate trust score
      if (entry) {
        await calculateTrustScore(entry.userId);
      }
      
      res.json(entry);
    } catch (error) {
      console.error("Error resolving blacklist entry:", error);
      res.status(500).json({ message: "Failed to resolve blacklist entry" });
    }
  });

  // Reference routes
  app.get('/api/references/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.userId;
      const references = await storage.getReferencesByUserId(userId);
      res.json(references);
    } catch (error) {
      console.error("Error fetching references:", error);
      res.status(500).json({ message: "Failed to fetch references" });
    }
  });

  app.post('/api/references', isAuthenticated, async (req: any, res) => {
    try {
      const referencedBy = req.user.claims.sub;
      
      // Prevent self-referencing
      if (req.body.referenceFor === referencedBy) {
        return res.status(400).json({ message: "Cannot create a reference for yourself" });
      }
      
      const referenceData = insertReferenceSchema.parse({
        ...req.body,
        referencedBy,
      });
      
      const reference = await storage.createReference(referenceData);
      
      // Recalculate trust score for the referenced user
      await calculateTrustScore(reference.referenceFor);
      
      res.status(201).json(reference);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid reference data", errors: error.errors });
      }
      console.error("Error creating reference:", error);
      res.status(500).json({ message: "Failed to create reference" });
    }
  });

  app.get('/api/groups/:groupId/references', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const references = await storage.getReferencesByGroupId(groupId);
      res.json(references);
    } catch (error) {
      console.error("Error fetching group references:", error);
      res.status(500).json({ message: "Failed to fetch group references" });
    }
  });

  // Insurance Fund routes
  app.get('/api/groups/:groupId/insurance', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user is creator or member
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);
      
      if (!isCreator && !isMember) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const fund = await storage.getInsuranceFundByGroupId(groupId);
      res.json(fund);
    } catch (error) {
      console.error("Error fetching insurance fund:", error);
      res.status(500).json({ message: "Failed to fetch insurance fund" });
    }
  });

  app.post('/api/groups/:groupId/insurance', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const userId = req.user.claims.sub;
      
      // Verify user is group creator
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Only group creator can create insurance fund" });
      }
      
      const fundData = insertInsuranceFundSchema.parse({
        ...req.body,
        groupId,
      });
      
      const fund = await storage.createInsuranceFund(fundData);
      res.status(201).json(fund);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid insurance fund data", errors: error.errors });
      }
      console.error("Error creating insurance fund:", error);
      res.status(500).json({ message: "Failed to create insurance fund" });
    }
  });

  app.get('/api/insurance/:fundId/contributions', isAuthenticated, async (req: any, res) => {
    try {
      const fundId = parseInt(req.params.fundId);
      const contributions = await storage.getInsuranceContributionsByFundId(fundId);
      res.json(contributions);
    } catch (error) {
      console.error("Error fetching insurance contributions:", error);
      res.status(500).json({ message: "Failed to fetch insurance contributions" });
    }
  });

  app.post('/api/insurance/:fundId/contributions', isAuthenticated, async (req: any, res) => {
    try {
      const fundId = parseInt(req.params.fundId);
      const userId = req.user.claims.sub;
      
      const contributionData = insertInsuranceContributionSchema.parse({
        ...req.body,
        fundId,
        userId,
      });
      
      const contribution = await storage.createInsuranceContribution(contributionData);
      
      // Update fund total
      await storage.updateInsuranceFundTotal(fundId);
      
      res.status(201).json(contribution);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid contribution data", errors: error.errors });
      }
      console.error("Error creating insurance contribution:", error);
      res.status(500).json({ message: "Failed to create insurance contribution" });
    }
  });

  app.get('/api/insurance/:fundId/claims', isAuthenticated, async (req: any, res) => {
    try {
      const fundId = parseInt(req.params.fundId);
      const claims = await storage.getInsuranceClaimsByFundId(fundId);
      res.json(claims);
    } catch (error) {
      console.error("Error fetching insurance claims:", error);
      res.status(500).json({ message: "Failed to fetch insurance claims" });
    }
  });

  app.post('/api/insurance/:fundId/claims', isAuthenticated, async (req: any, res) => {
    try {
      const fundId = parseInt(req.params.fundId);
      const claimantId = req.user.claims.sub;
      
      const claimData = insertInsuranceClaimSchema.parse({
        ...req.body,
        fundId,
        claimantId,
      });
      
      const claim = await storage.createInsuranceClaim(claimData);
      res.status(201).json(claim);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid claim data", errors: error.errors });
      }
      console.error("Error creating insurance claim:", error);
      res.status(500).json({ message: "Failed to create insurance claim" });
    }
  });

  app.patch('/api/insurance/claims/:id/review', isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const { status, paidAmount, notes } = req.body;
      
      const claim = await storage.updateInsuranceClaim(id, {
        status,
        paidAmount,
        notes,
        reviewedBy: userId,
        reviewedAt: new Date(),
        paidAt: status === 'paid' ? new Date() : undefined,
      });
      
      res.json(claim);
    } catch (error) {
      console.error("Error reviewing insurance claim:", error);
      res.status(500).json({ message: "Failed to review insurance claim" });
    }
  });

  // Video calling endpoints
  app.post('/api/video/room', isAuthenticated, async (req: any, res) => {
    try {
      const { groupId, meetingId } = req.body;
      const userId = req.user.claims.sub;
      
      // Verify user is group member
      const isMember = await storage.isUserGroupMember(groupId, userId);
      if (!isMember) {
        return res.status(403).json({ message: "Only group members can create video rooms" });
      }
      
      const { createVideoRoom } = await import('./twilio');
      const roomName = `pardna-${groupId}-${meetingId}-${Date.now()}`;
      
      const room = await createVideoRoom({
        uniqueName: roomName,
        type: 'group',
        maxParticipants: 50
      });
      
      res.json(room);
    } catch (error) {
      console.error("Error creating video room:", error);
      res.status(500).json({ message: "Failed to create video room" });
    }
  });
  
  app.post('/api/video/token', isAuthenticated, async (req: any, res) => {
    try {
      const { roomName, groupId } = req.body;
      const userId = req.user.claims.sub;
      const user = req.user.claims;
      
      // Verify user is member of the group if groupId provided
      if (groupId) {
        const isMember = await storage.isUserGroupMember(groupId, userId);
        if (!isMember) {
          return res.status(403).json({ message: "Only group members can join video calls" });
        }
      }
      
      const identity = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || user.sub;
      
      const { generateVideoToken } = await import('./twilio');
      const token = await generateVideoToken(identity, roomName);
      
      res.json({ token, identity });
    } catch (error) {
      console.error("Error generating video token:", error);
      res.status(500).json({ message: "Failed to generate video token" });
    }
  });
  
  app.post('/api/video/status', async (req: any, res) => {
    // Webhook for Twilio video room status updates
    const { RoomName, RoomStatus, RoomSid, Timestamp } = req.body;
    console.log(`Video room ${RoomName} status: ${RoomStatus} at ${Timestamp}`);
    res.sendStatus(200);
  });
  
  // User phone and SMS preferences endpoints
  app.get('/api/user/sms-preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      
      res.json({
        phone: user?.phone || null,
        smsNotificationsEnabled: user?.smsNotificationsEnabled || false
      });
    } catch (error) {
      console.error("Error fetching SMS preferences:", error);
      res.status(500).json({ message: "Failed to fetch SMS preferences" });
    }
  });
  
  app.post('/api/user/sms-preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { phone, smsNotificationsEnabled } = req.body;
      
      if (!phone || !/^\+?[1-9]\d{1,14}$/.test(phone)) {
        return res.status(400).json({ message: "Invalid phone number format" });
      }
      
      await storage.updateUserPhone(userId, phone, smsNotificationsEnabled);
      
      res.json({ message: "SMS preferences updated successfully" });
    } catch (error) {
      console.error("Error updating SMS preferences:", error);
      res.status(500).json({ message: "Failed to update SMS preferences" });
    }
  });
  
  // Two-Factor Authentication endpoints
  app.get('/api/user/2fa/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const enabled = await twoFactorService.isEnabled(userId);
      res.json({ enabled });
    } catch (error) {
      console.error("Error checking 2FA status:", error);
      res.status(500).json({ message: "Failed to check 2FA status" });
    }
  });

  app.post('/api/user/2fa/generate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userEmail = req.user.claims.email || req.user.claims.username;
      
      // Check if 2FA is already enabled
      const enabled = await twoFactorService.isEnabled(userId);
      if (enabled) {
        return res.status(400).json({ message: "2FA is already enabled" });
      }
      
      const { secret, qrCode, backupCodes } = await twoFactorService.generateSecret(userId, userEmail);
      
      res.json({
        secret,
        qrCode,
        backupCodes,
        message: "2FA secret generated. Please scan the QR code with your authenticator app and verify."
      });
    } catch (error) {
      console.error("Error generating 2FA secret:", error);
      res.status(500).json({ message: "Failed to generate 2FA secret" });
    }
  });

  app.post('/api/user/2fa/verify-enable', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ message: "Verification code required" });
      }
      
      const result = await twoFactorService.verifyAndEnable(userId, token);
      
      if (result.success) {
        res.json({ message: result.message });
      } else {
        res.status(400).json({ message: result.message });
      }
    } catch (error) {
      console.error("Error verifying 2FA:", error);
      res.status(500).json({ message: "Failed to verify 2FA" });
    }
  });

  app.post('/api/user/2fa/verify', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ message: "Verification code required" });
      }
      
      const verified = await twoFactorService.verifyToken(userId, token);
      
      if (verified) {
        res.json({ verified: true, message: "2FA verification successful" });
      } else {
        res.status(400).json({ verified: false, message: "Invalid verification code" });
      }
    } catch (error) {
      console.error("Error verifying 2FA token:", error);
      res.status(500).json({ message: "Failed to verify 2FA token" });
    }
  });

  app.post('/api/user/2fa/disable', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { token } = req.body;
      
      // Verify current 2FA token before disabling
      const verified = await twoFactorService.verifyToken(userId, token);
      if (!verified) {
        return res.status(400).json({ message: "Invalid verification code" });
      }
      
      await twoFactorService.disable(userId);
      res.json({ message: "2FA disabled successfully" });
    } catch (error) {
      console.error("Error disabling 2FA:", error);
      res.status(500).json({ message: "Failed to disable 2FA" });
    }
  });

  app.post('/api/user/2fa/backup-codes/regenerate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { token } = req.body;
      
      // Verify current 2FA token before regenerating codes
      const verified = await twoFactorService.verifyToken(userId, token);
      if (!verified) {
        return res.status(400).json({ message: "Invalid verification code" });
      }
      
      const backupCodes = await twoFactorService.regenerateBackupCodes(userId);
      res.json({ 
        backupCodes,
        message: "Backup codes regenerated successfully. Please save these codes securely." 
      });
    } catch (error) {
      console.error("Error regenerating backup codes:", error);
      res.status(500).json({ message: "Failed to regenerate backup codes" });
    }
  });

  // Consent Management endpoints
  app.get('/api/consent/purposes', isAuthenticated, async (req: any, res) => {
    try {
      const purposes = await consentService.getAllPurposes();
      res.json(purposes);
    } catch (error) {
      console.error("Error fetching consent purposes:", error);
      res.status(500).json({ message: "Failed to fetch consent purposes" });
    }
  });

  app.get('/api/consent/user-consents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { purposes, consents } = await consentService.getUserConsents(userId);
      
      // Convert Map to object for JSON serialization
      const consentsObject: Record<number, any> = {};
      consents.forEach((value, key) => {
        consentsObject[key] = value;
      });

      res.json({ purposes, consents: consentsObject });
    } catch (error) {
      console.error("Error fetching user consents:", error);
      res.status(500).json({ message: "Failed to fetch user consents" });
    }
  });

  app.post('/api/consent/update', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { purposeId, consentGiven, method = 'explicit' } = req.body;
      
      const ipAddress = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.headers['user-agent'];

      const updatedConsent = await consentService.updateUserConsent(
        userId,
        purposeId,
        consentGiven,
        method,
        ipAddress,
        userAgent
      );

      res.json(updatedConsent);
    } catch (error: any) {
      console.error("Error updating consent:", error);
      res.status(400).json({ message: error.message || "Failed to update consent" });
    }
  });

  app.post('/api/consent/bulk-update', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { consents } = req.body;
      
      const ipAddress = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.headers['user-agent'];

      await consentService.bulkUpdateUserConsents(
        userId,
        consents,
        ipAddress,
        userAgent
      );

      res.json({ message: "Consents updated successfully" });
    } catch (error) {
      console.error("Error bulk updating consents:", error);
      res.status(500).json({ message: "Failed to update consents" });
    }
  });

  app.get('/api/consent/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const history = await consentService.getUserConsentHistory(userId, limit);
      res.json(history);
    } catch (error) {
      console.error("Error fetching consent history:", error);
      res.status(500).json({ message: "Failed to fetch consent history" });
    }
  });

  app.get('/api/consent/check/:purposeCode', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { purposeCode } = req.params;
      
      const hasConsent = await consentService.hasConsent(userId, purposeCode);
      res.json({ hasConsent });
    } catch (error) {
      console.error("Error checking consent:", error);
      res.status(500).json({ message: "Failed to check consent" });
    }
  });

  // Initialize default consent purposes on startup
  consentService.initializeDefaultPurposes().catch(console.error);

  // Compliance endpoints
  app.get('/api/compliance/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const status = await complianceService.checkComplianceStatus(userId);
      res.json(status);
    } catch (error) {
      console.error("Error checking compliance status:", error);
      res.status(500).json({ message: "Failed to check compliance status" });
    }
  });

  app.post('/api/compliance/verify-age', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { dateOfBirth } = req.body;
      
      if (!dateOfBirth) {
        return res.status(400).json({ message: "Date of birth is required" });
      }
      
      const result = await complianceService.verifyAge(userId, new Date(dateOfBirth));
      
      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error verifying age:", error);
      res.status(500).json({ message: "Failed to verify age" });
    }
  });

  app.post('/api/compliance/accept-terms', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ipAddress = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.headers['user-agent'];
      
      await complianceService.acceptTermsOfService(userId, ipAddress, userAgent);
      res.json({ success: true });
    } catch (error) {
      console.error("Error accepting terms:", error);
      res.status(500).json({ message: "Failed to accept terms" });
    }
  });

  app.post('/api/compliance/accept-privacy', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ipAddress = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.headers['user-agent'];
      
      await complianceService.acceptPrivacyPolicy(userId, ipAddress, userAgent);
      res.json({ success: true });
    } catch (error) {
      console.error("Error accepting privacy policy:", error);
      res.status(500).json({ message: "Failed to accept privacy policy" });
    }
  });

  app.get('/api/groups/:id/aml-status', isAuthenticated, async (req: any, res) => {
    try {
      const groupId = parseInt(req.params.id);
      const status = await complianceService.getGroupAmlStatus(groupId);
      res.json(status);
    } catch (error) {
      console.error("Error fetching AML status:", error);
      res.status(500).json({ message: "Failed to fetch AML status" });
    }
  });

  // GDPR/CCPA Data Privacy endpoints
  app.get('/api/user/data-export', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Generate the data export
      const exportBuffer = await dataPrivacyService.exportUserData(userId);
      
      // Set headers for file download
      res.set({
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="pardna-data-export-${userId}-${Date.now()}.zip"`,
        'Content-Length': exportBuffer.length.toString(),
      });
      
      res.send(exportBuffer);
    } catch (error) {
      console.error("Error exporting user data:", error);
      res.status(500).json({ message: "Failed to export user data" });
    }
  });

  app.post('/api/user/data-deletion-request', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { password, reason, anonymizeInstead } = req.body;
      
      // In production, you would verify the password here
      // For now, we'll just proceed with the deletion
      
      if (anonymizeInstead) {
        // Anonymize instead of delete (preserves system integrity)
        await dataPrivacyService.anonymizeUserData(userId);
        res.json({ 
          message: "Your account has been anonymized. Personal data removed while preserving system integrity.",
          action: "anonymized"
        });
      } else {
        // Full deletion
        await dataPrivacyService.deleteUserData(userId, reason);
        
        // Destroy the session
        req.session.destroy((err: any) => {
          if (err) {
            console.error("Error destroying session:", err);
          }
        });
        
        res.json({ 
          message: "Your account and all associated data has been permanently deleted.",
          action: "deleted"
        });
      }
    } catch (error) {
      console.error("Error processing data deletion request:", error);
      res.status(500).json({ message: "Failed to process deletion request" });
    }
  });

  app.get('/api/user/privacy-rights', isAuthenticated, async (req: any, res) => {
    // Information endpoint about user's privacy rights
    res.json({
      rights: {
        gdpr: {
          access: "Right to access your personal data",
          rectification: "Right to correct inaccurate data",
          erasure: "Right to be forgotten",
          portability: "Right to data portability",
          restriction: "Right to restrict processing",
          object: "Right to object to processing"
        },
        ccpa: {
          know: "Right to know what data is collected",
          delete: "Right to delete personal information",
          optOut: "Right to opt-out of data sale",
          nonDiscrimination: "Right to non-discrimination for exercising rights"
        }
      },
      dataCollected: [
        "Profile information (name, email)",
        "Group memberships and activities",
        "Payment history",
        "Messages and communications",
        "Trust and verification data",
        "Audit logs of actions"
      ],
      retentionPeriod: "Data is retained while your account is active and for 30 days after deletion for recovery purposes",
      contactInfo: {
        email: "privacy@pardna.app",
        dpo: "Data Protection Officer available at dpo@pardna.app"
      }
    });
  });

  // Reminder check endpoint (can be called by cron job)
  app.post('/api/reminders/check', isAuthenticated, async (req: any, res) => {
    try {
      const { reminderService } = await import('./reminders');
      const result = await reminderService.runAllReminderChecks();
      
      res.json({
        message: "Reminder check completed",
        paymentReminders: result.paymentReminders,
        payoutReminders: result.payoutReminders
      });
    } catch (error) {
      console.error("Error running reminder checks:", error);
      res.status(500).json({ message: "Failed to run reminder checks" });
    }
  });

  // Subscription and monetization routes
  registerSubscriptionRoutes(app);
  
  // User plan limits endpoint
  app.get('/api/user/plan-limits', isAuthenticated, getUserPlanLimits);

  // Platform Analytics Endpoint - Registration, Retention, Active Groups, Payment Completion
  app.get('/api/admin/platform-analytics', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getPlatformAnalytics();
      
      res.json({
        totalUsers: stats.totalUsers,
        newUsers30d: stats.newUsers30d,
        activeUsers30d: stats.activeUsers30d,
        retentionRate: stats.retentionRate.toFixed(1),
        activeGroups: stats.activeGroups,
        completedGroups: stats.completedGroups,
        totalGroups: stats.totalGroups,
        groupCompletionRate: stats.groupCompletionRate.toFixed(1),
        totalPayments: stats.totalPayments,
        completedPayments: stats.completedPayments,
        pendingPayments: stats.pendingPayments,
        latePayments: stats.latePayments,
        paymentCompletionRate: stats.paymentCompletionRate.toFixed(1),
        onTimePaymentRate: stats.onTimePaymentRate.toFixed(1),
      });
    } catch (error) {
      console.error('Error fetching platform analytics:', error);
      res.status(500).json({ message: 'Failed to fetch platform analytics' });
    }
  });

  // App Rating Analytics Endpoint
  app.get('/api/admin/rating-analytics', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getRatingAnalytics();
      
      res.json({
        averageRating: stats.averageRating.toFixed(2),
        totalRatings: stats.totalRatings,
        ratingDistribution: stats.ratingDistribution,
        recentReviews: stats.recentReviews,
      });
    } catch (error) {
      console.error('Error fetching rating analytics:', error);
      res.status(500).json({ message: 'Failed to fetch rating analytics' });
    }
  });

  // Satisfaction Survey Analytics Endpoint
  app.get('/api/admin/satisfaction-analytics', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getSatisfactionAnalytics();
      
      res.json({
        totalResponses: stats.totalResponses,
        averageNPS: stats.averageNPS.toFixed(1),
        npsScore: stats.npsScore.toFixed(1),
        averageSatisfaction: stats.averageSatisfaction.toFixed(1),
        recommendationRate: stats.recommendationRate.toFixed(1),
        topFeatureRequests: stats.topFeatureRequests,
        commonPainPoints: stats.commonPainPoints,
      });
    } catch (error) {
      console.error('Error fetching satisfaction analytics:', error);
      res.status(500).json({ message: 'Failed to fetch satisfaction analytics' });
    }
  });

  // User endpoints for app ratings
  app.post('/api/ratings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertAppRatingSchema.parse({
        ...req.body,
        userId,
      });
      
      // Check if user already has a rating
      const existing = await db
        .select()
        .from(appRatings)
        .where(eq(appRatings.userId, userId))
        .limit(1);
      
      if (existing.length > 0) {
        // Update existing rating
        const [updated] = await db
          .update(appRatings)
          .set({
            ...validatedData,
            updatedAt: new Date(),
          })
          .where(eq(appRatings.userId, userId))
          .returning();
        
        return res.json(updated);
      }
      
      // Insert new rating
      const [rating] = await db
        .insert(appRatings)
        .values(validatedData)
        .returning();
      
      res.json(rating);
    } catch (error) {
      console.error('Error submitting rating:', error);
      res.status(400).json({ message: 'Failed to submit rating' });
    }
  });

  app.get('/api/ratings/my-rating', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const [rating] = await db
        .select()
        .from(appRatings)
        .where(eq(appRatings.userId, userId))
        .limit(1);
      
      res.json(rating || null);
    } catch (error) {
      console.error('Error fetching user rating:', error);
      res.status(500).json({ message: 'Failed to fetch rating' });
    }
  });

  // User endpoints for satisfaction surveys
  app.post('/api/surveys', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertSatisfactionSurveySchema.parse({
        ...req.body,
        userId,
      });
      
      const [survey] = await db
        .insert(satisfactionSurveys)
        .values(validatedData)
        .returning();
      
      res.json(survey);
    } catch (error) {
      console.error('Error submitting survey:', error);
      res.status(400).json({ message: 'Failed to submit survey' });
    }
  });

  // Alias for satisfaction surveys (for consistency with /api/ratings)
  app.post('/api/satisfaction', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertSatisfactionSurveySchema.parse({
        ...req.body,
        userId,
      });
      
      const [survey] = await db
        .insert(satisfactionSurveys)
        .values(validatedData)
        .returning();
      
      res.json(survey);
    } catch (error) {
      console.error('Error submitting survey:', error);
      res.status(400).json({ message: 'Failed to submit survey' });
    }
  });

  app.get('/api/surveys/my-surveys', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const surveys = await db
        .select()
        .from(satisfactionSurveys)
        .where(eq(satisfactionSurveys.userId, userId))
        .orderBy(sql`${satisfactionSurveys.createdAt} DESC`);
      
      res.json(surveys);
    } catch (error) {
      console.error('Error fetching user surveys:', error);
      res.status(500).json({ message: 'Failed to fetch surveys' });
    }
  });

  // Admin subscription analytics endpoint (protected with admin check)
  app.get('/api/admin/subscription-stats', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get all user subscriptions
      const allUsers = await db.select().from(users);
      const allSubscriptions = await db.select().from(userSubscriptions);
      
      // Count users by plan
      const freePlan = await storage.getSubscriptionPlanByName('free');
      const proPlan = await storage.getSubscriptionPlanByName('pro');
      const enterprisePlan = await storage.getSubscriptionPlanByName('enterprise');
      
      const freeUsers = allUsers.length - allSubscriptions.length;
      const proUsers = allSubscriptions.filter((s: any) => s.planId === proPlan?.id).length;
      const enterpriseUsers = allSubscriptions.filter((s: any) => s.planId === enterprisePlan?.id).length;
      
      // Calculate MRR
      const mrr = (proUsers * 4.99) + (enterpriseUsers * 19.99);
      
      // Get total transaction fees
      const totalFees = await storage.getTotalFeesCollected();
      
      res.json({
        totalRevenue: (mrr * 12).toFixed(2),
        activeSubscriptions: allSubscriptions.filter((s: any) => s.status === 'active').length,
        freeUsers,
        proUsers,
        enterpriseUsers,
        totalFees,
        monthlyRecurringRevenue: mrr.toFixed(2),
      });
    } catch (error) {
      console.error('Error fetching subscription stats:', error);
      res.status(500).json({ message: 'Failed to fetch subscription stats' });
    }
  });

  // ====================================
  // BETA ACCESS SYSTEM ENDPOINTS
  // ====================================

  // Generate beta invite codes (admin only)
  app.post('/api/admin/beta/generate-codes', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Validate request body
      const validatedData = generateBetaCodesSchema.parse(req.body);
      const { count, maxUses, groupLimit, expiresIn, notes } = validatedData;
      
      const codes = [];
      for (let i = 0; i < count; i++) {
        const code = `BETA-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
        const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 24 * 60 * 60 * 1000) : null;
        
        const [betaCode] = await db
          .insert(betaInviteCodes)
          .values({
            code,
            createdBy: userId,
            maxUses,
            groupLimit,
            expiresAt,
            notes: notes || null,
          })
          .returning();
        
        codes.push(betaCode);
      }
      
      res.json({ codes, count: codes.length });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      console.error('Error generating beta codes:', error);
      res.status(500).json({ message: 'Failed to generate beta codes' });
    }
  });

  // Validate and redeem beta code
  app.post('/api/beta/validate-code', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Validate request body
      const validatedData = validateBetaCodeSchema.parse(req.body);
      const { code } = validatedData;
      
      // Redeem the code in a transaction to prevent race conditions
      let groupLimit: number;
      
      try {
        groupLimit = await db.transaction(async (tx) => {
          // Check if user already redeemed a code (inside transaction)
          const existingRedemption = await tx
            .select()
            .from(betaCodeRedemptions)
            .where(eq(betaCodeRedemptions.userId, userId))
            .limit(1);
          
          if (existingRedemption.length > 0) {
            throw new ValidationError('You have already redeemed a beta code', 400);
          }
          
          // Find and lock the beta code row to prevent concurrent redemptions
          const [betaCode] = await tx
            .select()
            .from(betaInviteCodes)
            .where(eq(betaInviteCodes.code, code))
            .limit(1)
            .for('update'); // Row-level lock
          
          if (!betaCode) {
            throw new ValidationError('Invalid beta code', 404);
          }
          
          if (!betaCode.isActive) {
            throw new ValidationError('This beta code is no longer active', 400);
          }
          
          if (betaCode.expiresAt && new Date(betaCode.expiresAt) < new Date()) {
            throw new ValidationError('This beta code has expired', 400);
          }
          
          // Critical check: verify usage count INSIDE transaction with locked row
          if (betaCode.usedCount >= betaCode.maxUses) {
            throw new ValidationError('This beta code has reached its usage limit', 400);
          }
          
          // Update user to beta user
          await tx
            .update(users)
            .set({
              isBetaUser: true,
              betaJoinedAt: new Date(),
              betaInvitedBy: betaCode.createdBy,
              groupCreationLimit: betaCode.groupLimit,
            })
            .where(eq(users.id, userId));
          
          // Record redemption
          await tx
            .insert(betaCodeRedemptions)
            .values({
              codeId: betaCode.id,
              userId,
              code: betaCode.code,
            });
          
          // Increment used count (safe because row is locked)
          await tx
            .update(betaInviteCodes)
            .set({ usedCount: betaCode.usedCount + 1 })
            .where(eq(betaInviteCodes.id, betaCode.id));
          
          return betaCode.groupLimit;
        });
      } catch (transactionError: any) {
        // Handle validation errors with appropriate status codes
        if (transactionError instanceof ValidationError) {
          return res.status(transactionError.statusCode).json({ message: transactionError.message });
        }
        // Handle unexpected server errors
        console.error('Unexpected error during beta code redemption:', transactionError);
        return res.status(500).json({ message: 'Failed to redeem beta code due to server error' });
      }
      
      res.json({ 
        message: 'Beta code redeemed successfully',
        groupLimit
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      console.error('Error validating beta code:', error);
      res.status(500).json({ message: 'Failed to validate beta code' });
    }
  });

  // Get beta program statistics (admin only)
  app.get('/api/admin/beta/stats', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allCodes = await db.select().from(betaInviteCodes);
      const allRedemptions = await db.select().from(betaCodeRedemptions);
      const betaUsers = await db.select().from(users).where(eq(users.isBetaUser, true));
      
      const activeCodes = allCodes.filter(c => c.isActive && (!c.expiresAt || new Date(c.expiresAt) > new Date()));
      const totalCapacity = activeCodes.reduce((sum, c) => sum + c.maxUses, 0);
      const totalUsed = activeCodes.reduce((sum, c) => sum + c.usedCount, 0);
      
      res.json({
        totalCodes: allCodes.length,
        activeCodes: activeCodes.length,
        totalRedemptions: allRedemptions.length,
        betaUsers: betaUsers.length,
        remainingCapacity: totalCapacity - totalUsed,
        conversionRate: allCodes.length > 0 ? ((allRedemptions.length / totalCapacity) * 100).toFixed(2) : '0',
        codes: allCodes.map(c => ({
          ...c,
          remainingUses: c.maxUses - c.usedCount,
          isExpired: c.expiresAt ? new Date(c.expiresAt) < new Date() : false,
        })),
      });
    } catch (error) {
      console.error('Error fetching beta stats:', error);
      res.status(500).json({ message: 'Failed to fetch beta stats' });
    }
  });

  // ====================================
  // REFERRAL PROGRAM ENDPOINTS
  // ====================================

  // Get user's referral code and stats
  app.get('/api/referrals/my-code', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get or create referral code
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      
      let referralCode = user?.referralCode;
      
      if (!referralCode) {
        // Generate unique referral code
        referralCode = `PARDNA-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        
        await db
          .update(users)
          .set({ referralCode })
          .where(eq(users.id, userId));
      }
      
      // Get referral stats
      const referralStats = await db
        .select()
        .from(referrals)
        .where(eq(referrals.referrerId, userId));
      
      const totalReferrals = referralStats.length;
      const successfulSignups = referralStats.filter(r => r.convertedAt).length;
      const qualifiedReferrals = referralStats.filter(r => r.qualifiedAt).length;
      const totalRewards = referralStats
        .filter(r => r.rewardGranted)
        .reduce((sum, r) => sum + parseFloat(r.rewardAmount || '0'), 0);
      
      res.json({
        referralCode,
        totalReferrals,
        successfulSignups,
        qualifiedReferrals,
        totalRewards: totalRewards.toFixed(2),
        conversionRate: totalReferrals > 0 ? ((successfulSignups / totalReferrals) * 100).toFixed(2) : '0',
      });
    } catch (error) {
      console.error('Error fetching referral code:', error);
      res.status(500).json({ message: 'Failed to fetch referral code' });
    }
  });

  // Track referral (called when someone uses a referral link)
  app.post('/api/referrals/track', async (req, res) => {
    try {
      // Validate request body
      const validatedData = trackReferralSchema.parse(req.body);
      const { referralCode, email } = validatedData;
      
      // Find the referrer
      const [referrer] = await db
        .select()
        .from(users)
        .where(eq(users.referralCode, referralCode))
        .limit(1);
      
      if (!referrer) {
        return res.status(404).json({ message: 'Invalid referral code' });
      }
      
      // Create referral record
      const [referral] = await db
        .insert(referrals)
        .values({
          referrerId: referrer.id,
          referralCode,
          referredEmail: email || null,
          status: 'pending',
        })
        .returning();
      
      res.json({ message: 'Referral tracked', referralId: referral.id });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      console.error('Error tracking referral:', error);
      res.status(500).json({ message: 'Failed to track referral' });
    }
  });

  // Get admin referral analytics
  app.get('/api/admin/referrals/analytics', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allReferrals = await db.select().from(referrals);
      const allUsers = await db.select().from(users);
      
      const totalReferrals = allReferrals.length;
      const successfulSignups = allReferrals.filter(r => r.convertedAt).length;
      const qualifiedReferrals = allReferrals.filter(r => r.qualifiedAt).length;
      
      // Top referrers
      const referrerStats = allReferrals.reduce((acc, r) => {
        const id = r.referrerId;
        if (!acc[id]) acc[id] = { count: 0, converted: 0, qualified: 0 };
        acc[id].count++;
        if (r.convertedAt) acc[id].converted++;
        if (r.qualifiedAt) acc[id].qualified++;
        return acc;
      }, {} as Record<string, { count: number; converted: number; qualified: number }>);
      
      const topReferrers = Object.entries(referrerStats)
        .map(([userId, stats]) => {
          const user = allUsers.find(u => u.id === userId);
          return {
            userId,
            name: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
            email: user?.email,
            ...stats,
          };
        })
        .sort((a, b) => b.qualified - a.qualified)
        .slice(0, 10);
      
      // Geographic distribution
      const geoDistribution = allReferrals.reduce((acc, r) => {
        const user = allUsers.find(u => u.id === r.referredUserId);
        const country = user?.country || 'Unknown';
        acc[country] = (acc[country] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      res.json({
        totalReferrals,
        successfulSignups,
        qualifiedReferrals,
        conversionRate: totalReferrals > 0 ? ((successfulSignups / totalReferrals) * 100).toFixed(2) : '0',
        qualificationRate: successfulSignups > 0 ? ((qualifiedReferrals / successfulSignups) * 100).toFixed(2) : '0',
        topReferrers,
        geoDistribution,
      });
    } catch (error) {
      console.error('Error fetching referral analytics:', error);
      res.status(500).json({ message: 'Failed to fetch referral analytics' });
    }
  });

  // ====================================
  // GEOGRAPHIC TARGETING ENDPOINTS
  // ====================================

  // Update user location
  app.post('/api/profile/location', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Validate request body
      const validatedData = updateLocationSchema.parse(req.body);
      const { country, region, city, timezone, latitude, longitude, locationShared } = validatedData;
      
      await db
        .update(users)
        .set({
          country: country || null,
          region: region || null,
          city: city || null,
          timezone: timezone || null,
          latitude: latitude !== undefined && latitude !== null ? latitude.toString() : null,
          longitude: longitude !== undefined && longitude !== null ? longitude.toString() : null,
          locationShared: locationShared ?? true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
      
      res.json({ message: 'Location updated successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      console.error('Error updating location:', error);
      res.status(500).json({ message: 'Failed to update location' });
    }
  });

  // Get geographic analytics (admin only)
  app.get('/api/admin/geographic-analytics', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allUsers = await db.select().from(users);
      
      // Distribution by country
      const countryDistribution = allUsers.reduce((acc, u) => {
        const country = u.country || 'Unknown';
        acc[country] = (acc[country] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      // Distribution by region
      const regionDistribution = allUsers.reduce((acc, u) => {
        const region = u.region || 'Unknown';
        acc[region] = (acc[region] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      // Users with location shared
      const usersWithLocation = allUsers.filter(u => u.locationShared).length;
      
      // Growth by country (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentUsers = allUsers.filter(u => u.createdAt && new Date(u.createdAt) > thirtyDaysAgo);
      const recentCountryGrowth = recentUsers.reduce((acc, u) => {
        const country = u.country || 'Unknown';
        acc[country] = (acc[country] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      res.json({
        totalUsers: allUsers.length,
        usersWithLocation,
        locationSharingRate: allUsers.length > 0 ? ((usersWithLocation / allUsers.length) * 100).toFixed(2) : '0',
        countryDistribution,
        regionDistribution,
        recentGrowth: {
          period: '30 days',
          byCountry: recentCountryGrowth,
        },
        topCountries: Object.entries(countryDistribution)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 10)
          .map(([country, count]) => ({ country, count })),
      });
    } catch (error) {
      console.error('Error fetching geographic analytics:', error);
      res.status(500).json({ message: 'Failed to fetch geographic analytics' });
    }
  });

  const httpServer = createServer(app);
  
  // Setup WebSocket server for real-time messaging
  setupWebSocketServer(httpServer);
  
  return httpServer;
}
