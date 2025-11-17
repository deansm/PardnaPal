import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const outputPath = path.join(process.cwd(), 'Pardna_Week_1-2_User_Guide.pdf');

// Pardna brand colors (Jamaican flag)
const COLORS = {
  gold: '#FCD116',
  green: '#009B3A',
  darkGreen: '#006B2A',
  black: '#000000',
  gray: '#666666',
  lightGray: '#999999',
  white: '#FFFFFF',
};

const doc = new PDFDocument({
  size: 'LETTER',
  margins: { top: 50, bottom: 50, left: 60, right: 60 }
});

doc.pipe(fs.createWriteStream(outputPath));

// Helper function for section headers
function addSectionHeader(title: string) {
  doc.fillColor(COLORS.green)
     .fontSize(16)
     .font('Helvetica-Bold')
     .text(title);
  doc.moveDown(0.5);
}

// Helper function for subsection headers
function addSubsectionHeader(title: string) {
  doc.fillColor(COLORS.darkGreen)
     .fontSize(14)
     .font('Helvetica-Bold')
     .text(title);
  doc.moveDown(0.5);
}

// Cover Page
doc.fillColor(COLORS.green)
   .fontSize(32)
   .font('Helvetica-Bold')
   .text('PARDNA', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gold)
   .fontSize(14)
   .font('Helvetica')
   .text('Jamaican Savings Circle Management', { align: 'center' });

doc.moveDown(2);

