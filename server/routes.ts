import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertGroupSchema, insertGroupMemberSchema, insertPaymentSchema, updatePaymentSchema } from "@shared/schema";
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

      // Check if user is the creator
      const userId = req.user.claims.sub;
      if (group.createdById !== userId) {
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
      
      // Verify user owns the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      if (group.createdById !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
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

  const httpServer = createServer(app);
  return httpServer;
}
