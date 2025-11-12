import { reminderService } from './reminders';

// Run reminder checks every hour
export async function startCronJobs() {
  console.log('Starting cron jobs for automated reminders...');
  
  // Run immediately on startup
  await runReminderCheck();
  
  // Schedule to run every hour
  setInterval(async () => {
    await runReminderCheck();
  }, 60 * 60 * 1000); // 1 hour in milliseconds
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