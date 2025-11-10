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
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Pardner groups table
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
  paymentMethod: varchar("payment_method", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const updatePaymentSchema = insertPaymentSchema.partial().omit({
  groupId: true,
  memberId: true,
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type UpdatePayment = z.infer<typeof updatePaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Payout schedule table
export const payouts = pgTable("payouts", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: 'cascade' }),
  memberId: integer("member_id").notNull().references(() => groupMembers.id, { onDelete: 'cascade' }),
  scheduledDate: timestamp("scheduled_date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default('scheduled'), // 'scheduled', 'paid', 'missed'
  paidDate: timestamp("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPayoutSchema = createInsertSchema(payouts).omit({
  id: true,
  createdAt: true,
});

export type InsertPayout = z.infer<typeof insertPayoutSchema>;
export type Payout = typeof payouts.$inferSelect;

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
