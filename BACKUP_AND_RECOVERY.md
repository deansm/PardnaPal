# Backup and Disaster Recovery Procedures

## Overview
This document outlines the backup and disaster recovery procedures for the Pardna application, ensuring data integrity and business continuity.

## Recovery Objectives
- **Recovery Point Objective (RPO)**: Maximum 1 hour of data loss
- **Recovery Time Objective (RTO)**: Maximum 4 hours to restore service

## Backup Infrastructure

### 1. Database Backups (Neon PostgreSQL)

#### Automatic Backups
- **Frequency**: Continuous Point-in-Time Recovery (PITR)
- **Retention Period**: 7 days (configurable up to 30 days)
- **Location**: Neon cloud infrastructure (multi-region)
- **Encryption**: At-rest and in-transit encryption

#### Manual Backup Procedures
```bash
# Daily database export (run as cron job)
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Compress and encrypt backup
tar -czf - backup_*.sql | openssl enc -aes-256-cbc -salt -out backup_$(date +%Y%m%d).tar.gz.enc

# Upload to secure storage
aws s3 cp backup_*.tar.gz.enc s3://pardna-backups/database/
```

### 2. Application Code Backups (Replit)

#### Automatic Checkpoints
- **Frequency**: Created automatically during development
- **Retention**: Unlimited checkpoints stored
- **Access**: Via Replit UI "Checkpoints and Rollback"

#### Git Repository
- **Primary**: Replit's built-in Git integration
- **Mirror**: External Git repository (GitHub/GitLab recommended)
- **Frequency**: Commit after each significant change

### 3. Encryption Keys Backup

#### Key Storage
- **Master Key**: Store in secure key management service (AWS KMS, HashiCorp Vault)
- **Backup Locations**:
  1. Primary: Environment variable in Replit Secrets
  2. Secondary: Encrypted file in secure cloud storage
  3. Tertiary: Physical secure storage (safety deposit box)

#### Key Rotation Schedule
- **Frequency**: Quarterly
- **Procedure**: See "Key Rotation Procedures" section

## Recovery Procedures

### 1. Database Recovery

#### Point-in-Time Recovery (Neon)
1. Access Neon dashboard
2. Navigate to Database → Settings → History Retention
3. Select recovery point (within retention period)
4. Click "Restore" and confirm
5. Update DATABASE_URL if connection string changes
6. Restart application

#### From Manual Backup
```bash
# Decrypt backup
openssl enc -aes-256-cbc -d -in backup_20240112.tar.gz.enc | tar -xzf -

# Restore database
psql $DATABASE_URL < backup_20240112_120000.sql

# Verify restoration
psql $DATABASE_URL -c "SELECT COUNT(*) FROM groups;"
```

### 2. Application Recovery

#### Replit Rollback
1. Open Replit workspace
2. Navigate to "Checkpoints and Rollback"
3. Select checkpoint before issue occurred
4. Click "Rollback to this checkpoint"
5. Choose "Restore databases" if data rollback needed
6. Confirm rollback

#### From Git Backup
```bash
# Clone repository
git clone https://github.com/your-org/pardna-backup.git

# Checkout last known good commit
git checkout <commit-hash>

# Deploy to new Replit or restore files
```

### 3. Encryption Key Recovery

#### Lost Master Key
1. Retrieve from backup location (KMS/Vault)
2. Update ENCRYPTION_MASTER_KEY environment variable
3. Restart application
4. Verify decryption working:
```sql
-- Test decryption
SELECT id, decrypt_amount(hand_amount) FROM groups LIMIT 1;
```

#### Corrupted Keys Table
1. Restore encryption_keys table from backup
2. Clear application key cache
3. Restart application

## Disaster Scenarios

### Scenario 1: Data Corruption
**Symptoms**: Inconsistent data, failed transactions, audit log hash chain broken

**Recovery Steps**:
1. Identify corruption timestamp via audit logs
2. Perform point-in-time recovery to before corruption
3. Replay valid transactions from audit log
4. Verify data integrity

### Scenario 2: Security Breach
**Symptoms**: Unauthorized access detected, data tampering suspected

**Recovery Steps**:
1. Immediately rotate all encryption keys
2. Invalidate all sessions
3. Review audit logs for breach timeline
4. Restore to pre-breach checkpoint if needed
5. Force password resets for all users
6. Generate security incident report

### Scenario 3: Complete System Failure
**Symptoms**: Application and database unavailable

**Recovery Steps**:
1. Create new Replit workspace
2. Restore code from Git backup
3. Provision new database
4. Restore database from latest backup
5. Update all environment variables
6. Update DNS/routing to new instance
7. Verify all integrations (Twilio, Stripe)

## Testing Procedures

### Monthly Disaster Recovery Drill
1. **Backup Verification**
   - Verify automated backups completing
   - Test restore to staging environment
   - Validate data integrity post-restore

