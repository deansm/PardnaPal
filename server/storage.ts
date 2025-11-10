import {
  users,
  groups,
  groupMembers,
  payments,
  payouts,
  userProfiles,
  invitations,
  memberMetrics,
  paymentEvents,
  groupAgreements,
  type User,
  type UpsertUser,
  type Group,
  type InsertGroup,
  type GroupMember,
  type InsertGroupMember,
  type Payment,
  type InsertPayment,
  type Payout,
  type InsertPayout,
  type UserProfile,
  type InsertUserProfile,
  type Invitation,
  type InsertInvitation,
  type UpdateInvitation,
  type MemberMetric,
  type InsertMemberMetric,
  type PaymentEvent,
  type InsertPaymentEvent,
  type GroupAgreement,
  type InsertGroupAgreement,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, or, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Group operations
  getGroup(id: number): Promise<Group | undefined>;
  getGroupsByUserId(userId: string): Promise<Group[]>;
  createGroup(group: InsertGroup): Promise<Group>;
  updateGroup(id: number, group: Partial<InsertGroup>): Promise<Group | undefined>;
  deleteGroup(id: number): Promise<void>;
  
  // Group member operations
  getGroupMembers(groupId: number): Promise<GroupMember[]>;
  getGroupMember(id: number): Promise<GroupMember | undefined>;
  isUserGroupMember(groupId: number, userId: string): Promise<boolean>;
  createGroupMember(member: InsertGroupMember): Promise<GroupMember>;
  updateGroupMember(id: number, member: Partial<InsertGroupMember>): Promise<GroupMember | undefined>;
  deleteGroupMember(id: number): Promise<void>;
  
  // Payment operations
  getPayment(id: number): Promise<Payment | undefined>;
  getPaymentsByGroupId(groupId: number): Promise<Payment[]>;
  getPaymentsByMemberId(memberId: number): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: number, payment: Partial<InsertPayment>): Promise<Payment | undefined>;
  
  // Payout operations
  getPayoutsByGroupId(groupId: number): Promise<Payout[]>;
  createPayout(payout: InsertPayout): Promise<Payout>;
  updatePayout(id: number, payout: Partial<InsertPayout>): Promise<Payout | undefined>;
  
  // User profile operations
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  upsertUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;
  
  // Invitation operations
  getInvitation(id: number): Promise<Invitation | undefined>;
  getInvitationsByUserId(userId: string): Promise<Invitation[]>; // For invited user
  getInvitationsByGroupId(groupId: number): Promise<Invitation[]>;
  getPendingInvitationsForUser(emailOrPhone: string): Promise<Invitation[]>;
  createInvitation(invitation: InsertInvitation): Promise<Invitation>;
  updateInvitation(id: number, invitation: UpdateInvitation): Promise<Invitation | undefined>;
  deleteInvitation(id: number): Promise<void>;
  
  // Member metrics operations
  getMemberMetric(userId: string, groupId: number): Promise<MemberMetric | undefined>;
  getMemberMetricsByUserId(userId: string): Promise<MemberMetric[]>;
  getMemberMetricsByGroupId(groupId: number): Promise<MemberMetric[]>;
  upsertMemberMetric(metric: InsertMemberMetric): Promise<MemberMetric>;
  
  // Payment event operations
  getPaymentEventsByPaymentId(paymentId: number): Promise<PaymentEvent[]>;
  getPaymentEventsByGroupId(groupId: number): Promise<PaymentEvent[]>;
  getPaymentEventsByUserId(userId: string): Promise<PaymentEvent[]>;
  createPaymentEvent(event: InsertPaymentEvent): Promise<PaymentEvent>;
  
  // Group agreement operations
  getGroupAgreement(userId: string, groupId: number): Promise<GroupAgreement | undefined>;
  getGroupAgreementsByGroupId(groupId: number): Promise<GroupAgreement[]>;
  createGroupAgreement(agreement: InsertGroupAgreement): Promise<GroupAgreement>;
  hasUserAgreedToGroup(userId: string, groupId: number): Promise<boolean>;
  
  // Helper methods for multi-group membership
  getGroupsByMemberUserId(userId: string): Promise<Group[]>; // Groups user is a member of (not created)
  getAllUserGroups(userId: string): Promise<Group[]>; // Both created and member of
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Group operations
  async getGroup(id: number): Promise<Group | undefined> {
    const [group] = await db.select().from(groups).where(eq(groups.id, id));
    return group;
  }

  async getGroupsByUserId(userId: string): Promise<Group[]> {
    return await db.select().from(groups).where(eq(groups.createdById, userId)).orderBy(desc(groups.createdAt));
  }

  async createGroup(groupData: InsertGroup): Promise<Group> {
    const [group] = await db.insert(groups).values(groupData).returning();
    return group;
  }

  async updateGroup(id: number, groupData: Partial<InsertGroup>): Promise<Group | undefined> {
    const [group] = await db
      .update(groups)
      .set({ ...groupData, updatedAt: new Date() })
      .where(eq(groups.id, id))
      .returning();
    return group;
  }

  async deleteGroup(id: number): Promise<void> {
    await db.delete(groups).where(eq(groups.id, id));
  }

  // Group member operations
  async getGroupMembers(groupId: number): Promise<GroupMember[]> {
    return await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
  }

  async getGroupMember(id: number): Promise<GroupMember | undefined> {
    const [member] = await db.select().from(groupMembers).where(eq(groupMembers.id, id));
    return member;
  }

  async isUserGroupMember(groupId: number, userId: string): Promise<boolean> {
    const [member] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)))
      .limit(1);
    return !!member;
  }

  async createGroupMember(memberData: InsertGroupMember): Promise<GroupMember> {
    const [member] = await db.insert(groupMembers).values(memberData).returning();
    return member;
  }

  async updateGroupMember(id: number, memberData: Partial<InsertGroupMember>): Promise<GroupMember | undefined> {
    const [member] = await db
      .update(groupMembers)
      .set(memberData)
      .where(eq(groupMembers.id, id))
      .returning();
    return member;
  }

  async deleteGroupMember(id: number): Promise<void> {
    await db.delete(groupMembers).where(eq(groupMembers.id, id));
  }

  // Payment operations
  async getPayment(id: number): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment;
  }

  async getPaymentsByGroupId(groupId: number): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.groupId, groupId)).orderBy(desc(payments.dueDate));
  }

  async getPaymentsByMemberId(memberId: number): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.memberId, memberId)).orderBy(desc(payments.dueDate));
  }

  async createPayment(paymentData: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(payments).values(paymentData).returning();
    return payment;
  }

  async updatePayment(id: number, paymentData: Partial<InsertPayment>): Promise<Payment | undefined> {
    const [payment] = await db
      .update(payments)
      .set(paymentData)
      .where(eq(payments.id, id))
      .returning();
    return payment;
  }

  // Payout operations
  async getPayoutsByGroupId(groupId: number): Promise<Payout[]> {
    return await db.select().from(payouts).where(eq(payouts.groupId, groupId)).orderBy(desc(payouts.scheduledDate));
  }

  async createPayout(payoutData: InsertPayout): Promise<Payout> {
    const [payout] = await db.insert(payouts).values(payoutData).returning();
    return payout;
  }

  async updatePayout(id: number, payoutData: Partial<InsertPayout>): Promise<Payout | undefined> {
    const [payout] = await db
      .update(payouts)
      .set(payoutData)
      .where(eq(payouts.id, id))
      .returning();
    return payout;
  }

  // User profile operations
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile;
  }

  async upsertUserProfile(profileData: InsertUserProfile): Promise<UserProfile> {
    const [profile] = await db
      .insert(userProfiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          ...profileData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  async updateUserProfile(userId: string, profileData: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const [profile] = await db
      .update(userProfiles)
      .set({ ...profileData, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return profile;
  }

  // Invitation operations
  async getInvitation(id: number): Promise<Invitation | undefined> {
    const [invitation] = await db.select().from(invitations).where(eq(invitations.id, id));
    return invitation;
  }

  async getInvitationsByUserId(userId: string): Promise<Invitation[]> {
    return await db
      .select()
      .from(invitations)
      .where(eq(invitations.invitedUserId, userId))
      .orderBy(desc(invitations.createdAt));
  }

  async getInvitationsByGroupId(groupId: number): Promise<Invitation[]> {
    return await db
      .select()
      .from(invitations)
      .where(eq(invitations.groupId, groupId))
      .orderBy(desc(invitations.createdAt));
  }

  async getPendingInvitationsForUser(emailOrPhone: string): Promise<Invitation[]> {
    return await db
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.status, 'pending'),
          or(
            eq(invitations.invitedEmail, emailOrPhone),
            eq(invitations.invitedPhone, emailOrPhone)
          )
        )
      )
      .orderBy(desc(invitations.createdAt));
  }

  async createInvitation(invitationData: InsertInvitation): Promise<Invitation> {
    const [invitation] = await db.insert(invitations).values(invitationData).returning();
    return invitation;
  }

  async updateInvitation(id: number, invitationData: UpdateInvitation): Promise<Invitation | undefined> {
    const [invitation] = await db
      .update(invitations)
      .set(invitationData as any)
      .where(eq(invitations.id, id))
      .returning();
    return invitation;
  }

  async deleteInvitation(id: number): Promise<void> {
    await db.delete(invitations).where(eq(invitations.id, id));
  }

  // Member metrics operations
  async getMemberMetric(userId: string, groupId: number): Promise<MemberMetric | undefined> {
    const [metric] = await db
      .select()
      .from(memberMetrics)
      .where(and(eq(memberMetrics.userId, userId), eq(memberMetrics.groupId, groupId)));
    return metric;
  }

  async getMemberMetricsByUserId(userId: string): Promise<MemberMetric[]> {
    return await db.select().from(memberMetrics).where(eq(memberMetrics.userId, userId));
  }

  async getMemberMetricsByGroupId(groupId: number): Promise<MemberMetric[]> {
    return await db.select().from(memberMetrics).where(eq(memberMetrics.groupId, groupId));
  }

  async upsertMemberMetric(metricData: InsertMemberMetric): Promise<MemberMetric> {
    const [metric] = await db
      .insert(memberMetrics)
      .values(metricData)
      .onConflictDoUpdate({
        target: [memberMetrics.userId, memberMetrics.groupId],
        set: {
          ...metricData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return metric;
  }

  // Payment event operations
  async getPaymentEventsByPaymentId(paymentId: number): Promise<PaymentEvent[]> {
    return await db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.paymentId, paymentId))
      .orderBy(desc(paymentEvents.createdAt));
  }

  async getPaymentEventsByGroupId(groupId: number): Promise<PaymentEvent[]> {
    return await db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.groupId, groupId))
      .orderBy(desc(paymentEvents.createdAt));
  }

  async getPaymentEventsByUserId(userId: string): Promise<PaymentEvent[]> {
    return await db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.userId, userId))
      .orderBy(desc(paymentEvents.createdAt));
  }

  async createPaymentEvent(eventData: InsertPaymentEvent): Promise<PaymentEvent> {
    const [event] = await db.insert(paymentEvents).values(eventData).returning();
    return event;
  }

  // Group agreement operations
  async getGroupAgreement(userId: string, groupId: number): Promise<GroupAgreement | undefined> {
    const [agreement] = await db
      .select()
      .from(groupAgreements)
      .where(and(eq(groupAgreements.userId, userId), eq(groupAgreements.groupId, groupId)));
    return agreement;
  }

  async getGroupAgreementsByGroupId(groupId: number): Promise<GroupAgreement[]> {
    return await db
      .select()
      .from(groupAgreements)
      .where(eq(groupAgreements.groupId, groupId));
  }

  async createGroupAgreement(agreementData: InsertGroupAgreement): Promise<GroupAgreement> {
    const [agreement] = await db.insert(groupAgreements).values(agreementData).returning();
    return agreement;
  }

  async hasUserAgreedToGroup(userId: string, groupId: number): Promise<boolean> {
    const agreement = await this.getGroupAgreement(userId, groupId);
    return agreement?.agreedToTerms === true;
  }

  // Helper methods for multi-group membership
  async getGroupsByMemberUserId(userId: string): Promise<Group[]> {
    // Get groups where user is a member (excluding groups they created to avoid duplicates)
    const result = await db
      .select({
        id: groups.id,
        name: groups.name,
        description: groups.description,
        handAmount: groups.handAmount,
        paymentFrequency: groups.paymentFrequency,
        totalMembers: groups.totalMembers,
        startDate: groups.startDate,
        endDate: groups.endDate,
        status: groups.status,
        createdById: groups.createdById,
        createdAt: groups.createdAt,
        updatedAt: groups.updatedAt,
      })
      .from(groupMembers)
      .innerJoin(groups, eq(groupMembers.groupId, groups.id))
      .where(
        and(
          eq(groupMembers.userId, userId),
          eq(groupMembers.status, 'active')
        )
      )
      .orderBy(desc(groups.createdAt));
    
    return result;
  }

  async getAllUserGroups(userId: string): Promise<Group[]> {
    // Get groups created by user
    const createdGroups = await this.getGroupsByUserId(userId);
    
    // Get groups where user is a member
    const memberGroups = await this.getGroupsByMemberUserId(userId);
    
    // Combine and deduplicate by group ID
    const groupMap = new Map<number, Group>();
    
    for (const group of createdGroups) {
      groupMap.set(group.id, group);
    }
    
    for (const group of memberGroups) {
      if (!groupMap.has(group.id)) {
        groupMap.set(group.id, group);
      }
    }
    
    // Return sorted by creation date (most recent first)
    return Array.from(groupMap.values()).sort((a, b) => {
      return new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime();
    });
  }
}

export const storage = new DatabaseStorage();
