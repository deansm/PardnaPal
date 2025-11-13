import { db } from './db';
import { 
  consentPurposes, 
  userConsents, 
  consentHistory,
  type ConsentPurpose,
  type UserConsent,
  type InsertUserConsent,
  type ConsentHistory as ConsentHistoryType
} from '@shared/schema';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { auditService } from './auditService';

export class ConsentService {
  /**
   * Initialize default consent purposes for the application
   */
  async initializeDefaultPurposes(): Promise<void> {
    const defaultPurposes = [
      {
        code: 'essential',
        name: 'Essential Services',
        description: 'Required for basic functionality of the platform including authentication, security, and core features.',
        category: 'necessary',
        isRequired: true,
        legalBasis: 'contract',
        dataRetentionDays: null,
      },
      {
        code: 'functional',
        name: 'Enhanced Functionality',
        description: 'Enable additional features like remembering preferences, saved searches, and personalization.',
        category: 'functional',
        isRequired: false,
        legalBasis: 'consent',
        dataRetentionDays: 365,
      },
      {
        code: 'analytics',
        name: 'Analytics & Performance',
        description: 'Help us understand how you use our platform to improve services and fix issues.',
        category: 'analytics',
        isRequired: false,
        legalBasis: 'legitimate_interest',
        dataRetentionDays: 730,
      },
      {
        code: 'marketing',
        name: 'Marketing Communications',
        description: 'Receive updates about new features, community news, and promotional offers.',
        category: 'marketing',
        isRequired: false,
        legalBasis: 'consent',
        dataRetentionDays: 1095,
      },
      {
        code: 'third_party',
        name: 'Third-Party Integrations',
        description: 'Share data with integrated services like payment processors and communication tools.',
        category: 'functional',
        isRequired: false,
        legalBasis: 'consent',
        dataRetentionDays: 365,
      },
    ];

    for (const purpose of defaultPurposes) {
      // Check if purpose already exists
      const existing = await db
        .select()
        .from(consentPurposes)
        .where(eq(consentPurposes.code, purpose.code));

      if (existing.length === 0) {
        await db.insert(consentPurposes).values(purpose);
      }
    }
  }

  /**
   * Get all available consent purposes
   */
  async getAllPurposes(): Promise<ConsentPurpose[]> {
    return await db
      .select()
      .from(consentPurposes)
      .orderBy(consentPurposes.category, consentPurposes.id);
  }

  /**
   * Get user's current consent status
   */
  async getUserConsents(userId: string): Promise<{
    purposes: ConsentPurpose[];
    consents: Map<number, UserConsent>;
  }> {
    const purposes = await this.getAllPurposes();
    
    const userConsentRecords = await db
      .select()
      .from(userConsents)
      .where(and(
        eq(userConsents.userId, userId),
        isNull(userConsents.withdrawnAt)
      ));

    const consentsMap = new Map<number, UserConsent>();
    for (const consent of userConsentRecords) {
      consentsMap.set(consent.purposeId, consent);
    }

    return { purposes, consents: consentsMap };
  }

  /**
   * Update user consent for a specific purpose
   */
  async updateUserConsent(
    userId: string,
    purposeId: number,
    consentGiven: boolean,
    method: 'explicit' | 'implicit' | 'opt_out' = 'explicit',
    ipAddress?: string,
    userAgent?: string
  ): Promise<UserConsent> {
    // Check if purpose exists
    const [purpose] = await db
      .select()
      .from(consentPurposes)
      .where(eq(consentPurposes.id, purposeId));

    if (!purpose) {
      throw new Error('Invalid consent purpose');
    }

    // Don't allow opting out of required consents
    if (purpose.isRequired && !consentGiven) {
      throw new Error('Cannot opt out of required consent');
    }

    // Check for existing active consent
    const [existingConsent] = await db
      .select()
      .from(userConsents)
      .where(and(
        eq(userConsents.userId, userId),
        eq(userConsents.purposeId, purposeId),
        isNull(userConsents.withdrawnAt)
      ));

    let newConsent: UserConsent;

    if (existingConsent) {
      // Update existing consent
      if (existingConsent.consentGiven !== consentGiven) {
        // Withdraw current consent
        await db
          .update(userConsents)
          .set({ withdrawnAt: new Date() })
          .where(eq(userConsents.id, existingConsent.id));

        // Create new consent record
        [newConsent] = await db
          .insert(userConsents)
          .values({
            userId,
            purposeId,
            consentGiven,
            consentMethod: method,
            ipAddress,
            userAgent,
            expiresAt: purpose.dataRetentionDays 
              ? new Date(Date.now() + purpose.dataRetentionDays * 24 * 60 * 60 * 1000)
              : null,
          })
          .returning();

        // Log to history
        await this.logConsentChange(
          userId,
          purposeId,
          consentGiven ? 'granted' : 'withdrawn',
          existingConsent.consentGiven,
          consentGiven,
          ipAddress,
          userAgent
        );
      } else {
        newConsent = existingConsent;
      }
    } else {
      // Create new consent
      [newConsent] = await db
        .insert(userConsents)
        .values({
          userId,
          purposeId,
          consentGiven,
          consentMethod: method,
          ipAddress,
          userAgent,
          expiresAt: purpose.dataRetentionDays 
            ? new Date(Date.now() + purpose.dataRetentionDays * 24 * 60 * 60 * 1000)
            : null,
        })
        .returning();

      // Log to history
      await this.logConsentChange(
        userId,
        purposeId,
        'granted',
        null,
        consentGiven,
        ipAddress,
        userAgent
      );
    }

    // Audit log
    await auditService.createAuditLog({
      userId,
      action: consentGiven ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN',
      entityType: 'consent',
      entityId: purpose.code,
      details: JSON.stringify({
        purposeId,
        purposeCode: purpose.code,
        consentGiven,
        method,
      }),
      ipAddress,
    });

    return newConsent;
  }