2. **Recovery Time Test**
   - Simulate failure scenario
   - Execute recovery procedures
   - Measure actual recovery time
   - Document issues and improvements

3. **Encryption Test**
   - Verify encryption/decryption working
   - Test key rotation procedure
   - Validate encrypted backup restoration

### Quarterly Full Recovery Test
1. Create isolated test environment
2. Simulate complete system failure
3. Execute full recovery procedures
4. Verify all features working
5. Test with subset of real data
6. Document RTO/RPO achievement

## Monitoring and Alerts

### Backup Monitoring
```javascript
// Add to server/cron.ts
async function monitorBackups() {
  try {
    // Check last backup timestamp
    const lastBackup = await getLastBackupTime();
    const hoursSinceBackup = (Date.now() - lastBackup) / (1000 * 60 * 60);
    
    if (hoursSinceBackup > 24) {
      await sendAlert('Backup overdue', `Last backup was ${hoursSinceBackup} hours ago`);
    }
    
    // Verify backup integrity
    const isValid = await verifyBackupIntegrity();
    if (!isValid) {
      await sendAlert('Backup integrity check failed', 'Manual verification required');
    }
  } catch (error) {
    await sendAlert('Backup monitoring failed', error.message);
  }
}

// Run every 6 hours
setInterval(monitorBackups, 6 * 60 * 60 * 1000);
```

### Audit Log Monitoring
- Check hash chain integrity daily
- Alert on suspicious patterns
- Archive old logs monthly

## Key Contacts

### Primary Contacts
- **System Administrator**: [Name] - [Phone] - [Email]
- **Database Administrator**: [Name] - [Phone] - [Email]
- **Security Officer**: [Name] - [Phone] - [Email]

### Service Providers
- **Replit Support**: support@replit.com
- **Neon Support**: [Support URL]
- **Twilio Support**: [Support URL]
- **Stripe Support**: [Support URL]

## Compliance and Audit

### Regulatory Requirements
- PCI DSS: Payment card data handling
- GDPR: EU user data protection
- SOX: Financial reporting accuracy

### Audit Trail
- All recovery operations logged in audit_logs
- Recovery tests documented with timestamps
- Incident reports filed and retained

## Appendix

### A. Backup Script
```bash
#!/bin/bash
# backup.sh - Daily backup script

set -e

# Configuration
BACKUP_DIR="/backups"
S3_BUCKET="pardna-backups"
ENCRYPTION_KEY=$BACKUP_ENCRYPTION_KEY

# Create backup
timestamp=$(date +%Y%m%d_%H%M%S)
backup_file="backup_${timestamp}.sql"

echo "Starting backup at ${timestamp}"

# Dump database
pg_dump $DATABASE_URL > "${BACKUP_DIR}/${backup_file}"

# Compress and encrypt
tar -czf - "${BACKUP_DIR}/${backup_file}" | \
  openssl enc -aes-256-cbc -salt -k "${ENCRYPTION_KEY}" \
  -out "${BACKUP_DIR}/${backup_file}.tar.gz.enc"

# Upload to S3
aws s3 cp "${BACKUP_DIR}/${backup_file}.tar.gz.enc" \
  "s3://${S3_BUCKET}/database/${backup_file}.tar.gz.enc"

# Clean up local files older than 7 days
find ${BACKUP_DIR} -name "backup_*.sql" -mtime +7 -delete
find ${BACKUP_DIR} -name "backup_*.tar.gz.enc" -mtime +7 -delete

echo "Backup completed successfully"
```

### B. Recovery Validation Checklist
- [ ] Database connection established
- [ ] All tables present and populated
- [ ] Encryption/decryption working
- [ ] User authentication functional
- [ ] Payment processing operational
- [ ] SMS notifications sending
- [ ] Video calls connecting
- [ ] Audit logs recording
- [ ] All cron jobs running
- [ ] External integrations verified

### C. Incident Report Template
```markdown
## Incident Report #[NUMBER]

**Date**: [DATE]
**Time**: [TIME]
**Severity**: [Critical/High/Medium/Low]

### Incident Description
[What happened]

### Impact
[Who/what was affected]

### Root Cause
[Why it happened]

### Recovery Actions
[Steps taken to recover]

### Time to Recovery
- Detection to Response: [TIME]
- Response to Resolution: [TIME]
- Total Downtime: [TIME]

### Lessons Learned
[What we learned]

### Action Items
[Preventive measures]

### Sign-off
- Incident Commander: [NAME] - [DATE]
- Technical Lead: [NAME] - [DATE]
- Management: [NAME] - [DATE]
```

## Version History
- v1.0 - Initial disaster recovery plan
- v1.1 - Added encryption key recovery procedures
- v1.2 - Updated for Stripe integration
- v1.3 - Added quarterly testing requirements

Last Updated: [Current Date]
Next Review: [Quarterly]