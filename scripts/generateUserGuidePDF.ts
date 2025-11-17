import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const outputPath = path.join(process.cwd(), 'Payment_Notifications_User_Guide.pdf');

// Pardna brand colors (Jamaican flag)
const COLORS = {
  gold: '#FCD116',
  green: '#009B3A',
  darkGreen: '#006B2A',
  black: '#000000',
  gray: '#666666',
  lightGray: '#999999',
};

const doc = new PDFDocument({
  size: 'LETTER',
  margins: { top: 50, bottom: 50, left: 60, right: 60 }
});

doc.pipe(fs.createWriteStream(outputPath));

// Header with branding
doc.fillColor(COLORS.green)
   .fontSize(28)
   .font('Helvetica-Bold')
   .text('PARDNA', { align: 'center' });

doc.moveDown(0.3);
doc.fillColor(COLORS.gold)
   .fontSize(12)
   .font('Helvetica')
   .text('Jamaican Savings Circle Management', { align: 'center' });

doc.moveDown(1.5);

// Title
doc.fillColor(COLORS.black)
   .fontSize(24)
   .font('Helvetica-Bold')
   .text('Payment Notifications', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(14)
   .font('Helvetica')
   .text('User Guide', { align: 'center' });

doc.moveDown(2);

// Section 1
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('What Happens When a Payment Fails?');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('If your payment doesn\'t go through, Pardna will notify you right away so you can fix the issue quickly.');

doc.moveDown(1.5);

// Section 2
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Where Will I See Notifications?');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('1. Notification Bell 🔔');

doc.moveDown(0.3);
doc.fontSize(11)
   .font('Helvetica')
   .list([
     'Look for the bell icon in the top right corner of your screen',
     'A red dot appears when you have new notifications',
     'Tap the bell to see all your notifications'
   ], { bulletRadius: 2 });

doc.moveDown(0.5);
doc.fontSize(12)
   .font('Helvetica-Bold')
   .text('2. Notification Center');

doc.moveDown(0.3);
doc.fontSize(11)
   .font('Helvetica')
   .list([
     'Access it from your Dashboard or any page',
     'Shows all recent alerts and messages',
     'Unread notifications are highlighted'
   ], { bulletRadius: 2 });

doc.moveDown(1.5);

// Section 3
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Types of Payment Failure Notifications');

doc.moveDown(1);

// Subscription Payment Failed
doc.fillColor(COLORS.darkGreen)
   .fontSize(14)
   .font('Helvetica-Bold')
   .text('Subscription Payment Failed');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('What it means:');
doc.font('Helvetica')
   .text('Your monthly Pardna subscription payment didn\'t process successfully.');

doc.moveDown(0.5);
doc.font('Helvetica-Bold')
   .text('What you\'ll see:');

doc.moveDown(0.3);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Subscription Payment Failed', { indent: 20 })
   .text('Your subscription payment of $X.XX failed. Please update your payment method to continue your subscription.', { indent: 20 });

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('What to do:');

doc.moveDown(0.3);
doc.font('Helvetica')
   .list([
     'Tap the notification to go to your Subscription Settings',
     'Update your payment method (credit/debit card)',
     'Your subscription will automatically retry'
   ], { bulletRadius: 2, indent: 20 });

doc.moveDown(0.5);
doc.font('Helvetica-Bold')
   .text('Why this matters:');
doc.font('Helvetica')
   .text('Without an active subscription, you may lose access to premium features like creating new groups or advanced analytics.');

doc.addPage();

// Pardna Group Payment Failed
doc.fillColor(COLORS.darkGreen)
   .fontSize(14)
   .font('Helvetica-Bold')
   .text('Pardna Group Payment Failed');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('What it means:');
doc.font('Helvetica')
   .text('Your contribution to a pardna group didn\'t go through.');

doc.moveDown(0.5);
doc.font('Helvetica-Bold')
   .text('What you\'ll see:');

doc.moveDown(0.3);
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Payment Failed', { indent: 20 })
   .text('Your payment of $X.XX for [Group Name] failed. Please try again or contact your banker.', { indent: 20 });

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('What to do:');

doc.moveDown(0.3);
doc.font('Helvetica')
   .list([
     'Tap the notification to return to the payment page',
     'Check your card has sufficient funds',
     'Try submitting the payment again',
     'If problems continue, contact your group\'s banker'
   ], { bulletRadius: 2, indent: 20 });

doc.moveDown(0.5);
doc.font('Helvetica-Bold')
   .text('Why this matters:');
doc.font('Helvetica')
   .text('Missing a contribution can affect your standing in the group and may result in late fees depending on your group\'s rules.');

doc.moveDown(1.5);

// Section 4
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Common Reasons Payments Fail');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'Insufficient funds - Your card doesn\'t have enough money',
     'Expired card - Your card expiration date has passed',
     'Incorrect card details - Card number, CVV, or ZIP code is wrong',
     'Bank declined - Your bank blocked the transaction (contact them)',
     'Card limit reached - You\'ve hit your daily spending limit'
   ], { bulletRadius: 2 });

