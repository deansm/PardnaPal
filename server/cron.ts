import { reminderService } from './reminders';
import { securityAuditService } from './securityAuditService';
import fs from 'fs/promises';
import path from 'path';

// Run reminder checks every hour and security audits daily
export async function startCronJobs() {
  console.log('Starting cron jobs for automated reminders and security audits...');
  
  // Run reminder check immediately on startup
  await runReminderCheck();
  
  // Run security audit on startup
  await runSecurityAudit();
  
  // Schedule reminder checks every hour
  setInterval(async () => {
    await runReminderCheck();
  }, 60 * 60 * 1000); // 1 hour in milliseconds
  
  // Schedule security audits every 24 hours
  setInterval(async () => {
    await runSecurityAudit();
  }, 24 * 60 * 60 * 1000); // 24 hours in milliseconds
  
  // Also run a security audit at 3 AM daily (if server is running)
  scheduleDaily3AMSecurityAudit();
}

async function runReminderCheck() {
  try {
    console.log('Running scheduled reminder check...');
    const result = await reminderService.runAllReminderChecks();
    console.log(`Reminder check completed: ${result.paymentReminders} payment reminders, ${result.payoutReminders} payout reminders sent`);
  } catch (error) {
    console.error('Error in scheduled reminder check:', error);
  }
}

async function runSecurityAudit() {
  try {
    console.log('Running automated security audit...');
    const report = await securityAuditService.runSecurityAudit();
    
    // Generate human-readable summary
    const summary = securityAuditService.generateReportSummary(report);
    
    // Log to console
    console.log('\n' + summary);
    
    // Save report to file for historical tracking
    const reportsDir = path.join(process.cwd(), 'security-reports');
    await fs.mkdir(reportsDir, { recursive: true });
    
    const filename = `security-audit-${report.timestamp.toISOString().split('T')[0]}-${report.reportId}.json`;
    const filepath = path.join(reportsDir, filename);
    
    await fs.writeFile(filepath, JSON.stringify(report, null, 2));
    console.log(`Security audit report saved to: ${filepath}`);
    
    // Alert if critical issues found
    if (report.summary.failures > 0 || report.vulnerabilities.filter(v => v.severity === 'critical').length > 0) {
      console.error('⚠️  CRITICAL SECURITY ISSUES DETECTED - IMMEDIATE ACTION REQUIRED ⚠️');
      // In production, this would trigger alerts/notifications
    }
  } catch (error) {
    console.error('Error in security audit:', error);
  }
}

function scheduleDaily3AMSecurityAudit() {
  const now = new Date();
  const next3AM = new Date(now);
  next3AM.setHours(3, 0, 0, 0);
  
  // If it's already past 3 AM today, schedule for tomorrow
  if (now.getHours() >= 3) {
    next3AM.setDate(next3AM.getDate() + 1);
  }
  
  const msUntil3AM = next3AM.getTime() - now.getTime();
  
  setTimeout(() => {
    // Run the audit
    runSecurityAudit();
    
    // Schedule the next one in 24 hours
    setInterval(runSecurityAudit, 24 * 60 * 60 * 1000);
  }, msUntil3AM);
  
  console.log(`Security audit scheduled for 3 AM (in ${Math.floor(msUntil3AM / 1000 / 60)} minutes)`);
}