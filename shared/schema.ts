import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  email: varchar("email").notNull().unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phone: varchar("phone", { length: 50 }),
  smsNotificationsEnabled: boolean("sms_notifications_enabled").default(false),
  // Two-Factor Authentication fields
  twoFactorSecret: text("two_factor_secret"), // Encrypted TOTP secret
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorBackupCodes: text("two_factor_backup_codes").array(), // Encrypted backup codes
  twoFactorVerifiedAt: timestamp("two_factor_verified_at"),
  // Age verification and legal compliance
  dateOfBirth: timestamp("date_of_birth"),
  ageVerified: boolean("age_verified").default(false),
  ageVerifiedAt: timestamp("age_verified_at"),
  termsAcceptedAt: timestamp("terms_accepted_at"),
  termsVersion: varchar("terms_version", { length: 20 }), // e.g., "1.0.0"
  privacyAcceptedAt: timestamp("privacy_accepted_at"),
  privacyVersion: varchar("privacy_version", { length: 20 }), // e.g., "1.0.0"
  complianceComplete: boolean("compliance_complete").default(false),
  // Beta Access System fields
  isBetaUser: boolean("is_beta_user").default(false),
  betaJoinedAt: timestamp("beta_joined_at"),
  betaInvitedBy: varchar("beta_invited_by").references(() => users.id),
  groupCreationLimit: integer("group_creation_limit").default(3), // Beta users limited to 3 groups initially
  // Referral Program fields
  referralCode: varchar("referral_code", { length: 20 }).unique(),
  referredBy: varchar("referred_by").references(() => users.id),
  // Geographic Targeting fields
  country: varchar("country", { length: 100 }),
  region: varchar("region", { length: 100 }),
  city: varchar("city", { length: 100 }),
  timezone: varchar("timezone", { length: 100 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  locationShared: boolean("location_shared").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type UserSmsPreferences = Pick<User, "phone" | "smsNotificationsEnabled">;

// Audit logs table - Immutable audit trail for all financial and security events
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  action: varchar("action", { length: 100 }).notNull(), // e.g., 'payment.created', 'group.updated'
  entityType: varchar("entity_type", { length: 50 }).notNull(), // e.g., 'payment', 'group', 'user'
  entityId: varchar("entity_id", { length: 255 }).notNull(),
  metadata: jsonb("metadata"), // Additional context (old values, new values, etc.)
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  requestId: varchar("request_id", { length: 100 }), // For tracing related actions
  previousHash: varchar("previous_hash", { length: 64 }), // Hash chain for tamper detection
  currentHash: varchar("current_hash", { length: 64 }), // SHA-256 of this record
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("audit_logs_user_idx").on(table.userId),
  index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  index("audit_logs_created_at_idx").on(table.createdAt),
  index("audit_logs_action_idx").on(table.action),
]);

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
  currentHash: true,
  previousHash: true,
});

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;

// Encryption keys table - For managing data encryption keys
export const encryptionKeys = pgTable("encryption_keys", {
  id: serial("id").primaryKey(),
  keyName: varchar("key_name", { length: 100 }).notNull().unique(),
  encryptedKey: text("encrypted_key").notNull(), // Encrypted with master key
  keyVersion: integer("key_version").notNull().default(1),
  algorithm: varchar("algorithm", { length: 50 }).notNull().default('aes-256-gcm'),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  rotatedAt: timestamp("rotated_at"),
}, (table) => [
  index("encryption_keys_name_idx").on(table.keyName),
  index("encryption_keys_active_idx").on(table.isActive),
]);

