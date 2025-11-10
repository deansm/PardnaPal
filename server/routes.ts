import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertGroupSchema, 
  insertGroupMemberSchema, 
  insertPaymentSchema, 
  updatePaymentSchema,
  insertUserProfileSchema,
  insertInvitationSchema,
  updateInvitationSchema,
  insertMemberMetricSchema,
  insertPaymentEventSchema
} from "@shared/schema";
import { z } from "zod";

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
      const groups = await storage.getGroupsByUserId(userId);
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

  app.post('/api/groups', isAuthenticated, async (req: any, res) => {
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
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const payments = await storage.getPaymentsByGroupId(groupId);
      res.json(payments);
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
      await storage.createGroupMember({
        groupId: invitation.groupId,
        userId: userId,
        name: invitation.invitedName,
        email: invitation.invitedEmail || undefined,
        phone: invitation.invitedPhone || undefined,
        position: invitation.position!,
        status: 'active',
      });
      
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

  const httpServer = createServer(app);
  return httpServer;
}
