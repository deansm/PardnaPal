import { db } from "./db";
import { memberMetrics, groupMembers, groups, userProfiles, payments, blacklist, references, type MemberMetric, type Blacklist } from "@shared/schema";
import { eq, and, sql, desc } from "drizzle-orm";

/**
 * Calculate trust score for a user based on:
 * - Payment punctuality (40%)
 * - Participation history (30%)
 * - Group completion rate (20%)
 * - Blacklist status (10% penalty)
 */
export async function calculateTrustScore(userId: string): Promise<number> {
  // Fetch user's member metrics across all groups
  const metrics = await db
    .select()
    .from(memberMetrics)
    .where(eq(memberMetrics.userId, userId));

  if (metrics.length === 0) {
    return 0; // New user with no history
  }

  // Calculate payment punctuality score (0-40 points)
  const totalPayments = metrics.reduce((sum: number, m: MemberMetric) => sum + (m.totalPayments || 0), 0);
  const onTimePayments = metrics.reduce((sum: number, m: MemberMetric) => sum + (m.onTimePayments || 0), 0);
  const punctualityRate = totalPayments > 0 ? onTimePayments / totalPayments : 0;
  const punctualityScore = punctualityRate * 40;

  // Calculate participation history score (0-30 points)
  const groupsJoined = await db
    .select({ count: sql<number>`count(*)` })
    .from(groupMembers)
    .where(eq(groupMembers.userId, userId));
  
  const participationCount = Number(groupsJoined[0]?.count || 0);
  // More groups = better participation (capped at 30 points for 5+ groups)
  const participationScore = Math.min((participationCount / 5) * 30, 30);

  // Calculate group completion rate (0-20 points)
  const completedGroups = await db
    .select({ count: sql<number>`count(*)` })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.groupId, groups.id))
    .where(
      and(
        eq(groupMembers.userId, userId),
        eq(groups.status, 'completed')
      )
    );
  
  const completedCount = Number(completedGroups[0]?.count || 0);
  const completionRate = participationCount > 0 ? completedCount / participationCount : 0;
  const completionScore = completionRate * 20;

  // Check for blacklist penalties (0-10 point deduction)
  const blacklistEntries = await db
    .select()
    .from(blacklist)
    .where(
      and(
        eq(blacklist.userId, userId),
        eq(blacklist.status, 'active')
      )
    );

  let blacklistPenalty = 0;
  blacklistEntries.forEach((entry: Blacklist) => {
    if (entry.isPlatformBan) {
      blacklistPenalty += 50; // Severe penalty for platform ban
    } else if (entry.severity === 'critical') {
      blacklistPenalty += 20;
    } else if (entry.severity === 'high') {
      blacklistPenalty += 15;
    } else if (entry.severity === 'medium') {
      blacklistPenalty += 10;
    } else if (entry.severity === 'low') {
      blacklistPenalty += 5;
    }
  });

  // Calculate final trust score (0-100)
  const baseScore = punctualityScore + participationScore + completionScore;
  const finalScore = Math.max(0, Math.min(100, baseScore - blacklistPenalty));

  // Update user profile with new trust score
  await db
    .update(userProfiles)
    .set({
      trustScore: finalScore.toFixed(2),
      onTimePaymentRate: (punctualityRate * 100).toFixed(2),
      totalGroupsJoined: participationCount,
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, userId));

  return finalScore;
}

/**
 * Update member metrics when a payment is made
 */