doc.fillColor(COLORS.black)
   .fontSize(26)
   .font('Helvetica-Bold')
   .text('Week 1-2 Beta Guide', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(12)
   .font('Helvetica')
   .text('Welcome to the Pardna Community!', { align: 'center' });

doc.moveDown(3);

// Version info box
const boxY = doc.y;
doc.roundedRect(100, boxY, 400, 80, 5)
   .fillAndStroke(COLORS.green, COLORS.green);

doc.fillColor(COLORS.white)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Beta Version: Week 1-2', 110, boxY + 15)
   .font('Helvetica')
   .text('For: 10-50 Beta Users', 110, boxY + 35)
   .text('Release Date: November 2025', 110, boxY + 50);

doc.moveDown(4);

doc.fillColor(COLORS.lightGray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('This guide covers the latest improvements and features', { align: 'center' })
   .text('available in your Pardna beta experience.', { align: 'center' });

// Page 2 - Table of Contents
doc.addPage();
addSectionHeader('Table of Contents');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica');

const contents = [
  { title: 'Welcome to Pardna Beta', page: 3 },
  { title: 'What\'s New in Week 1-2', page: 4 },
  { title: 'Getting Started', page: 6 },
  { title: 'Creating Your First Group', page: 7 },
  { title: 'Making Payments', page: 8 },
  { title: 'Understanding Notifications', page: 9 },
  { title: 'SMS Reminders', page: 10 },
  { title: 'Beta Access & Group Limits', page: 11 },
  { title: 'Troubleshooting', page: 12 },
  { title: 'Getting Help', page: 13 },
];

contents.forEach(item => {
  doc.text(`${item.title}`, 80)
     .text(`${item.page}`, 480, doc.y - 11, { align: 'right' });
  doc.moveDown(0.5);
});

// Page 3 - Welcome
doc.addPage();
addSectionHeader('Welcome to Pardna Beta!');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Thank you for joining the Pardna community! You\'re part of a select group of 10-50 beta users helping us build the best pardna management app for Jamaican savings circles.');

doc.moveDown(1);

addSubsectionHeader('What is Pardna?');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Pardna is a mobile-first web app designed to manage Jamaican-style pardna groups (also known as ROSCAs - Rotating Savings and Credit Associations). We help you:');

doc.moveDown(0.5);
doc.list([
  'Track contributions and payments',
  'Manage multiple pardna groups',
  'Receive automated reminders via SMS',
  'Generate digital receipts',
  'Schedule payouts transparently',
  'Build financial trust in your community'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Your Beta Experience');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('As a beta user, you have:');

doc.moveDown(0.5);
doc.list([
  'Early access to all features',
  'Ability to create up to 3 pardna groups',
  'Free access during the beta period',
  'Direct influence on product development',
  'Priority support from our team'
], { bulletRadius: 2 });

doc.moveDown(1);

doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('We value your feedback! ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Help us improve by reporting any issues or suggestions through Settings → Help & Support.', { continued: true });

// Page 4 - What's New
doc.addPage();
addSectionHeader('What\'s New in Week 1-2');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('We\'ve made several important improvements to make your Pardna experience smoother and more reliable:');

doc.moveDown(1);

// Improvement 1
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('✓ Improved App Stability');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Fixed technical issues that could cause errors when creating groups or making payments. The app now runs more smoothly.');

doc.moveDown(0.8);

// Improvement 2
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('✓ Reliable SMS Notifications');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('SMS reminders for payments and payouts are now more reliable. If a message fails to send, the system automatically retries to ensure you never miss important notifications.');

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('What this means for you: You\'ll receive payment reminders consistently, even during network issues.');

doc.moveDown(0.8);

// Improvement 3
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('✓ Beta Code Validation');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Your beta invite codes are now validated properly. Expired or invalid codes won\'t work, ensuring only approved users access the beta.');

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('What this means for you: Secure, controlled access to the platform.');

doc.moveDown(0.8);

// Improvement 4
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('✓ Group Creation Limits');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Beta users can now create up to 3 pardna groups. This limit helps us manage system load during testing while giving you enough groups to test the app thoroughly.');

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('What this means for you: Clear limits with upgrade prompts when you reach the maximum.');

doc.moveDown(0.8);

// Improvement 5
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('✓ Payment Failure Notifications');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('You now receive instant in-app notifications when a payment fails - whether it\'s your subscription or a pardna contribution. Each notification includes clear next steps.');

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('What this means for you: Never miss a failed payment. Fix issues immediately to avoid late fees.');

// Page 5 - Getting Started
doc.addPage();
addSectionHeader('Getting Started');

addSubsectionHeader('Step 1: Sign In');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Access Pardna through your web browser on any device (mobile or desktop). Sign in using Replit authentication - no passwords to remember!');

doc.moveDown(1);

addSubsectionHeader('Step 2: Enter Your Beta Code');
doc.fontSize(11)
   .font('Helvetica')
   .text('If this is your first time, you\'ll see a prompt to enter your beta invite code. Enter the code you received and click "Redeem Code".');

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Note: Beta codes are case-sensitive and have limited uses. If your code doesn\'t work, contact support.');

doc.moveDown(1);

addSubsectionHeader('Step 3: Set Up Your Profile');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Complete your profile with:');

doc.moveDown(0.3);
doc.list([
  'Full name',
  'Email address',
  'Phone number (for SMS notifications)',
  'Optional: Profile picture'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Step 4: Explore Your Dashboard');
doc.fontSize(11)
   .font('Helvetica')
   .text('Your dashboard shows:');

doc.moveDown(0.3);
doc.list([
  'All your pardna groups',
  'Upcoming payment due dates',
  'Payout schedule',
  'Recent activity',
  'Notifications'
], { bulletRadius: 2 });

doc.moveDown(1);

doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Pro Tip: ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Enable notifications in your browser to receive real-time alerts about payments and group activity.', { continued: true });

// Page 6 - Creating Your First Group
doc.addPage();
addSectionHeader('Creating Your First Group');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Follow these steps to create a pardna group:');

doc.moveDown(0.8);

addSubsectionHeader('Step 1: Basic Information');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Click "Create Group" from your dashboard and provide:');

doc.moveDown(0.3);
doc.list([
  'Group name (e.g., "Family Pardna 2025")',
  'Number of members (2-20)',
  'Contribution amount per cycle',
  'Payment frequency (weekly, bi-weekly, or monthly)'
], { bulletRadius: 2 });

doc.moveDown(0.8);

addSubsectionHeader('Step 2: Payout Schedule');
doc.fontSize(11)
   .font('Helvetica')
   .text('Choose how payouts will be distributed:');

doc.moveDown(0.3);
doc.list([
  'Draw Order: Random selection',
  'Fixed Order: Pre-determined sequence',
  'Flexible: Members choose their spots'
], { bulletRadius: 2 });

doc.moveDown(0.8);

addSubsectionHeader('Step 3: Late Payment Rules');
doc.fontSize(11)
   .font('Helvetica')
   .text('Set consequences for late payments:');

doc.moveDown(0.3);
doc.list([
  'Grace period (0-7 days)',
  'Late fee type (flat amount or percentage)',
  'Strike system (warnings before removal)',
  'Automatic removal threshold'
], { bulletRadius: 2 });

doc.moveDown(0.8);

addSubsectionHeader('Step 4: Review & Create');
doc.fontSize(11)
   .font('Helvetica')
   .text('Review all details and click "Create Group". You\'ll be asked to accept a Digital Agreement outlining all group rules.');

doc.moveDown(0.8);

addSubsectionHeader('Step 5: Invite Members');
doc.fontSize(11)
   .font('Helvetica')
   .text('Share invitation links or invite codes with your members. They can join through:');

doc.moveDown(0.3);
doc.list([
  'Direct invitation link',
  'Scanning a QR code',
  'Entering the group code manually'
], { bulletRadius: 2 });

// Page 7 - Making Payments
doc.addPage();
addSectionHeader('Making Payments');

addSubsectionHeader('Payment Methods');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Pardna supports two payment methods:');

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('1. Credit/Debit Card (via Stripe)');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Pay securely online with automatic receipt generation and instant confirmation.');

doc.moveDown(0.3);
doc.list([
  'Accepted: Visa, Mastercard, American Express',
  'Instant confirmation',
  'Automatic PDF receipt via email',
  'Payment history tracking'
], { bulletRadius: 2 });

doc.moveDown(0.8);

doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('2. Manual Payment');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Mark cash, bank transfer, or other offline payments:');

doc.moveDown(0.3);
doc.list([
  'Submit payment details',
  'Banker confirms receipt',
  'Receipt generated after confirmation',
  'Flexible for any payment method'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('How to Submit a Payment');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('1. Navigate to the group from your dashboard');
doc.text('2. Click "Submit Payment" or tap the payment reminder notification');
doc.text('3. Choose your payment method');
doc.text('4. For card payments: Enter card details and submit');
doc.text('5. For manual payments: Record payment details and submit for banker approval');
doc.text('6. Receive confirmation and digital receipt via email');

doc.moveDown(1);

doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Important: ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Always pay before the due date to avoid late fees. You\'ll receive SMS reminders 3 days before and on the due date.', { continued: true });

// Page 8 - Understanding Notifications
doc.addPage();
addSectionHeader('Understanding Notifications');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Pardna keeps you informed through multiple notification channels:');

doc.moveDown(1);

addSubsectionHeader('In-App Notifications 🔔');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Access notifications by clicking the bell icon in the top right corner. You\'ll be notified about:');

doc.moveDown(0.3);
doc.list([
  'Payment reminders (upcoming due dates)',
  'Payment confirmations',
  'Failed payments (with retry instructions)',
  'Payout notifications',
  'Group invitations',
  'Important group announcements'
], { bulletRadius: 2 });

doc.moveDown(0.8);

addSubsectionHeader('Payment Failure Notifications');
doc.fontSize(11)
   .font('Helvetica')
   .text('When a payment fails, you\'ll receive:');

doc.moveDown(0.3);

doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .rect(60, doc.y, 480, 60)
   .fillAndStroke('#F5F5F5', '#DDDDDD');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Payment Failed', 70, doc.y - 50);

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Your payment of $150.00 for Family Pardna 2025 failed.', 70, doc.y - 30)
   .text('Please try again or contact your banker.', 70, doc.y - 15);

doc.moveDown(3);

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Each notification includes:');

doc.moveDown(0.3);
doc.list([
  'Clear description of what happened',
  'Payment amount and group name',
  'Action button to retry or fix the issue',
  'Timestamp'
], { bulletRadius: 2 });

doc.moveDown(0.8);

addSubsectionHeader('Notification Settings');
doc.fontSize(11)
   .font('Helvetica')
   .text('Customize your notification preferences:');

doc.moveDown(0.3);
doc.list([
  'Go to Settings → Notifications',
  'Enable/disable specific notification types',
  'Control SMS frequency',
  'Set quiet hours'
], { bulletRadius: 2 });

// Page 9 - SMS Reminders
doc.addPage();
addSectionHeader('SMS Reminders');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Never miss a payment with automated SMS reminders sent directly to your phone.');

doc.moveDown(1);

addSubsectionHeader('When You\'ll Receive SMS');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('You\'ll receive text messages for:');

doc.moveDown(0.3);

doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('Payment Reminders');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
  '3 days before payment due date',
  'On the payment due date',
  '1 day after due date (if unpaid)'
], { bulletRadius: 2, indent: 20 });

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('Payout Notifications');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
  'When it\'s your turn to receive payout',
  'When payout is ready for collection',
  'Payout confirmation after distribution'
], { bulletRadius: 2, indent: 20 });

