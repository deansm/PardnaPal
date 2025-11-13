import { db } from "./db";
import { users, amlReviews, auditLogs } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { auditService } from "./auditService";

// Current versions of legal documents
const CURRENT_TERMS_VERSION = "1.0.0";
const CURRENT_PRIVACY_VERSION = "1.0.0";

// AML thresholds
const AML_HIGH_VALUE_THRESHOLD = 10000; // USD

export class ComplianceService {
  /**
   * Check if a user has completed all compliance requirements
   */
  async checkComplianceStatus(userId: string): Promise<{
    isCompliant: boolean;
    missingRequirements: string[];
  }> {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user.length) {
      return {
        isCompliant: false,
        missingRequirements: ['user_not_found']
      };
    }

    const u = user[0];
    const missingRequirements: string[] = [];

    // Check age verification
    if (!u.ageVerified || !u.dateOfBirth) {
      missingRequirements.push('age_verification');
    }

    // Check terms acceptance
    if (!u.termsAcceptedAt || u.termsVersion !== CURRENT_TERMS_VERSION) {
      missingRequirements.push('terms_acceptance');
    }

    // Check privacy policy acceptance
    if (!u.privacyAcceptedAt || u.privacyVersion !== CURRENT_PRIVACY_VERSION) {
      missingRequirements.push('privacy_acceptance');
    }

    return {
      isCompliant: missingRequirements.length === 0,
      missingRequirements
    };
  }

  /**
   * Verify user's age and update their profile
   */
  async verifyAge(userId: string, dateOfBirth: Date): Promise<{
    success: boolean;
    error?: string;
  }> {
    // Calculate age
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    // Check if user is 18 or older
    if (age < 18) {
      await auditService.createAuditLog({
        userId,
        action: 'compliance.age_verification.failed',
        entityType: 'user',
        entityId: userId,
        metadata: { age, reason: 'under_18' },
        ipAddress: null,
        userAgent: null,
        requestId: null
      });

      return {
        success: false,
        error: 'You must be 18 years or older to use Pardna'
      };
    }

    // Update user profile with age verification
    await db
      .update(users)
      .set({
        dateOfBirth: birthDate,
        ageVerified: true,
        ageVerifiedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    await auditService.createAuditLog({
      userId,
      action: 'compliance.age_verification.success',
      entityType: 'user',
      entityId: userId,
      metadata: { age },
      ipAddress: null,
      userAgent: null,
      requestId: null
    });

    // Check if all compliance requirements are now met
    await this.updateComplianceStatus(userId);

    return { success: true };
  }

  /**
   * Record user's acceptance of terms of service
   */
  async acceptTermsOfService(
    userId: string,
    ipAddress: string | null = null,
    userAgent: string | null = null
  ): Promise<void> {
    await db
      .update(users)
      .set({
        termsAcceptedAt: new Date(),
        termsVersion: CURRENT_TERMS_VERSION,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    await auditService.createAuditLog({
      userId,
      action: 'compliance.terms_accepted',
      entityType: 'user',
      entityId: userId,
      metadata: { version: CURRENT_TERMS_VERSION },
      ipAddress,
      userAgent,
      requestId: null
    });

    // Check if all compliance requirements are now met
    await this.updateComplianceStatus(userId);
  }

  /**
   * Record user's acceptance of privacy policy
   */
  async acceptPrivacyPolicy(
    userId: string,
    ipAddress: string | null = null,
    userAgent: string | null = null
  ): Promise<void> {
    await db
      .update(users)
      .set({
        privacyAcceptedAt: new Date(),
        privacyVersion: CURRENT_PRIVACY_VERSION,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    await auditService.createAuditLog({
      userId,
      action: 'compliance.privacy_accepted',
      entityType: 'user',
      entityId: userId,
      metadata: { version: CURRENT_PRIVACY_VERSION },
      ipAddress,
      userAgent,
      requestId: null
    });

    // Check if all compliance requirements are now met
    await this.updateComplianceStatus(userId);
  }

  /**
   * Update user's overall compliance status
   */
  private async updateComplianceStatus(userId: string): Promise<void> {
    const { isCompliant } = await this.checkComplianceStatus(userId);
    
    if (isCompliant) {
      await db
        .update(users)
        .set({
          complianceComplete: true,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));

      await auditService.createAuditLog({
        userId,
        action: 'compliance.complete',
        entityType: 'user',
        entityId: userId,
        metadata: { 
          termsVersion: CURRENT_TERMS_VERSION,
          privacyVersion: CURRENT_PRIVACY_VERSION 
        },
        ipAddress: null,
        userAgent: null,
        requestId: null
      });
    }
  }

  /**
   * Check if a group requires AML review based on total value
   */
  async checkAmlRequirement(
    groupId: number,
    handAmount: number,
    totalMembers: number
  ): Promise<{
    required: boolean;
    triggerReason?: string;
    totalAmount?: number;
  }> {
    const totalAmount = handAmount * totalMembers;

    // Check if group exceeds high-value threshold
    if (totalAmount >= AML_HIGH_VALUE_THRESHOLD) {
      return {
        required: true,
        triggerReason: 'high_value',
        totalAmount
      };
    }

    // Additional AML triggers could be added here:
    // - Cross-border transactions
    // - Flagged users
    // - Unusual patterns

    return { required: false };
  }

  /**
   * Create an AML review for a group
   */
  async createAmlReview(
    groupId: number,
    handAmount: number,
    totalMembers: number,
    triggerReason: string
  ): Promise<number> {
    const totalAmount = handAmount * totalMembers;

    const [review] = await db
      .insert(amlReviews)
      .values({
        groupId,
        totalAmount: totalAmount.toString(),
        triggerReason,
        requiresIdVerification: true,
        requiresProofOfFunds: totalAmount >= 50000, // Require proof of funds for very large amounts
        status: 'pending',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days expiry
      })
      .returning();

    await auditService.createAuditLog({
      userId: null,
      action: 'compliance.aml_review.created',
      entityType: 'group',
      entityId: groupId.toString(),
      metadata: { 
        reviewId: review.id,
        totalAmount,
        triggerReason
      },
      ipAddress: null,
      userAgent: null,
      requestId: null
    });

    return review.id;
  }

  /**
   * Get AML review status for a group
   */
  async getGroupAmlStatus(groupId: number): Promise<{
    hasReview: boolean;
    status?: string;
    requiresAction?: boolean;
  }> {
    const reviews = await db
      .select()
      .from(amlReviews)
      .where(eq(amlReviews.groupId, groupId))
      .orderBy(amlReviews.createdAt)
      .limit(1);

    if (!reviews.length) {
      return { hasReview: false };
    }

    const review = reviews[0];
    return {
      hasReview: true,
      status: review.status,
      requiresAction: review.status === 'pending'
    };
  }

  /**
   * Approve or reject an AML review
   */
  async updateAmlReview(
    reviewId: number,
    status: 'approved' | 'rejected',
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<void> {
    await db
      .update(amlReviews)
      .set({
        status,
        reviewedBy,
        reviewedAt: new Date(),
        reviewNotes
      })
      .where(eq(amlReviews.id, reviewId));

    const [review] = await db
      .select()
      .from(amlReviews)
      .where(eq(amlReviews.id, reviewId))
      .limit(1);

    if (review) {
      await auditService.createAuditLog({
        userId: reviewedBy,
        action: `compliance.aml_review.${status}`,
        entityType: 'group',
        entityId: review.groupId.toString(),
        metadata: { 
          reviewId,
          reviewNotes
        },
        ipAddress: null,
        userAgent: null,
        requestId: null
      });
    }
  }
}

export const complianceService = new ComplianceService();