export async function updateMemberMetrics(
  userId: string,
  groupId: number,
  paymentAmount: number,
  wasOnTime: boolean
) {
  const existing = await db
    .select()
    .from(memberMetrics)
    .where(
      and(
        eq(memberMetrics.userId, userId),
        eq(memberMetrics.groupId, groupId)
      )
    )
    .limit(1);

  const currentMetrics = existing[0];
  
  if (currentMetrics) {
    // Update existing metrics
    const newStreak = wasOnTime ? (currentMetrics.currentStreak || 0) + 1 : 0;
    const longestStreak = Math.max(newStreak, currentMetrics.longestStreak || 0);
    
    await db
      .update(memberMetrics)
      .set({
        totalPayments: (currentMetrics.totalPayments || 0) + 1,
        onTimePayments: (currentMetrics.onTimePayments || 0) + (wasOnTime ? 1 : 0),
        latePayments: (currentMetrics.latePayments || 0) + (wasOnTime ? 0 : 1),
        totalContributed: sql`${memberMetrics.totalContributed} + ${paymentAmount}`,
        currentStreak: newStreak,
        longestStreak: longestStreak,
        lastPaymentDate: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(memberMetrics.id, currentMetrics.id));
  } else {
    // Create new metrics
    await db.insert(memberMetrics).values({
      userId,
      groupId,
      totalPayments: 1,
      onTimePayments: wasOnTime ? 1 : 0,
      latePayments: wasOnTime ? 0 : 1,
      totalContributed: paymentAmount.toString(),
      currentStreak: wasOnTime ? 1 : 0,
      longestStreak: wasOnTime ? 1 : 0,
      lastPaymentDate: new Date(),
    });
  }

  // Recalculate trust score after updating metrics
  await calculateTrustScore(userId);
}

/**
 * Get detailed trust score breakdown for a user
 */
export async function getTrustScoreBreakdown(userId: string) {
  const metrics = await db
    .select()
    .from(memberMetrics)
    .where(eq(memberMetrics.userId, userId));

  const totalPayments = metrics.reduce((sum: number, m: MemberMetric) => sum + (m.totalPayments || 0), 0);
  const onTimePayments = metrics.reduce((sum: number, m: MemberMetric) => sum + (m.onTimePayments || 0), 0);
  const latePayments = metrics.reduce((sum: number, m: MemberMetric) => sum + (m.latePayments || 0), 0);
  const punctualityRate = totalPayments > 0 ? onTimePayments / totalPayments : 0;
  const punctualityScore = punctualityRate * 40;

  const groupsJoined = await db
    .select({ count: sql<number>`count(*)` })
    .from(groupMembers)
    .where(eq(groupMembers.userId, userId));

  const participationCount = Number(groupsJoined[0]?.count || 0);
  const participationScore = Math.min((participationCount / 5) * 25, 25);

  const completedGroups = await db
    .select({ count: sql<number>`count(*)` })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.groupId, groups.id))
    .where(
      and(
        eq(groupMembers.userId, userId),
        eq(groups.status, 'completed')
      )
    );

  const completedCount = Number(completedGroups[0]?.count || 0);
  const completionRate = participationCount > 0 ? completedCount / participationCount : 0;
  const completionScore = completionRate * 20;

  // Get references data
  const referencesData = await db
    .select()
    .from(references)
    .where(eq(references.toUserId, userId));
  
  const totalReferences = referencesData.length;
  const positiveReferences = referencesData.filter((r) => r.overallRating >= 4).length;
  const referenceBonus = Math.min((totalReferences / 10) * 10, 10);

  // Get blacklist data
  const blacklistEntries = await db
    .select()
    .from(blacklist)
    .where(
      and(
        eq(blacklist.userId, userId),
        eq(blacklist.status, 'active')
      )
    );

  let blacklistPenalty = 0;
  blacklistEntries.forEach((entry: Blacklist) => {
    if (entry.isPlatformBan) {
      blacklistPenalty += 50;
    } else if (entry.severity === 'critical') {
      blacklistPenalty += 20;
    } else if (entry.severity === 'high') {
      blacklistPenalty += 15;
    } else if (entry.severity === 'medium') {
      blacklistPenalty += 10;
    } else if (entry.severity === 'low') {
      blacklistPenalty += 5;
    }
  });

  const currentScore = await calculateTrustScore(userId);

  return {
    score: Math.round(currentScore),
    punctualityScore: Math.round(punctualityScore),
    participationScore: Math.round(participationScore),
    completionScore: Math.round(completionScore),
    referenceBonus: Math.round(referenceBonus),
    blacklistPenalty: -Math.round(blacklistPenalty),
    metrics: {
      totalPayments,
      onTimePayments,
      latePayments,
      groupsCompleted: completedCount,
      groupsJoined: participationCount,
      totalReferences,
      positiveReferences,
    },
  };
}
