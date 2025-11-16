import { db } from '../db';
import { payments, groupMembers, groups, auditLogs } from '../../shared/schema';
import { eq, desc } from 'drizzle-orm';
import * as crypto from 'crypto';

/**
 * Create retroactive audit logs for payments that were created before
 * the audit trigger system was implemented
 */
async function createRetroactivePaymentAudits() {
  console.log('Creating retroactive audit logs for legacy payments...');
  
  try {
    // Get the 3 unaudited payments
    const paymentIds = [1, 2, 3];
    
    for (const paymentId of paymentIds) {
      // Get payment with related data
      const [result] = await db
        .select({
          payment: payments,
          member: groupMembers,
          group: groups,
        })
        .from(payments)
        .leftJoin(groupMembers, eq(payments.memberId, groupMembers.id))
        .leftJoin(groups, eq(payments.groupId, groups.id))
        .where(eq(payments.id, paymentId));

      if (!result || !result.group) {
        console.log(`⚠️  Skipping payment ${paymentId} - not found or group not found`);
        continue;
      }

      const { payment, group } = result;

      // Get the most recent audit log for hash chaining
      const [previousLog] = await db
        .select({ currentHash: auditLogs.currentHash })
        .from(auditLogs)
        .orderBy(desc(auditLogs.id))
        .limit(1);

      const previousHash = previousLog?.currentHash || '0'.repeat(64);

      // Use the group creator as the audit user
      const userId = group.createdById;
      const createdAt = payment.createdAt;

      // Calculate the hash for this audit log
      const hashData = JSON.stringify({
        userId,
        action: 'payment.created',
        entityType: 'payment',
        entityId: payment.id.toString(),
        metadata: {
          retroactive: true,
          groupId: payment.groupId,
          memberId: payment.memberId,
          amount: payment.amount,
          status: payment.status,
          dueDate: payment.dueDate,
        },
        ipAddress: null,
        userAgent: 'Retroactive Audit Script',
        requestId: `retroactive-${payment.id}`,
        previousHash,
        createdAt: createdAt.toISOString(),
      });

      const currentHash = crypto
        .createHash('sha256')
        .update(hashData)
        .digest('hex');

      // Insert the audit log
      await db.insert(auditLogs).values({
        userId,
        action: 'payment.created',
        entityType: 'payment',
        entityId: payment.id.toString(),
        metadata: {
          retroactive: true,
          groupId: payment.groupId,
          memberId: payment.memberId,
          amount: payment.amount,
          status: payment.status,
          dueDate: payment.dueDate,
        },
        ipAddress: null,
        userAgent: 'Retroactive Audit Script',
        requestId: `retroactive-${payment.id}`,
        previousHash,
        currentHash,
        createdAt,
      });

      console.log(`✅ Created audit log for payment ${payment.id}`);
    }

    console.log('Retroactive audit creation complete!');
    
  } catch (error) {
    console.error('❌ Failed to create retroactive audits:', error);
    throw error;
  }
}

// Run the script
createRetroactivePaymentAudits()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