doc.moveDown(1);

addSubsectionHeader('SMS Example Messages');

doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Reminder: Your $150.00 payment for Family Pardna 2025 is due in 3 days (Dec 15). Pay now: [link]');

doc.moveDown(0.5);

doc.text('Your turn! You\'re receiving $3,000.00 from Family Pardna 2025 on Dec 20. Contact your banker to arrange collection.');

doc.moveDown(1);

addSubsectionHeader('Reliability Improvements');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('New in Week 1-2: SMS messages are now more reliable with automatic retry:');

doc.moveDown(0.3);
doc.list([
  'If a message fails to send, the system retries up to 3 times',
  'You\'ll receive the message even during temporary network issues',
  'Delivery status is tracked and logged'
], { bulletRadius: 2 });

doc.moveDown(0.8);

doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Note: ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Make sure your phone number in Settings is correct to receive SMS reminders. Standard SMS rates may apply from your carrier.', { continued: true });

// Page 10 - Beta Access & Limits
doc.addPage();
addSectionHeader('Beta Access & Group Limits');

addSubsectionHeader('Your Beta Status');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('As a Week 1-2 beta user, you have:');

doc.moveDown(0.3);
doc.list([
  'Free access to all features',
  'Ability to create up to 3 pardna groups',
  'Unlimited group memberships (join as many groups as invited)',
  'Priority support',
  'Early access to new features'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Group Creation Limits');
doc.fontSize(11)
   .font('Helvetica')
   .text('Beta users can create a maximum of 3 groups. This helps us:');

doc.moveDown(0.3);
doc.list([
  'Manage system performance during testing',
  'Ensure quality over quantity',
  'Focus on core features first',
  'Gather meaningful feedback'
], { bulletRadius: 2 });

doc.moveDown(0.8);

doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('When you reach your limit: You\'ll see a message explaining the limit with an option to upgrade when full access becomes available.');

doc.moveDown(1);

addSubsectionHeader('Joining Groups (Unlimited)');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('While you can only create 3 groups, you can join unlimited groups created by others. This lets you:');

doc.moveDown(0.3);
doc.list([
  'Participate in family pardnas',
  'Join workplace savings circles',
  'Test different group configurations',
  'Build your trust score across multiple groups'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Future Plans');
doc.fontSize(11)
   .font('Helvetica')
   .text('After the beta period, we\'ll introduce subscription tiers with different group limits. Beta users will receive special pricing and grandfather benefits!');

// Page 11 - Troubleshooting
doc.addPage();
addSectionHeader('Troubleshooting Common Issues');

addSubsectionHeader('Payment Won\'t Process');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('If your card payment fails:');

doc.moveDown(0.3);
doc.list([
  'Check your card has sufficient funds',
  'Verify card details (number, expiration, CVV)',
  'Contact your bank if they\'re blocking the charge',
  'Try a different card',
  'Use manual payment as an alternative'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Not Receiving SMS Messages');
doc.fontSize(11)
   .font('Helvetica')
   .text('If you\'re not getting text reminders:');

doc.moveDown(0.3);
doc.list([
  'Check your phone number in Settings is correct',
  'Include country code (e.g., +1 for Jamaica/US)',
  'Check your phone\'s spam/blocked messages',
  'Ensure you have cell service',
  'Wait a few minutes - messages may be delayed'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Beta Code Not Working');
doc.fontSize(11)
   .font('Helvetica')
   .text('If your invite code is rejected:');

doc.moveDown(0.3);
doc.list([
  'Check for typos (codes are case-sensitive)',
  'Verify the code hasn\'t expired',
  'Ensure the code hasn\'t reached its usage limit',
  'Contact the person who gave you the code',
  'Reach out to support for a new code'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Can\'t Create More Groups');
doc.fontSize(11)
   .font('Helvetica')
   .text('If you see "Group limit reached":');

doc.moveDown(0.3);
doc.list([
  'You\'ve created your maximum of 3 groups',
  'Consider joining existing groups instead',
  'Delete an inactive group to free up a slot',
  'Wait for full launch for higher limits'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('App Loading Slowly');
doc.fontSize(11)
   .font('Helvetica')
   .text('For performance issues:');

doc.moveDown(0.3);
doc.list([
  'Check your internet connection',
  'Refresh your browser',
  'Clear browser cache and cookies',
  'Try a different browser',
  'Use mobile app version if available'
], { bulletRadius: 2 });

// Page 12 - Getting Help
doc.addPage();
addSectionHeader('Getting Help & Support');

addSubsectionHeader('In-App Support');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Access help directly in Pardna:');

doc.moveDown(0.3);
doc.list([
  'Go to Settings → Help & Support',
  'Search the FAQ for common questions',
  'Submit a support ticket',
  'View status of your support requests'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Contact Your Banker');
doc.fontSize(11)
   .font('Helvetica')
   .text('For group-specific issues:');

doc.moveDown(0.3);
doc.list([
  'Payment confirmation delays',
  'Payout scheduling questions',
  'Late fee disputes',
  'Group rule clarifications'
], { bulletRadius: 2 });

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Your group\'s banker has their contact info visible in the group details page.');

doc.moveDown(1);

addSubsectionHeader('Beta Feedback');
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('We want to hear from you! Share:');

doc.moveDown(0.3);
doc.list([
  'Feature suggestions',
  'Bug reports',
  'User experience feedback',
  'Performance issues',
  'Ideas for improvement'
], { bulletRadius: 2 });

doc.moveDown(0.8);

doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Your feedback shapes Pardna! ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Every suggestion is reviewed and many will be implemented in upcoming releases.', { continued: true });

doc.moveDown(2);

addSubsectionHeader('Response Times');
doc.fontSize(11)
   .font('Helvetica')
   .text('During beta testing:');

doc.moveDown(0.3);
doc.list([
  'Critical issues: Within 24 hours',
  'General support: 1-2 business days',
  'Feature requests: Acknowledged within 3 days',
  'Bug fixes: Prioritized based on severity'
], { bulletRadius: 2 });

doc.moveDown(2);

// Footer
doc.fillColor(COLORS.green)
   .fontSize(14)
   .font('Helvetica-Bold')
   .text('Thank You for Being a Beta User!', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Together, we\'re building the future of community savings.', { align: 'center' });

doc.moveDown(2);
doc.fillColor(COLORS.gray)
   .fontSize(9)
   .font('Helvetica')
   .text('© 2025 Pardna - Jamaican Savings Circle Management', { align: 'center' })
   .text('Week 1-2 Beta Release | For 10-50 Users', { align: 'center' });

doc.end();

console.log(`✅ Week 1-2 User Guide PDF generated successfully: ${outputPath}`);