  /**
   * Bulk update user consents
   */
  async bulkUpdateUserConsents(
    userId: string,
    consents: { purposeId: number; consentGiven: boolean }[],
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    for (const consent of consents) {
      await this.updateUserConsent(
        userId,
        consent.purposeId,
        consent.consentGiven,
        'explicit',
        ipAddress,
        userAgent
      );
    }
  }

  /**
   * Withdraw all user consents (for account deletion)
   */
  async withdrawAllConsents(userId: string, reason?: string): Promise<void> {
    const activeConsents = await db
      .select()
      .from(userConsents)
      .where(and(
        eq(userConsents.userId, userId),
        isNull(userConsents.withdrawnAt)
      ));

    for (const consent of activeConsents) {
      await db
        .update(userConsents)
        .set({ withdrawnAt: new Date() })
        .where(eq(userConsents.id, consent.id));

      await this.logConsentChange(
        userId,
        consent.purposeId,
        'withdrawn',
        consent.consentGiven,
        false,
        null,
        null,
        reason
      );
    }

    await auditService.createAuditLog({
      userId,
      action: 'ALL_CONSENTS_WITHDRAWN',
      entityType: 'consent',
      entityId: userId,
      details: JSON.stringify({ reason }),
    });
  }

  /**
   * Get consent history for a user
   */
  async getUserConsentHistory(userId: string, limit = 50): Promise<ConsentHistoryType[]> {
    return await db
      .select()
      .from(consentHistory)
      .where(eq(consentHistory.userId, userId))
      .orderBy(desc(consentHistory.timestamp))
      .limit(limit);
  }

  /**
   * Check if user has given consent for a specific purpose
   */
  async hasConsent(userId: string, purposeCode: string): Promise<boolean> {
    const [purpose] = await db
      .select()
      .from(consentPurposes)
      .where(eq(consentPurposes.code, purposeCode));

    if (!purpose) {
      return false;
    }

    // Required purposes are always considered consented
    if (purpose.isRequired) {
      return true;
    }

    const [consent] = await db
      .select()
      .from(userConsents)
      .where(and(
        eq(userConsents.userId, userId),
        eq(userConsents.purposeId, purpose.id),
        eq(userConsents.consentGiven, true),
        isNull(userConsents.withdrawnAt)
      ));

    return !!consent;
  }

  /**
   * Set default consents for new users
   */
  async setDefaultConsentsForNewUser(
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    const purposes = await this.getAllPurposes();

    for (const purpose of purposes) {
      // Only set consent for required purposes and legitimate interest
      if (purpose.isRequired || purpose.legalBasis === 'legitimate_interest') {
        await this.updateUserConsent(
          userId,
          purpose.id,
          true,
          'implicit',
          ipAddress,
          userAgent
        );
      }
    }
  }

  /**
   * Handle expired consents
   */
  async handleExpiredConsents(): Promise<void> {
    const expiredConsents = await db
      .select()
      .from(userConsents)
      .where(and(
        isNull(userConsents.withdrawnAt),
        sql`expires_at < NOW()`
      ));

    for (const consent of expiredConsents) {
      await db
        .update(userConsents)
        .set({ withdrawnAt: new Date() })
        .where(eq(userConsents.id, consent.id));

      await this.logConsentChange(
        consent.userId,
        consent.purposeId,
        'expired',
        consent.consentGiven,
        false
      );
    }
  }

  // Private helper methods

  private async logConsentChange(
    userId: string,
    purposeId: number,
    action: string,
    previousValue: boolean | null,
    newValue: boolean,
    ipAddress?: string | null,
    userAgent?: string | null,
    reason?: string
  ): Promise<void> {
    await db.insert(consentHistory).values({
      userId,
      purposeId,
      action,
      previousValue,
      newValue,
      reason,
      ipAddress,
      userAgent,
    });
  }
}

// Import sql template function
import { sql } from 'drizzle-orm';

export const consentService = new ConsentService();