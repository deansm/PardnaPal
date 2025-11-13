import { db } from './db';
import { 
  users, 
  groups, 
  groupMembers, 
  payments, 
  notifications,
  messages,
  memberVerifications,
  blacklist,
  references,
  memberMetrics,
  auditLogs,
  type User
} from '@shared/schema';
import { eq, and, or } from 'drizzle-orm';
import { auditService } from './auditService';
import archiver from 'archiver';
import { Readable } from 'stream';

export class DataPrivacyService {
  /**
   * Export all user data for GDPR compliance (Right to Data Portability)
   */
  async exportUserData(userId: string): Promise<Buffer> {
    try {
      // Log the export request
      await auditService.logUserAction(
        userId,
        'user.data.exported' as any,
        userId,
        { action: 'User data export requested' }
      );

      // Fetch all user-related data
      const userData = await this.collectAllUserData(userId);
      
      // Create a ZIP archive with all data
      const archive = archiver('zip', {
        zlib: { level: 9 } // Maximum compression
      });

      const chunks: Buffer[] = [];
      
      return new Promise((resolve, reject) => {
        archive.on('data', (chunk: Buffer) => chunks.push(chunk));
        archive.on('end', () => {
          const buffer = Buffer.concat(chunks);
          resolve(buffer);
        });
        archive.on('error', reject);

        // Add user profile data
        archive.append(JSON.stringify(userData.profile, null, 2), { 
          name: 'profile.json' 
        });

        // Add groups data
        archive.append(JSON.stringify(userData.groups, null, 2), { 
          name: 'groups.json' 
        });

        // Add payments data
        archive.append(JSON.stringify(userData.payments, null, 2), { 
          name: 'payments.json' 
        });

        // Add messages data
        archive.append(JSON.stringify(userData.messages, null, 2), { 
          name: 'messages.json' 
        });

        // Add notifications data
        archive.append(JSON.stringify(userData.notifications, null, 2), { 
          name: 'notifications.json' 
        });

        // Add trust & verification data
        archive.append(JSON.stringify({
          verifications: userData.verifications,
          blacklists: userData.blacklists,
          references: userData.references,
          metrics: userData.metrics
        }, null, 2), { 
          name: 'trust_data.json' 
        });

        // Add audit logs
        archive.append(JSON.stringify(userData.auditLogs, null, 2), { 
          name: 'audit_logs.json' 
        });

        // Add a README explaining the data
        const readme = `User Data Export
Generated: ${new Date().toISOString()}
User ID: ${userId}

This export contains all your personal data stored in the Pardna application.

Files included:
- profile.json: Your user profile information
- groups.json: Groups you created or are a member of
- payments.json: Your payment history
- messages.json: Messages you sent
- notifications.json: Your notifications
- trust_data.json: Your verifications, references, and trust metrics
- audit_logs.json: Audit trail of your actions

This export is provided in compliance with GDPR Article 20 (Right to Data Portability) 
and CCPA regulations.

For questions about this data, please contact support.`;

        archive.append(readme, { name: 'README.txt' });
        
        archive.finalize();
      });
    } catch (error) {
      console.error('Error exporting user data:', error);
      throw new Error('Failed to export user data');
    }
  }

