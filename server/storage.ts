import {
  users,
  groups,
  groupMembers,
  payments,
  paymentReceipts,
  payouts,
  payoutReceipts,
  userProfiles,
  invitations,
  memberMetrics,
  paymentEvents,
  groupAgreements,
  messages,
  notifications,
  videoMeetings,
  memberVerifications,
  blacklist,
  references,
  insuranceFunds,
  insuranceContributions,
  insuranceClaims,
  subscriptionPlans,
  userSubscriptions,
  transactionFees,
  appRatings,
  satisfactionSurveys,
  type User,
  type UpsertUser,
  type Group,
  type InsertGroup,
  type GroupMember,
  type InsertGroupMember,
  type Payment,
  type InsertPayment,
  type PaymentReceipt,
  type InsertPaymentReceipt,
  type Payout,
  type InsertPayout,
  type PayoutReceipt,
  type InsertPayoutReceipt,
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
  type Message,
  type InsertMessage,
  type UpdateMessage,
  type Notification,
  type InsertNotification,
  type UpdateNotification,
  type VideoMeeting,
  type InsertVideoMeeting,
  type MemberVerification,
  type InsertMemberVerification,
  type Blacklist,
  type InsertBlacklist,
  type Reference,
  type InsertReference,
  type InsuranceFund,
  type InsertInsuranceFund,
  type InsuranceContribution,
  type InsertInsuranceContribution,
  type InsuranceClaim,
  type InsertInsuranceClaim,
  type SubscriptionPlan,
  type InsertUserSubscription,
  type UserSubscription,
  type TransactionFee,
  type InsertTransactionFee,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, or, inArray, between, gte, lte } from "drizzle-orm";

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
  getPaymentsDueBetween(startDate: Date, endDate: Date): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: number, payment: Partial<InsertPayment>): Promise<Payment | undefined>;
  
  // Payment receipt operations
  getPaymentReceipt(id: number): Promise<PaymentReceipt | undefined>;
  getPaymentReceiptByPaymentId(paymentId: number): Promise<PaymentReceipt | undefined>;
  getPaymentReceiptsByGroupId(groupId: number): Promise<PaymentReceipt[]>;
  createPaymentReceipt(receipt: InsertPaymentReceipt): Promise<PaymentReceipt>;
  
  // Payout operations
  getPayout(id: number): Promise<Payout | undefined>;
  getPayoutsByGroupId(groupId: number): Promise<Payout[]>;
  getPayoutsScheduledBetween(startDate: Date, endDate: Date): Promise<Payout[]>;
  createPayout(payout: InsertPayout): Promise<Payout>;
  updatePayout(id: number, payout: Partial<InsertPayout>): Promise<Payout | undefined>;
  
  // Payout receipt operations
  getPayoutReceipt(id: number): Promise<PayoutReceipt | undefined>;
  getPayoutReceiptByPayoutId(payoutId: number): Promise<PayoutReceipt | undefined>;
  getPayoutReceiptsByGroupId(groupId: number): Promise<PayoutReceipt[]>;
  createPayoutReceipt(receipt: InsertPayoutReceipt): Promise<PayoutReceipt>;
  
  // Transactional payout confirmation
  confirmPayoutWithReceipt(
    payoutId: number,
    updateData: Partial<InsertPayout>,
    receiptData: InsertPayoutReceipt
  ): Promise<{ payout: Payout; receipt: PayoutReceipt }>;
  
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
  
  // Message operations
  getMessage(id: number): Promise<Message | undefined>;
  getMessagesByGroupId(groupId: number, limit?: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: number, message: UpdateMessage): Promise<Message | undefined>;
  deleteMessage(id: number): Promise<void>;
  
  // Notification operations
  getNotification(id: number): Promise<Notification | undefined>;
  getNotificationsByUserId(userId: string, limit?: number): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  updateNotification(id: number, notification: UpdateNotification): Promise<Notification | undefined>;
  markNotificationAsRead(id: number): Promise<void>;
  markAllNotificationsAsRead(userId: string): Promise<void>;
  
  // Video meeting operations
  getVideoMeeting(id: number): Promise<VideoMeeting | undefined>;
  getVideoMeetingsByGroupId(groupId: number): Promise<VideoMeeting[]>;
  createVideoMeeting(meeting: InsertVideoMeeting): Promise<VideoMeeting>;
  updateVideoMeeting(id: number, meeting: Partial<InsertVideoMeeting>): Promise<VideoMeeting | undefined>;
  
  // Member verification operations
  getVerificationsByUserId(userId: string): Promise<MemberVerification[]>;
  createVerification(verification: InsertMemberVerification): Promise<MemberVerification>;
  
  // Blacklist operations
  getAllBlacklistEntries(): Promise<Blacklist[]>;
  getBlacklistEntriesByUserId(userId: string): Promise<Blacklist[]>;
  createBlacklistEntry(entry: InsertBlacklist): Promise<Blacklist>;
  updateBlacklistEntry(id: number, entry: Partial<Blacklist>): Promise<Blacklist | undefined>;
  
  // Reference operations
  getReferencesByUserId(userId: string): Promise<Reference[]>;
  createReference(reference: InsertReference): Promise<Reference>;
  getReferencesByGroupId(groupId: number): Promise<Reference[]>;
  
  // Insurance fund operations
  getInsuranceFundByGroupId(groupId: number): Promise<InsuranceFund | undefined>;
  createInsuranceFund(fund: InsertInsuranceFund): Promise<InsuranceFund>;
  getInsuranceContributionsByFundId(fundId: number): Promise<InsuranceContribution[]>;
  createInsuranceContribution(contribution: InsertInsuranceContribution): Promise<InsuranceContribution>;
  updateInsuranceFundTotal(fundId: number): Promise<void>;
  getInsuranceClaimsByFundId(fundId: number): Promise<InsuranceClaim[]>;
  createInsuranceClaim(claim: InsertInsuranceClaim): Promise<InsuranceClaim>;
  updateInsuranceClaim(id: number, claim: Partial<InsuranceClaim>): Promise<InsuranceClaim | undefined>;
  
  // Subscription operations
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlanById(id: number): Promise<SubscriptionPlan | undefined>;
  getSubscriptionPlanByName(name: string): Promise<SubscriptionPlan | undefined>;
  getUserSubscription(userId: string): Promise<UserSubscription | undefined>;
  getUserSubscriptionByStripeId(stripeSubscriptionId: string): Promise<UserSubscription | undefined>;
  createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription>;
  updateUserSubscription(userId: string, updates: Partial<UserSubscription>): Promise<UserSubscription | undefined>;
  cancelUserSubscription(userId: string): Promise<UserSubscription | undefined>;
  
  // Transaction fee operations
  createTransactionFee(fee: InsertTransactionFee): Promise<TransactionFee>;
  getTransactionFeesByUserId(userId: string): Promise<TransactionFee[]>;
  getTransactionFeesByGroupId(groupId: number): Promise<TransactionFee[]>;
  getTotalFeesCollected(): Promise<string>; // Returns decimal as string
  
  // Analytics operations
  getPlatformAnalytics(): Promise<{
    totalUsers: number;
    newUsers30d: number;
    activeUsers30d: number;
    retentionRate: number;
    activeGroups: number;
    completedGroups: number;
    totalGroups: number;
    groupCompletionRate: number;
    totalPayments: number;
    completedPayments: number;
    pendingPayments: number;
    latePayments: number;
    paymentCompletionRate: number;
    onTimePaymentRate: number;
  }>;
  
  getRatingAnalytics(): Promise<{
    averageRating: number;
    totalRatings: number;
    ratingDistribution: { 5: number; 4: number; 3: number; 2: number; 1: number; };
    recentReviews: Array<{ id: number; rating: number; review: string | null; createdAt: string; }>;
  }>;
  
  getSatisfactionAnalytics(): Promise<{
    totalResponses: number;
    averageNPS: number;
    npsScore: number;
    averageSatisfaction: number;
    recommendationRate: number;
    topFeatureRequests: Array<{ feature: string; count: number }>;
    commonPainPoints: Array<{ painPoint: string; count: number }>;
  }>;
  
  getUserRating(userId: string): Promise<any>;
  createAppRating(rating: any): Promise<any>;
  createSatisfactionSurvey(survey: any): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0] as User | undefined;
  }
  
  async getUserById(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return (result[0] as User | undefined) || null;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          fullName: userData.fullName,
          profilePicture: userData.profilePicture,
          updatedAt: new Date(),
        },
      })
      .returning() as unknown as User[];
    return user;
  }
  
  async updateUserPhone(id: string, phone: string, smsEnabled: boolean): Promise<void> {
    await db
      .update(users)
      .set({ 
        phone,
        smsNotificationsEnabled: smsEnabled,
        updatedAt: new Date()
      })
      .where(eq(users.id, id));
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
    // Validate group creation limit before transaction (backup to middleware check)
    const [user] = await db.select().from(users).where(eq(users.id, groupData.createdById));
    if (user && user.groupCreationLimit !== null) {
      const existingGroups = await this.getGroupsByUserId(groupData.createdById);
      if (existingGroups.length >= user.groupCreationLimit) {
        throw new Error(`Group creation limit reached. Maximum ${user.groupCreationLimit} groups allowed.`);
      }
    }
    
    // Use transaction to ensure both group and member are created together
    return await db.transaction(async (tx) => {
      // Create the group
      const [group] = await tx.insert(groups).values(groupData).returning();
      
      // Get user details for the member record
      const [user] = await tx.select().from(users).where(eq(users.id, groupData.createdById));
      
      // Add creator as first group member (banker, position 1)
      await tx.insert(groupMembers).values({
        groupId: group.id,
        userId: groupData.createdById,
        name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : 'Group Creator',
        email: user?.email,
        phone: null,
        position: 1,
        role: 'banker',
        status: 'active',
      });
      
      return group;
    });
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

  async getPaymentsDueBetween(startDate: Date, endDate: Date): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(
        and(
          gte(payments.dueDate, startDate),
          lte(payments.dueDate, endDate)
        )
      )
      .orderBy(payments.dueDate);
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

  // Payment receipt operations
  async getPaymentReceipt(id: number): Promise<PaymentReceipt | undefined> {
    const [receipt] = await db.select().from(paymentReceipts).where(eq(paymentReceipts.id, id));
    return receipt;
  }

  async getPaymentReceiptByPaymentId(paymentId: number): Promise<PaymentReceipt | undefined> {
    const [receipt] = await db.select().from(paymentReceipts).where(eq(paymentReceipts.paymentId, paymentId));
    return receipt;
  }

  async getPaymentReceiptsByGroupId(groupId: number): Promise<PaymentReceipt[]> {
    return await db.select().from(paymentReceipts).where(eq(paymentReceipts.groupId, groupId)).orderBy(desc(paymentReceipts.createdAt));
  }

  async createPaymentReceipt(receiptData: InsertPaymentReceipt): Promise<PaymentReceipt> {
    const [receipt] = await db.insert(paymentReceipts).values(receiptData).returning();
    return receipt;
  }

  // Payout operations
  async getPayout(id: number): Promise<Payout | undefined> {
    const [payout] = await db.select().from(payouts).where(eq(payouts.id, id));
    return payout;
  }

  async getPayoutsByGroupId(groupId: number): Promise<Payout[]> {
    return await db.select().from(payouts).where(eq(payouts.groupId, groupId)).orderBy(desc(payouts.scheduledDate));
  }

  async getPayoutsScheduledBetween(startDate: Date, endDate: Date): Promise<Payout[]> {
    return await db
      .select()
      .from(payouts)
      .where(
        and(
          gte(payouts.scheduledDate, startDate),
          lte(payouts.scheduledDate, endDate),
          eq(payouts.status, 'scheduled')
        )
      )
      .orderBy(payouts.scheduledDate);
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

  async getPayoutReceipt(id: number): Promise<PayoutReceipt | undefined> {
    const [receipt] = await db.select().from(payoutReceipts).where(eq(payoutReceipts.id, id));
    return receipt;
  }

  async getPayoutReceiptByPayoutId(payoutId: number): Promise<PayoutReceipt | undefined> {
    const [receipt] = await db.select().from(payoutReceipts).where(eq(payoutReceipts.payoutId, payoutId));
    return receipt;
  }

  async getPayoutReceiptsByGroupId(groupId: number): Promise<PayoutReceipt[]> {
    return await db
      .select()
      .from(payoutReceipts)
      .where(eq(payoutReceipts.groupId, groupId))
      .orderBy(desc(payoutReceipts.createdAt));
  }

  async createPayoutReceipt(receiptData: InsertPayoutReceipt): Promise<PayoutReceipt> {
    const [receipt] = await db.insert(payoutReceipts).values(receiptData).returning();
    return receipt;
  }

  async confirmPayoutWithReceipt(
    payoutId: number,
    updateData: Partial<InsertPayout>,
    receiptData: InsertPayoutReceipt
  ): Promise<{ payout: Payout; receipt: PayoutReceipt }> {
    return await db.transaction(async (tx) => {
      const [payout] = await tx
        .update(payouts)
        .set(updateData)
        .where(eq(payouts.id, payoutId))
        .returning();

      if (!payout) {
        throw new Error(`Payout ${payoutId} not found`);
      }

      const [receipt] = await tx
        .insert(payoutReceipts)
        .values(receiptData)
        .returning();

      return { payout, receipt };
    });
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
        payoutMethod: groups.payoutMethod,
        rotateBanker: groups.rotateBanker,
        status: groups.status,
        latePaymentEnabled: groups.latePaymentEnabled,
        lateFeeType: groups.lateFeeType,
        lateFeeAmount: groups.lateFeeAmount,
        lateFeePercentage: groups.lateFeePercentage,
        gracePeriodDays: groups.gracePeriodDays,
        maxStrikesAllowed: groups.maxStrikesAllowed,
        autoRemoveOnMaxStrikes: groups.autoRemoveOnMaxStrikes,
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

  // Message operations
  async getMessage(id: number): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message;
  }

  async getMessagesByGroupId(groupId: number, limit?: number): Promise<any[]> {
    const query = db
      .select({
        id: messages.id,
        groupId: messages.groupId,
        userId: messages.userId,
        content: messages.content,
        messageType: messages.messageType,
        isEdited: messages.isEdited,
        createdAt: messages.createdAt,
        updatedAt: messages.updatedAt,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
        }
      })
      .from(messages)
      .leftJoin(users, eq(messages.userId, users.id))
      .where(eq(messages.groupId, groupId))
      .orderBy(desc(messages.createdAt));
    
    if (limit) {
      return await query.limit(limit);
    }
    return await query;
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(messageData).returning();
    return message;
  }

  async updateMessage(id: number, messageData: UpdateMessage): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set({ ...messageData, updatedAt: new Date(), isEdited: true })
      .where(eq(messages.id, id))
      .returning();
    return message;
  }

  async deleteMessage(id: number): Promise<void> {
    await db.delete(messages).where(eq(messages.id, id));
  }

  // Notification operations
  async getNotification(id: number): Promise<Notification | undefined> {
    const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
    return notification;
  }

  async getNotificationsByUserId(userId: string, limit?: number): Promise<Notification[]> {
    const query = db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
    
    if (limit) {
      return await query.limit(limit);
    }
    return await query;
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const result = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return result.length;
  }

  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(notificationData).returning();
    return notification;
  }

  async updateNotification(id: number, notificationData: UpdateNotification): Promise<Notification | undefined> {
    const [notification] = await db
      .update(notifications)
      .set(notificationData)
      .where(eq(notifications.id, id))
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  }

  // Video meeting operations
  async getVideoMeeting(id: number): Promise<VideoMeeting | undefined> {
    const [meeting] = await db.select().from(videoMeetings).where(eq(videoMeetings.id, id));
    return meeting;
  }

  async getVideoMeetingsByGroupId(groupId: number): Promise<VideoMeeting[]> {
    return await db
      .select()
      .from(videoMeetings)
      .where(eq(videoMeetings.groupId, groupId))
      .orderBy(desc(videoMeetings.scheduledAt));
  }

  async createVideoMeeting(meetingData: InsertVideoMeeting): Promise<VideoMeeting> {
    const [meeting] = await db.insert(videoMeetings).values(meetingData).returning();
    return meeting;
  }

  async updateVideoMeeting(id: number, meetingData: Partial<InsertVideoMeeting>): Promise<VideoMeeting | undefined> {
    const [meeting] = await db
      .update(videoMeetings)
      .set(meetingData)
      .where(eq(videoMeetings.id, id))
      .returning();
    return meeting;
  }

  // Member verification operations
  async getVerificationsByUserId(userId: string): Promise<MemberVerification[]> {
    return await db
      .select()
      .from(memberVerifications)
      .where(eq(memberVerifications.userId, userId))
      .orderBy(desc(memberVerifications.submittedAt));
  }

  async createVerification(verificationData: InsertMemberVerification): Promise<MemberVerification> {
    const [verification] = await db.insert(memberVerifications).values(verificationData).returning();
    return verification;
  }

  // Blacklist operations
  async getAllBlacklistEntries(): Promise<Blacklist[]> {
    return await db.select().from(blacklist).orderBy(desc(blacklist.createdAt));
  }

  async getBlacklistEntriesByUserId(userId: string): Promise<Blacklist[]> {
    return await db
      .select()
      .from(blacklist)
      .where(eq(blacklist.userId, userId))
      .orderBy(desc(blacklist.createdAt));
  }

  async createBlacklistEntry(entryData: InsertBlacklist): Promise<Blacklist> {
    const [entry] = await db.insert(blacklist).values(entryData).returning();
    return entry;
  }

  async updateBlacklistEntry(id: number, entryData: Partial<Blacklist>): Promise<Blacklist | undefined> {
    const [entry] = await db
      .update(blacklist)
      .set(entryData)
      .where(eq(blacklist.id, id))
      .returning();
    return entry;
  }

  // Reference operations
  async getReferencesByUserId(userId: string): Promise<Reference[]> {
    return await db
      .select()
      .from(references)
      .where(eq(references.referenceFor, userId))
      .orderBy(desc(references.createdAt));
  }

  async createReference(referenceData: InsertReference): Promise<Reference> {
    const [reference] = await db.insert(references).values(referenceData).returning();
    return reference;
  }

  async getReferencesByGroupId(groupId: number): Promise<Reference[]> {
    return await db
      .select()
      .from(references)
      .where(eq(references.groupId, groupId))
      .orderBy(desc(references.createdAt));
  }

  // Insurance fund operations
  async getInsuranceFundByGroupId(groupId: number): Promise<InsuranceFund | undefined> {
    const [fund] = await db
      .select()
      .from(insuranceFunds)
      .where(eq(insuranceFunds.groupId, groupId));
    return fund;
  }

  async createInsuranceFund(fundData: InsertInsuranceFund): Promise<InsuranceFund> {
    const [fund] = await db.insert(insuranceFunds).values(fundData).returning();
    return fund;
  }

  async getInsuranceContributionsByFundId(fundId: number): Promise<InsuranceContribution[]> {
    return await db
      .select()
      .from(insuranceContributions)
      .where(eq(insuranceContributions.fundId, fundId))
      .orderBy(desc(insuranceContributions.contributedAt));
  }

  async createInsuranceContribution(contributionData: InsertInsuranceContribution): Promise<InsuranceContribution> {
    const [contribution] = await db.insert(insuranceContributions).values(contributionData).returning();
    return contribution;
  }

  async updateInsuranceFundTotal(fundId: number): Promise<void> {
    // Calculate total contributions for this fund
    const contributions = await this.getInsuranceContributionsByFundId(fundId);
    const total = contributions.reduce((sum, c) => sum + parseFloat(c.amount.toString()), 0);
    
    await db
      .update(insuranceFunds)
      .set({ 
        totalFund: total.toString(),
        updatedAt: new Date()
      })
      .where(eq(insuranceFunds.id, fundId));
  }

  async getInsuranceClaimsByFundId(fundId: number): Promise<InsuranceClaim[]> {
    return await db
      .select()
      .from(insuranceClaims)
      .where(eq(insuranceClaims.fundId, fundId))
      .orderBy(desc(insuranceClaims.createdAt));
  }

  async createInsuranceClaim(claimData: InsertInsuranceClaim): Promise<InsuranceClaim> {
    const [claim] = await db.insert(insuranceClaims).values(claimData).returning();
    return claim;
  }

  async updateInsuranceClaim(id: number, claimData: Partial<InsuranceClaim>): Promise<InsuranceClaim | undefined> {
    const [claim] = await db
      .update(insuranceClaims)
      .set(claimData)
      .where(eq(insuranceClaims.id, id))
      .returning();
    return claim;
  }

  // Subscription operations
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.sortOrder);
  }

  async getSubscriptionPlanById(id: number): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, id))
      .limit(1);
    return plan;
  }

  async getSubscriptionPlanByName(name: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.name, name))
      .limit(1);
    return plan;
  }

  async getUserSubscription(userId: string): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, userId))
      .limit(1);
    return subscription;
  }

  async getUserSubscriptionByStripeId(stripeSubscriptionId: string): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.stripeSubscriptionId, stripeSubscriptionId))
      .limit(1);
    return subscription;
  }

  async createUserSubscription(subscriptionData: InsertUserSubscription): Promise<UserSubscription> {
    const [subscription] = await db
      .insert(userSubscriptions)
      .values(subscriptionData)
      .returning();
    return subscription;
  }

  async updateUserSubscription(userId: string, updates: Partial<UserSubscription>): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .update(userSubscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userSubscriptions.userId, userId))
      .returning();
    return subscription;
  }

  async cancelUserSubscription(userId: string): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .update(userSubscriptions)
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelAtPeriodEnd: true,
        updatedAt: new Date()
      })
      .where(eq(userSubscriptions.userId, userId))
      .returning();
    return subscription;
  }

  // Transaction fee operations
  async createTransactionFee(feeData: InsertTransactionFee): Promise<TransactionFee> {
    const [fee] = await db
      .insert(transactionFees)
      .values(feeData)
      .returning();
    return fee;
  }

  async getTransactionFeesByUserId(userId: string): Promise<TransactionFee[]> {
    return await db
      .select()
      .from(transactionFees)
      .where(eq(transactionFees.userId, userId))
      .orderBy(desc(transactionFees.createdAt));
  }

  async getTransactionFeesByGroupId(groupId: number): Promise<TransactionFee[]> {
    return await db
      .select()
      .from(transactionFees)
      .where(eq(transactionFees.groupId, groupId))
      .orderBy(desc(transactionFees.createdAt));
  }

  async getTotalFeesCollected(): Promise<string> {
    const result = await db
      .select()
      .from(transactionFees)
      .where(eq(transactionFees.status, 'collected'));
    
    const total = result.reduce((sum, fee) => sum + parseFloat(fee.feeAmount.toString()), 0);
    return total.toString();
  }

  // Analytics operations
  async getPlatformAnalytics() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    
    // Total and recent users
    const allUsers = await db.select().from(users);
    const totalUsers = allUsers.length;
    const newUsers30d = allUsers.filter(u => u.createdAt && new Date(u.createdAt) >= thirtyDaysAgo).length;
    
    // Active users - get all members who joined recently (deduplicated by userId)
    const recentMembersList = await db.select().from(groupMembers)
      .where(gte(groupMembers.joinedAt, thirtyDaysAgo));
    
    // Get all recent payments with their member info
    const recentPaymentsList = await db
      .select({
        userId: groupMembers.userId
      })
      .from(payments)
      .innerJoin(groupMembers, eq(payments.memberId, groupMembers.id))
      .where(gte(payments.createdAt, thirtyDaysAgo));
    
    // Deduplicate by userId to avoid counting users multiple times
    const activeUserIds = new Set<string>();
    recentMembersList.forEach(m => { if (m.userId) activeUserIds.add(m.userId); });
    recentPaymentsList.forEach(p => { if (p.userId) activeUserIds.add(p.userId); });
    const activeUsers30d = activeUserIds.size;
    
    // Cohort retention rate: users from 60-90 days ago who are still active
    const cohortUsers = allUsers.filter(u => 
      u.createdAt && 
      new Date(u.createdAt) >= ninetyDaysAgo && 
      new Date(u.createdAt) < sixtyDaysAgo
    );
    const cohortUserIds = cohortUsers.map(u => u.id);
    const retainedUsers = cohortUserIds.filter(id => activeUserIds.has(id));
    const retentionRate = cohortUserIds.length > 0 ? (retainedUsers.length / cohortUserIds.length * 100) : 0;
    
    // Groups stats
    const allGroups = await db.select().from(groups);
    const totalGroups = allGroups.length;
    const activeGroups = allGroups.filter(g => g.status === 'active').length;
    const completedGroups = allGroups.filter(g => g.status === 'completed').length;
    const groupCompletionRate = totalGroups > 0 ? (completedGroups / totalGroups * 100) : 0;
    
    // Payment stats
    const allPayments = await db.select().from(payments);
    const totalPayments = allPayments.length;
    const completedPayments = allPayments.filter(p => p.status === 'completed').length;
    const pendingPayments = allPayments.filter(p => p.status === 'pending').length;
    const latePayments = allPayments.filter(p => p.status === 'late').length;
    const paymentCompletionRate = totalPayments > 0 ? (completedPayments / totalPayments * 100) : 0;
    
    // On-time payment rate
    const onTimePayments = allPayments.filter(p => 
      p.status === 'completed' && 
      p.paidDate && 
      new Date(p.paidDate) <= new Date(p.dueDate)
    ).length;
    const onTimePaymentRate = totalPayments > 0 ? (onTimePayments / totalPayments * 100) : 0;
    
    return {
      totalUsers,
      newUsers30d,
      activeUsers30d,
      retentionRate: parseFloat(retentionRate.toFixed(1)),
      activeGroups,
      completedGroups,
      totalGroups,
      groupCompletionRate: parseFloat(groupCompletionRate.toFixed(1)),
      totalPayments,
      completedPayments,
      pendingPayments,
      latePayments,
      paymentCompletionRate: parseFloat(paymentCompletionRate.toFixed(1)),
      onTimePaymentRate: parseFloat(onTimePaymentRate.toFixed(1))
    };
  }

  async getRatingAnalytics() {
    const ratings = await db.select().from(appRatings).orderBy(desc(appRatings.createdAt));
    
    const totalRatings = ratings.length;
    const averageRating = totalRatings > 0 
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings 
      : 0;
    
    const ratingDistribution = {
      5: ratings.filter(r => r.rating === 5).length,
      4: ratings.filter(r => r.rating === 4).length,
      3: ratings.filter(r => r.rating === 3).length,
      2: ratings.filter(r => r.rating === 2).length,
      1: ratings.filter(r => r.rating === 1).length
    };
    
    const recentReviews = ratings
      .filter(r => r.review !== null && r.createdAt !== null)
      .slice(0, 10)
      .map(r => ({
        id: r.id,
        rating: r.rating,
        review: r.review,
        createdAt: r.createdAt ? r.createdAt.toISOString() : new Date().toISOString()
      }));
    
    return {
      averageRating: parseFloat(averageRating.toFixed(2)),
      totalRatings,
      ratingDistribution,
      recentReviews
    };
  }

  async getSatisfactionAnalytics() {
    const surveys = await db.select().from(satisfactionSurveys).orderBy(desc(satisfactionSurveys.createdAt));
    
    const totalResponses = surveys.length;
    
    // Calculate average NPS score
    const averageNPS = totalResponses > 0
      ? surveys.reduce((sum, s) => sum + (s.npsScore || 0), 0) / totalResponses
      : 0;
    
    // Calculate NPS (promoters 9-10, passives 7-8, detractors 0-6)
    const promoters = surveys.filter(s => (s.npsScore || 0) >= 9).length;
    const detractors = surveys.filter(s => (s.npsScore || 0) <= 6).length;
    const npsScore = totalResponses > 0 
      ? ((promoters - detractors) / totalResponses * 100) 
      : 0;
    
    // Recommendation rate
    const wouldRecommend = surveys.filter(s => s.wouldRecommend === true).length;
    const recommendationRate = totalResponses > 0 ? (wouldRecommend / totalResponses * 100) : 0;
    
    // Average satisfaction (0-10 scale)
    const averageSatisfaction = averageNPS;
    
    // Simple feature requests and pain points (would need more sophisticated text analysis in production)
    const topFeatureRequests: Array<{ feature: string; count: number }> = [];
    const commonPainPoints: Array<{ painPoint: string; count: number }> = [];
    
    return {
      totalResponses,
      averageNPS: parseFloat(averageNPS.toFixed(2)),
      npsScore: parseFloat(npsScore.toFixed(1)),
      averageSatisfaction: parseFloat(averageSatisfaction.toFixed(2)),
      recommendationRate: parseFloat(recommendationRate.toFixed(1)),
      topFeatureRequests,
      commonPainPoints
    };
  }

  async getUserRating(userId: string) {
    const [rating] = await db
      .select()
      .from(appRatings)
      .where(eq(appRatings.userId, userId))
      .orderBy(desc(appRatings.createdAt))
      .limit(1);
    return rating || null;
  }

  async createAppRating(ratingData: any) {
    // Check if user already has a rating
    const existing = await this.getUserRating(ratingData.userId);
    
    if (existing) {
      // Update existing rating
      const [updated] = await db
        .update(appRatings)
        .set({
          rating: ratingData.rating,
          review: ratingData.review || null,
          platform: ratingData.platform || 'web',
          createdAt: new Date() // Update timestamp
        })
        .where(eq(appRatings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new rating
      const [rating] = await db
        .insert(appRatings)
        .values({
          userId: ratingData.userId,
          rating: ratingData.rating,
          review: ratingData.review || null,
          platform: ratingData.platform || 'web'
        })
        .returning();
      return rating;
    }
  }

  async createSatisfactionSurvey(surveyData: any) {
    const [survey] = await db
      .insert(satisfactionSurveys)
      .values({
        userId: surveyData.userId,
        surveyType: surveyData.surveyType || 'nps',
        npsScore: surveyData.npsScore || null,
        wouldRecommend: surveyData.wouldRecommend || null,
        feedback: surveyData.feedback || null
      })
      .returning();
    return survey;
  }
}

export const storage = new DatabaseStorage();