doc.moveDown(1.5);

// Section 5
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('How to Fix Failed Payments');

doc.moveDown(1);

doc.fillColor(COLORS.darkGreen)
   .fontSize(14)
   .font('Helvetica-Bold')
   .text('For Subscription Payments:');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'Go to Settings (tap your profile picture)',
     'Select "Subscription"',
     'Update Payment Method (add a new card, or update existing card details)',
     'Save Changes'
   ], { bulletRadius: 2 });

doc.moveDown(0.3);
doc.font('Helvetica-Oblique')
   .text('Your subscription will automatically retry the payment.');

doc.moveDown(1);

doc.fillColor(COLORS.darkGreen)
   .fontSize(14)
   .font('Helvetica-Bold')
   .text('For Pardna Group Payments:');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'Open the notification',
     'Tap "Try Again" on the payment page',
     'Check your payment method (ensure card details are correct and you have sufficient funds)',
     'Submit payment again'
   ], { bulletRadius: 2 });

doc.moveDown(0.3);
doc.font('Helvetica-Oblique')
   .text('If the same card keeps failing, try a different payment method.');

doc.addPage();

// Section 6
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Tips to Avoid Payment Failures');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'Keep your card updated - Update expiration dates before they pass',
     'Maintain sufficient balance - Ensure funds are available before payment due dates',
     'Set payment reminders - Pardna sends reminders before payments are due',
     'Use reliable cards - Choose cards that won\'t hit spending limits',
     'Enable notifications - Never miss a payment alert'
   ], { bulletRadius: 2 });

doc.moveDown(1.5);

// Section 7
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('What If I Keep Getting Failures?');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Try these steps:');

doc.moveDown(0.3);
doc.font('Helvetica')
   .list([
     'Use a different card - Sometimes switching cards solves the issue',
     'Contact your bank - They may be blocking online payments',
     'Pay manually - Some groups accept manual payments (bank transfer, cash)',
     'Talk to your banker - Your group leader can help find solutions'
   ], { bulletRadius: 2 });

doc.moveDown(1.5);

// Section 8
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Will I Be Charged Late Fees?');

doc.moveDown(0.5);
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('For Subscription Payments:');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'No late fees',
     'Your subscription may be paused until payment succeeds',
     'You\'ll have time to update your payment method'
   ], { bulletRadius: 2 });

doc.moveDown(0.5);
doc.fillColor(COLORS.darkGreen)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('For Pardna Group Payments:');

doc.moveDown(0.3);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'Depends on your group\'s rules',
     'Check your Digital Agreement for late payment policies',
     'Some groups have grace periods',
     'Late fees vary by group (flat fee or percentage)'
   ], { bulletRadius: 2 });

doc.moveDown(0.5);
doc.fillColor(COLORS.gold)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Important: ')
   .fillColor(COLORS.black)
   .font('Helvetica')
   .text('Always pay as soon as possible to avoid penalties and maintain your trust score.', { continued: true });

doc.moveDown(1.5);

// Section 9
doc.fillColor(COLORS.green)
   .fontSize(16)
   .font('Helvetica-Bold')
   .text('Need More Help?');

doc.moveDown(0.5);
doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .list([
     'In-App Support: Settings → Help & Support',
     'Group Issues: Contact your group\'s banker directly',
     'Payment Questions: Check your notification for specific details'
   ], { bulletRadius: 2 });

doc.moveDown(2);

// Footer
doc.fillColor(COLORS.gray)
   .fontSize(10)
   .font('Helvetica-Oblique')
   .text('Remember: Pardna keeps you informed every step of the way. When a payment fails, you\'ll know immediately and can take action right away.', { align: 'center' });

doc.moveDown(1);
doc.fillColor(COLORS.green)
   .fontSize(9)
   .font('Helvetica')
   .text('© 2025 Pardna - Jamaican Savings Circle Management', { align: 'center' });

doc.end();

console.log(`✅ PDF generated successfully: ${outputPath}`);
