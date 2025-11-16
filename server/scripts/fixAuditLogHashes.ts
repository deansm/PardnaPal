import { db } from '../db';
import { auditLogs } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import * as crypto from 'crypto';

/**
 * Migration script to fix audit log hashes
 * This recalculates all hashes using the correct field name (createdAt instead of timestamp)
 */
async function fixAuditLogHashes() {
  console.log('Starting audit log hash migration...');
  
  try {
    // Get all audit logs ordered by ID
    const logs = await db
      .select()
      .from(auditLogs)
      .orderBy(auditLogs.id);

    console.log(`Found ${logs.length} audit logs to process`);

    let fixed = 0;
    let previousHash = '0'.repeat(64); // Genesis hash for first log

    // Process each log in order to rebuild the hash chain
    for (const log of logs) {
      // Calculate the correct hash using the same format as createAuditLog
      const hashData = JSON.stringify({
        userId: log.userId,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        requestId: log.requestId,
        previousHash: previousHash,
        createdAt: new Date(log.createdAt).toISOString(),
      });

      const correctHash = crypto
        .createHash('sha256')
        .update(hashData)
        .digest('hex');

      // Update the log with correct hashes
      await db
        .update(auditLogs)
        .set({
          previousHash: previousHash,
          currentHash: correctHash,
        })
        .where(eq(auditLogs.id, log.id));

      previousHash = correctHash;
      fixed++;

      if (fixed % 50 === 0) {
        console.log(`Progress: ${fixed}/${logs.length} logs fixed`);
      }
    }

    console.log(`✅ Successfully fixed ${fixed} audit log hashes`);
    console.log('Migration complete!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run the migration
fixAuditLogHashes()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