// Pardna groups table
export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  handAmount: decimal("hand_amount", { precision: 10, scale: 2 }).notNull(),
  paymentFrequency: varchar("payment_frequency", { length: 50 }).notNull(), // 'weekly', 'bi-weekly', 'monthly'
  totalMembers: integer("total_members").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  payoutMethod: varchar("payout_method", { length: 50 }).notNull().default('fixed'), // 'fixed', 'random', 'bidding'
  rotateBanker: boolean("rotate_banker").notNull().default(false), // Whether to rotate banker role each cycle
  status: varchar("status", { length: 50 }).notNull().default('active'), // 'active', 'completed', 'cancelled'
  // Late Payment Consequences Configuration
  latePaymentEnabled: boolean("late_payment_enabled").default(true),
  lateFeeType: varchar("late_fee_type", { length: 50 }).default('none'), // 'none', 'flat', 'percentage'
  lateFeeAmount: decimal("late_fee_amount", { precision: 10, scale: 2 }).default('0'),
  lateFeePercentage: decimal("late_fee_percentage", { precision: 5, scale: 2 }).default('0'),
  gracePeriodDays: integer("grace_period_days").default(0), // Days before late fees apply
  maxStrikesAllowed: integer("max_strikes_allowed").default(3), // Number of late payments before removal
  autoRemoveOnMaxStrikes: boolean("auto_remove_on_max_strikes").default(false),
  createdById: varchar("created_by_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertGroupSchema = createInsertSchema(groups, {
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type Group = typeof groups.$inferSelect;

// Group members table
export const groupMembers = pgTable("group_members", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  position: integer("position").notNull(), // Position in rotation (1-based)
  role: varchar("role", { length: 50 }).notNull().default('member'), // 'banker', 'member'
  status: varchar("status", { length: 50 }).notNull().default('active'), // 'active', 'inactive'
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const insertGroupMemberSchema = createInsertSchema(groupMembers).omit({
  id: true,
  joinedAt: true,
});

export type InsertGroupMember = z.infer<typeof insertGroupMemberSchema>;
export type GroupMember = typeof groupMembers.$inferSelect;

// Payments table
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  memberId: integer("member_id").notNull().references(() => groupMembers.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  dueDate: timestamp("due_date").notNull(),
  paidDate: timestamp("paid_date"),
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'paid', 'pending', 'late'
  paymentMethod: varchar("payment_method", { length: 100 }), // 'stripe', 'paypal', 'venmo', 'cashapp', 'zelle', 'bank_transfer', 'manual'
  // Late Payment Tracking
  lateFeeApplied: decimal("late_fee_applied", { precision: 10, scale: 2 }).default('0'),
  daysLate: integer("days_late").default(0),
  strikeIssued: boolean("strike_issued").default(false),
  // Payment Receipt
  receiptUrl: varchar("receipt_url", { length: 500 }),
  receiptSentAt: timestamp("receipt_sent_at"),
  // External Payment IDs
  stripePaymentId: varchar("stripe_payment_id", { length: 255 }),
  paypalTransactionId: varchar("paypal_transaction_id", { length: 255 }),
  externalTransactionId: varchar("external_transaction_id", { length: 255 }), // For other payment methods
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updatePaymentSchema = insertPaymentSchema.partial().omit({
  groupId: true,
  memberId: true,
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type UpdatePayment = z.infer<typeof updatePaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Payment Receipts table - For tracking payment receipt generation and delivery
export const paymentReceipts = pgTable("payment_receipts", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id").notNull().references(() => payments.id, { onDelete: 'cascade' }),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  memberId: integer("member_id").notNull().references(() => groupMembers.id, { onDelete: 'cascade' }),
  receiptNumber: varchar("receipt_number", { length: 50 }).notNull().unique(), // e.g., "RCP-2025-001234"
  receiptUrl: varchar("receipt_url", { length: 500 }), // URL to PDF receipt
  pdfGenerated: boolean("pdf_generated").default(false),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  emailTo: varchar("email_to", { length: 255 }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  lateFee: decimal("late_fee", { precision: 10, scale: 2 }).default('0'),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 100 }),
  transactionId: varchar("transaction_id", { length: 255 }),
  paidDate: timestamp("paid_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPaymentReceiptSchema = createInsertSchema(paymentReceipts).omit({
  id: true,
  createdAt: true,
});

export type InsertPaymentReceipt = z.infer<typeof insertPaymentReceiptSchema>;
export type PaymentReceipt = typeof paymentReceipts.$inferSelect;

// Payout schedule table
export const payouts = pgTable("payouts", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  memberId: integer("member_id").notNull().references(() => groupMembers.id, { onDelete: 'cascade' }),
  scheduledDate: timestamp("scheduled_date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default('scheduled'), // 'scheduled', 'paid', 'missed'
  paidDate: timestamp("paid_date"),
  // Receipt tracking
  receiptNumber: varchar("receipt_number", { length: 100 }),
  receiptUrl: varchar("receipt_url", { length: 500 }),
  receiptSentAt: timestamp("receipt_sent_at"),
  confirmedBy: varchar("confirmed_by").references(() => users.id), // Banker who confirmed payout
  paymentMethod: varchar("payment_method", { length: 100 }), // How payout was distributed
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPayoutSchema = createInsertSchema(payouts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPayout = z.infer<typeof insertPayoutSchema>;
export type Payout = typeof payouts.$inferSelect;

// Payout receipts table - Track digital receipts for payouts
export const payoutReceipts = pgTable("payout_receipts", {
  id: serial("id").primaryKey(),
  payoutId: integer("payout_id").notNull().references(() => payouts.id, { onDelete: 'cascade' }),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  memberId: integer("member_id").notNull().references(() => groupMembers.id, { onDelete: 'cascade' }),
  receiptNumber: varchar("receipt_number", { length: 100 }).notNull().unique(),
  receiptUrl: varchar("receipt_url", { length: 500 }),
  pdfGenerated: boolean("pdf_generated").default(false),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  emailTo: varchar("email_to", { length: 255 }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 100 }),
  paidDate: timestamp("paid_date").notNull(),
  cycleNumber: integer("cycle_number"), // Which cycle/round of the group
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPayoutReceiptSchema = createInsertSchema(payoutReceipts).omit({
  id: true,
  createdAt: true,
});

export type InsertPayoutReceipt = z.infer<typeof insertPayoutReceiptSchema>;
export type PayoutReceipt = typeof payoutReceipts.$inferSelect;

// User profiles table - Extended profile information
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  bio: text("bio"),
  phone: varchar("phone", { length: 50 }),
  trustScore: decimal("trust_score", { precision: 5, scale: 2 }).default('0'),
  totalGroupsJoined: integer("total_groups_joined").default(0),
  totalGroupsCreated: integer("total_groups_created").default(0),
  totalContributed: decimal("total_contributed", { precision: 12, scale: 2 }).default('0'),
  onTimePaymentRate: decimal("on_time_payment_rate", { precision: 5, scale: 2 }).default('0'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;

// Invitations table - Track group invitations
export const invitations = pgTable("invitations", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  invitedBy: varchar("invited_by").notNull().references(() => users.id),
  invitedEmail: varchar("invited_email", { length: 255 }),
  invitedPhone: varchar("invited_phone", { length: 50 }),
  invitedName: varchar("invited_name", { length: 255 }).notNull(),
  invitedUserId: varchar("invited_user_id").references(() => users.id), // Set when user accepts
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'accepted', 'declined', 'expired'
  position: integer("position"), // Position in group rotation if accepted
  message: text("message"),
  expiresAt: timestamp("expires_at"),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertInvitationSchema = createInsertSchema(invitations, {
  // At least one contact method (email or phone) is required
  invitedEmail: z.string().email().optional().or(z.literal('')),
  invitedPhone: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  respondedAt: true,
}).refine(
  (data) => data.invitedEmail || data.invitedPhone,
  { message: "Either email or phone must be provided" }
);

export const updateInvitationSchema = createInsertSchema(invitations).partial().omit({
  id: true,
  createdAt: true,
  groupId: true,
  invitedBy: true,
});

export type InsertInvitation = z.infer<typeof insertInvitationSchema>;
export type UpdateInvitation = z.infer<typeof updateInvitationSchema>;
export type Invitation = typeof invitations.$inferSelect;

// Member metrics table - Track participation stats
export const memberMetrics = pgTable("member_metrics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  totalPayments: integer("total_payments").default(0),
  onTimePayments: integer("on_time_payments").default(0),
  latePayments: integer("late_payments").default(0),
  missedPayments: integer("missed_payments").default(0),
  totalContributed: decimal("total_contributed", { precision: 12, scale: 2 }).default('0'),
  currentStreak: integer("current_streak").default(0), // Consecutive on-time payments
  longestStreak: integer("longest_streak").default(0),
  lastPaymentDate: timestamp("last_payment_date"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  uniqueIndex("member_metrics_user_group_idx").on(table.userId, table.groupId),
]);

export const insertMemberMetricSchema = createInsertSchema(memberMetrics).omit({
  id: true,
  updatedAt: true,
});

export type InsertMemberMetric = z.infer<typeof insertMemberMetricSchema>;
export type MemberMetric = typeof memberMetrics.$inferSelect;

// Payment events table - Track payment history for analytics
export const paymentEvents = pgTable("payment_events", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id").notNull().references(() => payments.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  eventType: varchar("event_type", { length: 50 }).notNull(), // 'payment_made', 'payment_late', 'payment_missed'
  amount: decimal("amount", { precision: 10, scale: 2 }),
  daysLate: integer("days_late"), // Number of days late (if applicable)
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPaymentEventSchema = createInsertSchema(paymentEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertPaymentEvent = z.infer<typeof insertPaymentEventSchema>;
export type PaymentEvent = typeof paymentEvents.$inferSelect;

// Group agreements table - Track agreement acceptance
export const groupAgreements = pgTable("group_agreements", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  agreedToTerms: boolean("agreed_to_terms").notNull().default(false),
  ipAddress: varchar("ip_address", { length: 100 }),
  userAgent: text("user_agent"),
  agreedAt: timestamp("agreed_at").defaultNow(),
}, (table) => [
  uniqueIndex("group_agreements_user_group_idx").on(table.userId, table.groupId),
]);

export const insertGroupAgreementSchema = createInsertSchema(groupAgreements).omit({
  id: true,
  agreedAt: true,
});

export type InsertGroupAgreement = z.infer<typeof insertGroupAgreementSchema>;
export type GroupAgreement = typeof groupAgreements.$inferSelect;

// Messages table - In-app group messaging
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text("content").notNull(),
  messageType: varchar("message_type", { length: 50 }).notNull().default('message'), // 'message', 'announcement'
  isEdited: boolean("is_edited").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("messages_group_idx").on(table.groupId),
  index("messages_created_at_idx").on(table.createdAt),
]);

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateMessageSchema = insertMessageSchema.partial().omit({
  groupId: true,
  userId: true,
  messageType: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type UpdateMessage = z.infer<typeof updateMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Notifications table - User notifications and reminders
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  groupId: integer("group_id").references(() => groups.id, { onDelete: 'cascade' }),
  type: varchar("type", { length: 50 }).notNull(), // 'payment_reminder', 'payment_late', 'payout_upcoming', 'cycle_complete', 'group_message', 'announcement'
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  actionUrl: varchar("action_url", { length: 500 }),
  metadata: jsonb("metadata"), // Store additional data like payment_id, message_id, etc.
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("notifications_user_idx").on(table.userId),
  index("notifications_read_idx").on(table.isRead),
  index("notifications_created_at_idx").on(table.createdAt),
]);

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const updateNotificationSchema = insertNotificationSchema.partial();

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type UpdateNotification = z.infer<typeof updateNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Video meetings table - Track virtual group meetings
export const videoMeetings = pgTable("video_meetings", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  scheduledAt: timestamp("scheduled_at"),
  meetingUrl: varchar("meeting_url", { length: 500 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default('scheduled'), // 'scheduled', 'in_progress', 'completed', 'cancelled'
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("video_meetings_group_idx").on(table.groupId),
  index("video_meetings_scheduled_at_idx").on(table.scheduledAt),
]);

export const insertVideoMeetingSchema = createInsertSchema(videoMeetings)
  .omit({
    id: true,
    createdAt: true,
  })
  .extend({
    scheduledAt: z.coerce.date().optional().nullable().refine(
      (date) => !date || !isNaN(date.getTime()),
      { message: "Invalid date" }
    ),
  });

export type InsertVideoMeeting = z.infer<typeof insertVideoMeetingSchema>;
export type VideoMeeting = typeof videoMeetings.$inferSelect;

// Member verifications table - ID and document verification for high-value groups
export const memberVerifications = pgTable("member_verifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  verificationType: varchar("verification_type", { length: 50 }).notNull(), // 'government_id', 'proof_of_address', 'employment', 'other'
  documentUrl: varchar("document_url", { length: 500 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'approved', 'rejected'
  verifiedBy: varchar("verified_by").references(() => users.id),
  notes: text("notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  verifiedAt: timestamp("verified_at"),
}, (table) => [
  index("member_verifications_user_idx").on(table.userId),
  index("member_verifications_status_idx").on(table.status),
]);

export const insertMemberVerificationSchema = createInsertSchema(memberVerifications).omit({
  id: true,
  submittedAt: true,
  verifiedAt: true,
});

export type InsertMemberVerification = z.infer<typeof insertMemberVerificationSchema>;
export type MemberVerification = typeof memberVerifications.$inferSelect;

// Blacklist table - Track problematic members across platform
export const blacklist = pgTable("blacklist", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  reportedBy: varchar("reported_by").notNull().references(() => users.id),
  groupId: integer("group_id").references(() => groups.id, { onDelete: 'cascade' }),
  reason: text("reason").notNull(),
  severity: varchar("severity", { length: 50 }).notNull().default('medium'), // 'low', 'medium', 'high', 'critical'
  status: varchar("status", { length: 50 }).notNull().default('active'), // 'active', 'resolved', 'disputed'
  evidenceUrls: text("evidence_urls").array(),
  resolutionNotes: text("resolution_notes"),
  isPlatformBan: boolean("is_platform_ban").notNull().default(false), // True = banned from all groups
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
}, (table) => [
  index("blacklist_user_idx").on(table.userId),
  index("blacklist_status_idx").on(table.status),
]);

export const insertBlacklistSchema = createInsertSchema(blacklist).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

export type InsertBlacklist = z.infer<typeof insertBlacklistSchema>;
export type Blacklist = typeof blacklist.$inferSelect;

// References table - Member endorsements and vouching system
export const references = pgTable("references", {
  id: serial("id").primaryKey(),
  referenceFor: varchar("reference_for").notNull().references(() => users.id, { onDelete: 'cascade' }),
  referencedBy: varchar("referenced_by").notNull().references(() => users.id),
  groupId: integer("group_id").references(() => groups.id, { onDelete: 'cascade' }),
  rating: integer("rating").notNull(), // 1-5 stars
  relationship: varchar("relationship", { length: 100 }), // 'previous_group_member', 'family', 'friend', 'colleague'
  comment: text("comment"),
  trustworthiness: integer("trustworthiness"), // 1-5 scale
  communication: integer("communication"), // 1-5 scale
  reliability: integer("reliability"), // 1-5 scale
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("references_for_idx").on(table.referenceFor),
  index("references_by_idx").on(table.referencedBy),
  uniqueIndex("references_unique_idx").on(table.referenceFor, table.referencedBy, table.groupId),
]);

export const insertReferenceSchema = createInsertSchema(references, {
  rating: z.number().min(1).max(5),
  trustworthiness: z.number().min(1).max(5).optional(),
  communication: z.number().min(1).max(5).optional(),
  reliability: z.number().min(1).max(5).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertReference = z.infer<typeof insertReferenceSchema>;
export type Reference = typeof references.$inferSelect;

// Insurance fund table - Group-level insurance fund configuration
export const insuranceFunds = pgTable("insurance_funds", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().unique().references(() => groups.id, { onDelete: 'cascade' }),
  contributionPercentage: decimal("contribution_percentage", { precision: 5, scale: 2 }).notNull(), // % of hand amount
  totalFund: decimal("total_fund", { precision: 12, scale: 2 }).notNull().default('0'),
  minBalance: decimal("min_balance", { precision: 12, scale: 2 }),
  maxPayout: decimal("max_payout", { precision: 12, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertInsuranceFundSchema = createInsertSchema(insuranceFunds).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInsuranceFund = z.infer<typeof insertInsuranceFundSchema>;
export type InsuranceFund = typeof insuranceFunds.$inferSelect;

// Insurance contributions table - Track member contributions to insurance fund
export const insuranceContributions = pgTable("insurance_contributions", {
  id: serial("id").primaryKey(),
  fundId: integer("fund_id").notNull().references(() => insuranceFunds.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentId: integer("payment_id").references(() => payments.id, { onDelete: 'set null' }),
  contributedAt: timestamp("contributed_at").defaultNow(),
}, (table) => [
  index("insurance_contributions_fund_idx").on(table.fundId),
  index("insurance_contributions_user_idx").on(table.userId),
]);

export const insertInsuranceContributionSchema = createInsertSchema(insuranceContributions).omit({
  id: true,
  contributedAt: true,
});

export type InsertInsuranceContribution = z.infer<typeof insertInsuranceContributionSchema>;
export type InsuranceContribution = typeof insuranceContributions.$inferSelect;

// Insurance claims table - Track claims against insurance fund
export const insuranceClaims = pgTable("insurance_claims", {
  id: serial("id").primaryKey(),
  fundId: integer("fund_id").notNull().references(() => insuranceFunds.id, { onDelete: 'cascade' }),
  claimantId: varchar("claimant_id").notNull().references(() => users.id),
  defaulterId: varchar("defaulter_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'approved', 'rejected', 'paid'
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  paidAt: timestamp("paid_at"),
}, (table) => [
  index("insurance_claims_fund_idx").on(table.fundId),
  index("insurance_claims_claimant_idx").on(table.claimantId),
  index("insurance_claims_status_idx").on(table.status),
]);

export const insertInsuranceClaimSchema = createInsertSchema(insuranceClaims).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
  paidAt: true,
});

export type InsertInsuranceClaim = z.infer<typeof insertInsuranceClaimSchema>;
export type InsuranceClaim = typeof insuranceClaims.$inferSelect;

// Secure document storage metadata (actual files stored on filesystem)
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  documentType: varchar("document_type").notNull(), // 'government_id', 'proof_of_address', 'employment'
  fileName: varchar("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: varchar("mime_type").notNull(),
  storagePath: varchar("storage_path").notNull(), // Encrypted file path on filesystem
  // Key metadata for proper key rotation support
  encryptionKeyId: integer("encryption_key_id").notNull().references(() => encryptionKeys.id),
  encryptionKeyName: varchar("encryption_key_name").notNull(), // Store key name for retrieval
  encryptionAlgorithm: varchar("encryption_algorithm").notNull().default('AES-256-GCM'),
  encryptionIv: varchar("encryption_iv").notNull(), // Store IV separately for each file
  checksum: varchar("checksum").notNull(), // SHA-256 hash for integrity verification
  status: varchar("status").notNull().default("pending"), // pending, verified, rejected, expired
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: varchar("verified_by").references(() => users.id),
  rejectionReason: text("rejection_reason"),
  expiresAt: timestamp("expires_at"),
  metadata: jsonb("metadata").default({}),
}, (table) => [
  index("documents_user_idx").on(table.userId),
  index("documents_status_idx").on(table.status),
  index("documents_type_idx").on(table.documentType),
  uniqueIndex("documents_storage_path_idx").on(table.storagePath),
]);

export const insertDocumentSchema = createInsertSchema(documents)
  .omit({
    id: true,
    uploadedAt: true,
    verifiedAt: true,
    encryptionAlgorithm: true,
  });

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// Enhanced document access logs for full audit trail
export const documentAccessLogs = pgTable("document_access_logs", {
  id: serial("id").primaryKey(),
  documentId: varchar("document_id").notNull().references(() => documents.id, { onDelete: 'cascade' }),
  accessedBy: varchar("accessed_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  action: varchar("action").notNull(), // 'upload', 'view', 'download', 'verify', 'reject', 'delete'
  outcome: varchar("outcome").notNull(), // 'success', 'denied', 'failed'
  reason: text("reason"), // Why the action was taken or denied
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  accessedAt: timestamp("accessed_at").notNull().defaultNow(),
}, (table) => [
  index("document_access_user_idx").on(table.accessedBy),
  // Composite index for efficient compliance queries
  index("document_access_compliance_idx").on(table.documentId, table.accessedAt.desc()),
]);

export const insertDocumentAccessLogSchema = createInsertSchema(documentAccessLogs)
  .omit({
    id: true,
    accessedAt: true,
  });

export type InsertDocumentAccessLog = z.infer<typeof insertDocumentAccessLogSchema>;
export type DocumentAccessLog = typeof documentAccessLogs.$inferSelect;

// Consent management for GDPR/CCPA compliance
export const consentPurposes = pgTable("consent_purposes", {
  id: serial("id").primaryKey(),
  code: varchar("code").notNull().unique(), // 'marketing', 'analytics', 'functional', 'necessary'
  name: varchar("name").notNull(),
  description: text("description").notNull(),
  category: varchar("category").notNull(), // 'necessary', 'functional', 'analytics', 'marketing'
  isRequired: boolean("is_required").notNull().default(false), // Can't be opted out (e.g., essential cookies)
  legalBasis: varchar("legal_basis").notNull(), // 'consent', 'legitimate_interest', 'contract'
  dataRetentionDays: integer("data_retention_days"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("consent_purposes_code_idx").on(table.code),
  index("consent_purposes_category_idx").on(table.category),
]);

export const insertConsentPurposeSchema = createInsertSchema(consentPurposes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertConsentPurpose = z.infer<typeof insertConsentPurposeSchema>;
export type ConsentPurpose = typeof consentPurposes.$inferSelect;

// User consent records
export const userConsents = pgTable("user_consents", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  purposeId: integer("purpose_id").notNull().references(() => consentPurposes.id),
  consentGiven: boolean("consent_given").notNull(),
  consentMethod: varchar("consent_method").notNull(), // 'explicit', 'implicit', 'opt_out'
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  consentedAt: timestamp("consented_at").defaultNow(),
  withdrawnAt: timestamp("withdrawn_at"),
  expiresAt: timestamp("expires_at"), // Some consents may expire
}, (table) => [
  index("user_consents_user_idx").on(table.userId),
  index("user_consents_purpose_idx").on(table.purposeId),
  // Unique constraint to ensure one active consent per user per purpose
  uniqueIndex("user_consents_active_idx").on(table.userId, table.purposeId).where(sql`withdrawn_at IS NULL`),
]);

export const insertUserConsentSchema = createInsertSchema(userConsents).omit({
  id: true,
  consentedAt: true,
});

export type InsertUserConsent = z.infer<typeof insertUserConsentSchema>;
export type UserConsent = typeof userConsents.$inferSelect;

// Consent history for audit trail
export const consentHistory = pgTable("consent_history", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  purposeId: integer("purpose_id").notNull().references(() => consentPurposes.id),
  action: varchar("action").notNull(), // 'granted', 'withdrawn', 'expired', 'updated'
  previousValue: boolean("previous_value"),
  newValue: boolean("new_value"),
  reason: text("reason"),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").defaultNow(),
}, (table) => [
  index("consent_history_user_idx").on(table.userId),
  index("consent_history_timestamp_idx").on(table.timestamp.desc()),
]);

export const insertConsentHistorySchema = createInsertSchema(consentHistory).omit({
  id: true,
  timestamp: true,
});

export type InsertConsentHistory = z.infer<typeof insertConsentHistorySchema>;
export type ConsentHistory = typeof consentHistory.$inferSelect;

// AML (Anti-Money Laundering) reviews for high-value groups
export const amlReviews = pgTable("aml_reviews", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(), // handAmount * totalMembers
  status: varchar("status", { length: 20 }).notNull().default('pending'), // pending, approved, rejected, expired
  triggerReason: varchar("trigger_reason").notNull(), // 'high_value', 'cross_border', 'flagged_user'
  requiresIdVerification: boolean("requires_id_verification").default(true),
  requiresProofOfFunds: boolean("requires_proof_of_funds").default(false),
  reviewNotes: text("review_notes"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // Review expires if not completed
}, (table) => [
  index("aml_reviews_group_idx").on(table.groupId),
  index("aml_reviews_status_idx").on(table.status),
  index("aml_reviews_created_idx").on(table.createdAt),
]);

export const insertAmlReviewSchema = createInsertSchema(amlReviews).omit({
  id: true,
  createdAt: true,
});

export type InsertAmlReview = z.infer<typeof insertAmlReviewSchema>;
export type AmlReview = typeof amlReviews.$inferSelect;

// Subscription Plans - Define the three tiers (Free, Pro, Enterprise)
export const subscriptionPlans = pgTable("subscription_plans", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(), // 'free', 'pro', 'enterprise'
  displayName: varchar("display_name", { length: 100 }).notNull(), // 'Free', 'Pro', 'Enterprise'
  description: text("description"),
  priceMonthly: decimal("price_monthly", { precision: 10, scale: 2 }).notNull().default('0'),
  stripePriceId: varchar("stripe_price_id", { length: 100 }), // Stripe Price ID for paid plans
  maxGroups: integer("max_groups"), // null = unlimited
  maxMembersPerGroup: integer("max_members_per_group"), // null = unlimited
  features: jsonb("features").$type<string[]>().notNull().default([]), // Array of feature names
  transactionFeePercent: decimal("transaction_fee_percent", { precision: 5, scale: 2 }).default('0'), // 0-100 percentage
  prioritySupport: boolean("priority_support").notNull().default(false),
  bankerTools: boolean("banker_tools").notNull().default(false),
  insuranceOptions: boolean("insurance_options").notNull().default(false),
  whiteLabel: boolean("white_label").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0), // For display ordering
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;

// User Subscriptions - Track which plan each user has
export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  planId: integer("plan_id").notNull().references(() => subscriptionPlans.id),
  stripeCustomerId: varchar("stripe_customer_id", { length: 100 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 100 }),
  status: varchar("status", { length: 50 }).notNull().default('active'), // 'active', 'cancelled', 'past_due', 'expired'
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  cancelledAt: timestamp("cancelled_at"),
  trialStart: timestamp("trial_start"),
  trialEnd: timestamp("trial_end"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  uniqueIndex("user_subscriptions_user_idx").on(table.userId), // One subscription per user
  index("user_subscriptions_stripe_customer_idx").on(table.stripeCustomerId),
  index("user_subscriptions_stripe_subscription_idx").on(table.stripeSubscriptionId),
  index("user_subscriptions_status_idx").on(table.status),
]);

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type UserSubscription = typeof userSubscriptions.$inferSelect;

// Transaction Fees - Record all fees charged on payments
export const transactionFees = pgTable("transaction_fees", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id").references(() => payments.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id),
  groupId: integer("group_id").notNull().references(() => groups.id),
  planId: integer("plan_id").references(() => subscriptionPlans.id),
  paymentAmount: decimal("payment_amount", { precision: 10, scale: 2 }).notNull(),
  feePercent: decimal("fee_percent", { precision: 5, scale: 2 }).notNull(), // Percentage charged
  feeAmount: decimal("fee_amount", { precision: 10, scale: 2 }).notNull(), // Actual fee collected
  currency: varchar("currency", { length: 3 }).notNull().default('USD'),
  stripeTransactionId: varchar("stripe_transaction_id", { length: 100 }),
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'collected', 'refunded', 'failed'
  metadata: jsonb("metadata"), // Additional context
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("transaction_fees_user_idx").on(table.userId),
  index("transaction_fees_group_idx").on(table.groupId),
  index("transaction_fees_payment_idx").on(table.paymentId),
  index("transaction_fees_status_idx").on(table.status),
  index("transaction_fees_created_idx").on(table.createdAt),
]);

export const insertTransactionFeeSchema = createInsertSchema(transactionFees).omit({
  id: true,
  createdAt: true,
});

export type InsertTransactionFee = z.infer<typeof insertTransactionFeeSchema>;
export type TransactionFee = typeof transactionFees.$inferSelect;

// App Ratings - User ratings and reviews for the application
export const appRatings = pgTable("app_ratings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: integer("rating").notNull(), // 1-5 stars
  review: text("review"), // Optional text review
  category: varchar("category", { length: 50 }), // 'overall', 'features', 'support', 'usability'
  platform: varchar("platform", { length: 50 }).notNull().default('web'), // 'web', 'ios', 'android'
  version: varchar("version", { length: 20 }), // App version at time of rating
  isPublic: boolean("is_public").notNull().default(true),
  helpfulCount: integer("helpful_count").notNull().default(0), // How many users found this helpful
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("app_ratings_user_idx").on(table.userId),
  index("app_ratings_rating_idx").on(table.rating),
  index("app_ratings_created_idx").on(table.createdAt),
  uniqueIndex("app_ratings_user_unique_idx").on(table.userId), // One rating per user (can be updated)
]);

export const insertAppRatingSchema = createInsertSchema(appRatings, {
  rating: z.number().min(1).max(5),
}).omit({
  id: true,
  helpfulCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAppRating = z.infer<typeof insertAppRatingSchema>;
export type AppRating = typeof appRatings.$inferSelect;

// User Satisfaction Surveys - NPS and satisfaction tracking
export const satisfactionSurveys = pgTable("satisfaction_surveys", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  surveyType: varchar("survey_type", { length: 50 }).notNull(), // 'nps', 'satisfaction', 'feature_request'
  npsScore: integer("nps_score"), // 0-10 for NPS (Net Promoter Score)
  satisfactionScore: integer("satisfaction_score"), // 1-5 for satisfaction
  wouldRecommend: boolean("would_recommend"), // Yes/No recommendation
  feedback: text("feedback"), // Optional detailed feedback
  featureRequests: text("feature_requests").array(), // List of requested features
  mostValuableFeature: varchar("most_valuable_feature", { length: 100 }),
  leastValuableFeature: varchar("least_valuable_feature", { length: 100 }),
  painPoints: text("pain_points").array(), // List of pain points
  respondedAt: timestamp("responded_at").defaultNow(),
  surveyVersion: varchar("survey_version", { length: 20 }).notNull().default('1.0'),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("satisfaction_surveys_user_idx").on(table.userId),
  index("satisfaction_surveys_type_idx").on(table.surveyType),
  index("satisfaction_surveys_nps_idx").on(table.npsScore),
  index("satisfaction_surveys_responded_idx").on(table.respondedAt),
]);

export const insertSatisfactionSurveySchema = createInsertSchema(satisfactionSurveys, {
  npsScore: z.number().min(0).max(10).optional(),
  satisfactionScore: z.number().min(1).max(5).optional(),
}).omit({
  id: true,
  respondedAt: true,
  createdAt: true,
});

export type InsertSatisfactionSurvey = z.infer<typeof insertSatisfactionSurveySchema>;
export type SatisfactionSurvey = typeof satisfactionSurveys.$inferSelect;

// Beta Invite Codes - For controlled beta access to the platform
export const betaInviteCodes = pgTable("beta_invite_codes", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  maxUses: integer("max_uses").notNull().default(1), // How many times this code can be used
  usedCount: integer("used_count").notNull().default(0), // How many times it's been used
  groupLimit: integer("group_limit").notNull().default(3), // Group creation limit for users who redeem this code
  expiresAt: timestamp("expires_at"), // Optional expiration date
  isActive: boolean("is_active").notNull().default(true), // Can be deactivated without deleting
  notes: text("notes"), // Admin notes about this code batch
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("beta_codes_code_idx").on(table.code),
  index("beta_codes_created_by_idx").on(table.createdBy),
  index("beta_codes_active_idx").on(table.isActive),
]);

export const insertBetaInviteCodeSchema = createInsertSchema(betaInviteCodes).omit({
  id: true,
  usedCount: true,
  createdAt: true,
});

export type InsertBetaInviteCode = z.infer<typeof insertBetaInviteCodeSchema>;
export type BetaInviteCode = typeof betaInviteCodes.$inferSelect;

// Beta Code Redemptions - Track which users used which codes
export const betaCodeRedemptions = pgTable("beta_code_redemptions", {
  id: serial("id").primaryKey(),
  codeId: integer("code_id").notNull().references(() => betaInviteCodes.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  code: varchar("code", { length: 50 }).notNull(), // Denormalized for easy lookup
  redeemedAt: timestamp("redeemed_at").defaultNow(),
}, (table) => [
  index("beta_redemptions_code_idx").on(table.codeId),
  index("beta_redemptions_user_idx").on(table.userId),
  uniqueIndex("beta_redemptions_user_unique_idx").on(table.userId), // One code per user
]);

export const insertBetaCodeRedemptionSchema = createInsertSchema(betaCodeRedemptions).omit({
  id: true,
  redeemedAt: true,
});

export type InsertBetaCodeRedemption = z.infer<typeof insertBetaCodeRedemptionSchema>;
export type BetaCodeRedemption = typeof betaCodeRedemptions.$inferSelect;

// Referral Program - Track user referrals for growth
export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerId: varchar("referrer_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  referredUserId: varchar("referred_user_id").references(() => users.id, { onDelete: 'cascade' }),
  referredEmail: varchar("referred_email", { length: 255 }), // Email before signup
  referralCode: varchar("referral_code", { length: 20 }).notNull(), // Code used
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'signup_complete', 'first_group_joined', 'qualified'
  conversionValue: decimal("conversion_value", { precision: 10, scale: 2 }).default('0'), // Estimated value of this referral
  rewardGranted: boolean("reward_granted").notNull().default(false),
  rewardType: varchar("reward_type", { length: 50 }), // 'credit', 'discount', 'feature_unlock'
  rewardAmount: decimal("reward_amount", { precision: 10, scale: 2 }),
  metadata: jsonb("metadata"), // Additional tracking data
  createdAt: timestamp("created_at").defaultNow(),
  convertedAt: timestamp("converted_at"), // When referral signed up
  qualifiedAt: timestamp("qualified_at"), // When referral met qualification criteria
}, (table) => [
  index("referrals_referrer_idx").on(table.referrerId),
  index("referrals_referred_user_idx").on(table.referredUserId),
  index("referrals_code_idx").on(table.referralCode),
  index("referrals_status_idx").on(table.status),
  index("referrals_created_idx").on(table.createdAt),
]);

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
  convertedAt: true,
  qualifiedAt: true,
});

export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;
