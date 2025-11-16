import { db } from './db';
import { auditLogs, type InsertAuditLog, type AuditLog } from '@shared/schema';
import crypto from 'crypto';
import { desc, eq, and, gte, lte } from 'drizzle-orm';

export class AuditService {
  /**
   * Create an audit log entry with hash chaining for tamper detection
   */
  async createAuditLog(data: Omit<InsertAuditLog, 'previousHash' | 'currentHash'>): Promise<AuditLog> {
    // Get the most recent log entry for hash chaining
    const [previousLog] = await db
      .select({ currentHash: auditLogs.currentHash })
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(1);

    const previousHash = previousLog?.currentHash || '0'.repeat(64);

    // Create the log entry data with previous hash and stable timestamp
    const createdAt = new Date();
    const logEntry = {
      ...data,
      previousHash,
      createdAt,
    };

    // Calculate the current hash (SHA-256 of stable, persisted data)
    const hashData = JSON.stringify({
      userId: logEntry.userId,
      action: logEntry.action,
      entityType: logEntry.entityType,
      entityId: logEntry.entityId,
      metadata: logEntry.metadata,
      ipAddress: logEntry.ipAddress,
      userAgent: logEntry.userAgent,
      requestId: logEntry.requestId,
      previousHash: logEntry.previousHash,
      createdAt: createdAt.toISOString(), // Use the same timestamp that gets persisted
    });
    const currentHash = crypto
      .createHash('sha256')
      .update(hashData)
      .digest('hex');

    // Insert the audit log with both hashes
    const [insertedLog] = await db
      .insert(auditLogs)
      .values({
        ...logEntry,
        currentHash,
      })
      .returning();

    return insertedLog;
  }

  /**
   * Log a payment-related action
   */
  async logPaymentAction(
    userId: string | null,
    action: 'payment.created' | 'payment.updated' | 'payment.deleted' | 'payment.processed',
    paymentId: string,
    metadata?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action,
      entityType: 'payment',
      entityId: paymentId,
      metadata,
      ipAddress,
      userAgent,
      requestId: crypto.randomUUID(),
    });
  }

  /**
   * Log a group-related action
   */
  async logGroupAction(
    userId: string | null,
    action: 'group.created' | 'group.updated' | 'group.deleted' | 'group.member_added' | 'group.member_removed',
    groupId: string,
    metadata?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action,
      entityType: 'group',
      entityId: groupId,
      metadata,
      ipAddress,
      userAgent,
      requestId: crypto.randomUUID(),
    });
  }

  /**
   * Log a user-related action
   */
  async logUserAction(
    userId: string | null,
    action: 'user.login' | 'user.logout' | 'user.updated' | 'user.verified' | 'user.password_changed',
    targetUserId: string,
    metadata?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action,
      entityType: 'user',
      entityId: targetUserId,
      metadata,
      ipAddress,
      userAgent,
      requestId: crypto.randomUUID(),
    });
  }

  /**
   * Log a financial transaction
   */
  async logFinancialTransaction(
    userId: string | null,
    action: 'transaction.initiated' | 'transaction.completed' | 'transaction.failed' | 'transaction.refunded',
    transactionId: string,
    amount: number,
    currency: string = 'USD',
    metadata?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action,
      entityType: 'transaction',
      entityId: transactionId,
      metadata: {
        ...metadata,
        amount,
        currency,
      },
      ipAddress,
      userAgent,
      requestId: crypto.randomUUID(),
    });
  }

  /**
   * Verify the integrity of audit logs (check hash chain)
   */
  async verifyAuditLogIntegrity(startDate?: Date, endDate?: Date): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    // Build query conditions
    const conditions = [];
    if (startDate) conditions.push(gte(auditLogs.createdAt, startDate));
    if (endDate) conditions.push(lte(auditLogs.createdAt, endDate));

    // Get all logs in the date range
    const logs = await db
      .select()
      .from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(auditLogs.id);

    // Verify hash chain
    for (let i = 1; i < logs.length; i++) {
      const currentLog = logs[i];
      const previousLog = logs[i - 1];

      if (currentLog.previousHash !== previousLog.currentHash) {
        errors.push(`Hash chain broken at log ID ${currentLog.id}: expected ${previousLog.currentHash}, got ${currentLog.previousHash}`);
      }

      // Recalculate and verify current hash
      const hashData = JSON.stringify({
        userId: currentLog.userId,
        action: currentLog.action,
        entityType: currentLog.entityType,
        entityId: currentLog.entityId,
        metadata: currentLog.metadata,
        ipAddress: currentLog.ipAddress,
        userAgent: currentLog.userAgent,
        requestId: currentLog.requestId,
        previousHash: currentLog.previousHash,
        createdAt: currentLog.createdAt?.toISOString(),
      });

      const expectedHash = crypto
        .createHash('sha256')
        .update(hashData)
        .digest('hex');

      if (currentLog.currentHash !== expectedHash) {
        errors.push(`Hash mismatch at log ID ${currentLog.id}: data may have been tampered with`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get audit logs for a specific entity
   */
  async getAuditLogsForEntity(entityType: string, entityId: string, limit = 100): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLogs)
      .where(and(
        eq(auditLogs.entityType, entityType),
        eq(auditLogs.entityId, entityId)
      ))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  /**
   * Get audit logs for a specific user
   */
  async getAuditLogsForUser(userId: string, limit = 100): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.userId, userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }
}

export const auditService = new AuditService();