  /**
   * Collect all data related to a user
   */
  private async collectAllUserData(userId: string) {
    // User profile
    const [profile] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    // Groups (created and member of)
    const createdGroups = await db
      .select()
      .from(groups)
      .where(eq(groups.createdById, userId));

    const memberGroups = await db
      .select({
        group: groups,
        membership: groupMembers
      })
      .from(groupMembers)
      .innerJoin(groups, eq(groupMembers.groupId, groups.id))
      .where(eq(groupMembers.userId, userId));

    // Payments (through group memberships)
    const userPayments = await db
      .select({
        payment: payments,
      })
      .from(groupMembers)
      .innerJoin(payments, eq(payments.memberId, groupMembers.id))
      .where(eq(groupMembers.userId, userId));

    // Messages
    const userMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.userId, userId));

    // Notifications
    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId));

    // Verifications
    const userVerifications = await db
      .select()
      .from(memberVerifications)
      .where(eq(memberVerifications.userId, userId));

    // Blacklists (reported by or about user)
    const userBlacklists = await db
      .select()
      .from(blacklist)
      .where(or(
        eq(blacklist.userId, userId),
        eq(blacklist.reportedBy, userId)
      ));

    // References (given and received)
    const userReferences = await db
      .select()
      .from(references)
      .where(or(
        eq(references.referenceFor, userId),
        eq(references.referencedBy, userId)
      ));

    // Member metrics
    const userMetrics = await db
      .select()
      .from(memberMetrics)
      .where(eq(memberMetrics.userId, userId));

    // Audit logs
    const userAuditLogs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.userId, userId));

    return {
      profile,
      groups: {
        created: createdGroups,
        memberOf: memberGroups
      },
      payments: userPayments,
      messages: userMessages,
      notifications: userNotifications,
      verifications: userVerifications,
      blacklists: userBlacklists,
      references: userReferences,
      metrics: userMetrics,
      auditLogs: userAuditLogs
    };
  }

  /**
   * Delete all user data for GDPR compliance (Right to Erasure)
   * This is a cascading delete that removes all traces of the user
   */
  async deleteUserData(userId: string, reason?: string): Promise<void> {
    try {
      // Log the deletion request BEFORE deleting
      await auditService.logUserAction(
        userId,
        'user.data.deletion_requested' as any,
        userId,
        { 
          action: 'User data deletion requested',
          reason: reason || 'User requested account deletion'
        }
      );

      // Start a transaction for atomic deletion
      await db.transaction(async (tx) => {
        // Delete in order of dependencies
        
        // 1. Delete messages
        await tx.delete(messages)
          .where(eq(messages.userId, userId));

        // 2. Delete notifications
        await tx.delete(notifications)
          .where(eq(notifications.userId, userId));

        // 3. Delete payments (through group memberships)
        const memberIds = await tx
          .select({ id: groupMembers.id })
          .from(groupMembers)
          .where(eq(groupMembers.userId, userId));
        
        for (const member of memberIds) {
          await tx.delete(payments)
            .where(eq(payments.memberId, member.id));
        }

        // 4. Delete member verifications
        await tx.delete(memberVerifications)
          .where(eq(memberVerifications.userId, userId));

        // 5. Delete blacklists
        await tx.delete(blacklist)
          .where(or(
            eq(blacklist.userId, userId),
            eq(blacklist.reportedBy, userId)
          ));

        // 6. Delete references
        await tx.delete(references)
          .where(or(
            eq(references.referenceFor, userId),
            eq(references.referencedBy, userId)
          ));

        // 7. Delete member metrics
        await tx.delete(memberMetrics)
          .where(eq(memberMetrics.userId, userId));

        // 8. Delete group memberships
        await tx.delete(groupMembers)
          .where(eq(groupMembers.userId, userId));

        // 9. Transfer group ownership or delete groups created by user
        const userGroups = await tx
          .select()
          .from(groups)
          .where(eq(groups.createdById, userId));

        for (const group of userGroups) {
          // Try to find another member to transfer ownership
          const [newOwner] = await tx
            .select()
            .from(groupMembers)
            .where(and(
              eq(groupMembers.groupId, group.id),
              eq(groupMembers.status, 'active')
            ))
            .limit(1);

          if (newOwner && newOwner.userId) {
            // Transfer ownership
            await tx.update(groups)
              .set({ 
                createdById: newOwner.userId,
                updatedAt: new Date()
              })
              .where(eq(groups.id, group.id));
          } else {
            // No other members, delete the group
            await tx.delete(groups)
              .where(eq(groups.id, group.id));
          }
        }

        // 10. Finally, delete the user
        await tx.delete(users)
          .where(eq(users.id, userId));
      });

      // Log successful deletion (this creates a final audit record)
      await auditService.logUserAction(
        null, // No user ID since user is deleted
        'user.data.deleted' as any,
        userId,
        { 
          action: 'User data successfully deleted',
          deletedUserId: userId,
          reason: reason || 'User requested account deletion'
        }
      );

    } catch (error) {
      console.error('Error deleting user data:', error);
      
      // Log deletion failure
      await auditService.logUserAction(
        userId,
        'user.data.deletion_failed' as any,
        userId,
        { 
          action: 'User data deletion failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      );
      
      throw new Error('Failed to delete user data');
    }
  }

  /**
   * Anonymize user data instead of deletion (alternative to full deletion)
   * This preserves system integrity while removing personal information
   */
  async anonymizeUserData(userId: string): Promise<void> {
    try {
      await auditService.logUserAction(
        userId,
        'user.data.anonymization_requested' as any,
        userId,
        { action: 'User data anonymization requested' }
      );

      // Generate anonymous identifiers
      const anonymousId = `ANON_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      const anonymousEmail = `${anonymousId}@deleted.user`;

      await db.transaction(async (tx) => {
        // Anonymize user profile
        await tx.update(users)
          .set({
            email: anonymousEmail,
            firstName: 'Deleted',
            lastName: 'User',
            profileImageUrl: null,
            phone: null,
            smsNotificationsEnabled: false,
            twoFactorSecret: null,
            twoFactorEnabled: false,
            twoFactorBackupCodes: null,
            updatedAt: new Date()
          })
          .where(eq(users.id, userId));

        // Anonymize messages
        await tx.update(messages)
          .set({
            content: '[Message deleted]',
            updatedAt: new Date()
          })
          .where(eq(messages.userId, userId));

        // Clear verification documents
        await tx.update(memberVerifications)
          .set({
            documentUrl: '',  // Can't be null, use empty string
            notes: 'User data anonymized',
            status: 'rejected'
          })
          .where(eq(memberVerifications.userId, userId));
      });

      await auditService.logUserAction(
        null,
        'user.data.anonymized' as any,
        userId,
        { 
          action: 'User data successfully anonymized',
          anonymousId 
        }
      );

    } catch (error) {
      console.error('Error anonymizing user data:', error);
      throw new Error('Failed to anonymize user data');
    }
  }
}

export const dataPrivacyService = new DataPrivacyService();