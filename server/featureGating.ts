import type { RequestHandler } from "express";
import { storage } from "./storage";

export interface UserPlanInfo {
  planName: string;
  maxGroups: number | null;
  maxMembersPerGroup: number | null;
  prioritySupport: boolean;
  bankerTools: boolean;
  insuranceOptions: boolean;
  whiteLabel: boolean;
  transactionFeePercent: string;
}

// Get user's current plan and limits
export async function getUserPlanInfo(userId: string): Promise<UserPlanInfo> {
  const subscription = await storage.getUserSubscription(userId);
  
  if (!subscription) {
    // User is on free plan
    const freePlan = await storage.getSubscriptionPlanByName("free");
    if (!freePlan) {
      throw new Error("Free plan not found");
    }
    
    return {
      planName: freePlan.name,
      maxGroups: freePlan.maxGroups,
      maxMembersPerGroup: freePlan.maxMembersPerGroup,
      prioritySupport: freePlan.prioritySupport,
      bankerTools: freePlan.bankerTools,
      insuranceOptions: freePlan.insuranceOptions,
      whiteLabel: freePlan.whiteLabel,
      transactionFeePercent: freePlan.transactionFeePercent || "0",
    };
  }

  const plan = await storage.getSubscriptionPlanById(subscription.planId);
  if (!plan) {
    throw new Error("Subscription plan not found");
  }

  return {
    planName: plan.name,
    maxGroups: plan.maxGroups,
    maxMembersPerGroup: plan.maxMembersPerGroup,
    prioritySupport: plan.prioritySupport,
    bankerTools: plan.bankerTools,
    insuranceOptions: plan.insuranceOptions,
    whiteLabel: plan.whiteLabel,
    transactionFeePercent: plan.transactionFeePercent || "0",
  };
}

// Middleware to check if user can create a new group
export const canCreateGroup: RequestHandler = async (req, res, next) => {
  try {
    const userId = (req.user as any).claims.sub;
    const planInfo = await getUserPlanInfo(userId);

    // If maxGroups is null, unlimited groups allowed
    if (planInfo.maxGroups === null) {
      return next();
    }

    // Check current group count
    const userGroups = await storage.getGroupsByUserId(userId);
    
    if (userGroups.length >= planInfo.maxGroups) {
      return res.status(403).json({
        message: "Group limit reached for your plan",
        limit: planInfo.maxGroups,
        current: userGroups.length,
        upgrade: true,
      });
    }

    next();
  } catch (error: any) {
    console.error("Feature gating error:", error);
    res.status(500).json({ message: "Error checking plan limits" });
  }
};

// Middleware to check if group can have specified number of members
export const canAddGroupMembers: RequestHandler = async (req, res, next) => {
  try {
    const userId = (req.user as any).claims.sub;
    const planInfo = await getUserPlanInfo(userId);
    const requestedMembers = req.body.totalMembers || req.body.members?.length || 0;

    // If maxMembersPerGroup is null, unlimited members allowed
    if (planInfo.maxMembersPerGroup === null) {
      return next();
    }

    if (requestedMembers > planInfo.maxMembersPerGroup) {
      return res.status(403).json({
        message: "Member limit exceeded for your plan",
        limit: planInfo.maxMembersPerGroup,
        requested: requestedMembers,
        upgrade: true,
      });
    }

    next();
  } catch (error: any) {
    console.error("Feature gating error:", error);
    res.status(500).json({ message: "Error checking member limits" });
  }
};

// Middleware to check if user has access to banker tools
export const requiresBankerTools: RequestHandler = async (req, res, next) => {
  try {
    const userId = (req.user as any).claims.sub;
    const planInfo = await getUserPlanInfo(userId);

    if (!planInfo.bankerTools) {
      return res.status(403).json({
        message: "This feature requires an Enterprise plan",
        feature: "Banker Tools",
        upgrade: true,
      });
    }

    next();
  } catch (error: any) {
    console.error("Feature gating error:", error);
    res.status(500).json({ message: "Error checking feature access" });
  }
};

// Middleware to check if user has access to insurance options
export const requiresInsuranceAccess: RequestHandler = async (req, res, next) => {
  try {
    const userId = (req.user as any).claims.sub;
    const planInfo = await getUserPlanInfo(userId);

    if (!planInfo.insuranceOptions) {
      return res.status(403).json({
        message: "This feature requires an Enterprise plan",
        feature: "Insurance/Guarantee Fund",
        upgrade: true,
      });
    }

    next();
  } catch (error: any) {
    console.error("Feature gating error:", error);
    res.status(500).json({ message: "Error checking feature access" });
  }
};

// Helper to check if user should pay transaction fees
export async function calculateTransactionFee(userId: string, paymentAmount: number): Promise<{ feePercent: number; feeAmount: number }> {
  const planInfo = await getUserPlanInfo(userId);
  const feePercent = parseFloat(planInfo.transactionFeePercent);
  const feeAmount = (paymentAmount * feePercent) / 100;
  
  return {
    feePercent,
    feeAmount,
  };
}

// API endpoint to get user's current plan and limits
export const getUserPlanLimits: RequestHandler = async (req, res) => {
  try {
    const userId = (req.user as any).claims.sub;
    const planInfo = await getUserPlanInfo(userId);
    
    // Get current usage
    const userGroups = await storage.getGroupsByUserId(userId);
    
    res.json({
      plan: planInfo,
      usage: {
        groupsCreated: userGroups.length,
      },
    });
  } catch (error: any) {
    console.error("Error fetching plan limits:", error);
    res.status(500).json({ message: "Error fetching plan information" });
  }
};
