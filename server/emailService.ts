import nodemailer from 'nodemailer';
import type { Payment, Payout, Group, GroupMember } from '@shared/schema';

interface EmailConfig {
  from: string;
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType: string;
  }>;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    // For development, use ethereal email (fake SMTP)
    // For production, configure with real SMTP credentials
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    const emailHost = process.env.EMAIL_HOST || 'smtp.ethereal.email';
    const emailPort = parseInt(process.env.EMAIL_PORT || '587');

    if (emailUser && emailPass) {
      this.transporter = nodemailer.createTransport({
        host: emailHost,
        port: emailPort,
        secure: emailPort === 465,
        auth: {
          user: emailUser,
          pass: emailPass,
        },
      });
    } else {
      // For development without email config, log instead of sending
      console.log('Email service not configured. Emails will be logged to console.');
    }
  }

  async sendEmail(config: EmailConfig): Promise<boolean> {
    if (!this.transporter) {
      console.log('Email would be sent:');
      console.log(`To: ${config.to}`);
      console.log(`Subject: ${config.subject}`);
      console.log(`From: ${config.from}`);
      console.log('Body (HTML):', config.html.substring(0, 200) + '...');
      if (config.attachments) {
        console.log(`Attachments: ${config.attachments.length} file(s)`);
      }
      return true; // Simulate success
    }

    try {
      const info = await this.transporter.sendMail({
        from: config.from,
        to: config.to,
        subject: config.subject,
        html: config.html,
        attachments: config.attachments,
      });

      console.log('Email sent:', info.messageId);
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }

  async sendReceiptEmail(
    payment: Payment,
    group: Group,
    member: GroupMember,
    receiptPdf: Buffer,
    receiptNumber: string
  ): Promise<boolean> {
    const toEmail = member.email;
    if (!toEmail) {
      console.log(`No email address for member ${member.name}`);
      return false;
    }

    const lateFee = parseFloat(payment.lateFeeApplied?.toString() || '0');
    const totalAmount = parseFloat(payment.amount.toString()) + lateFee;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #FCD116 0%, #009B3A 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border: 1px solid #ddd;
          }
          .details {
            background: white;
            padding: 20px;
            margin: 20px 0;
            border-left: 4px solid #FCD116;
          }
          .detail-row {
            display: flex;
            justify-between;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
          }
          .detail-label {
            font-weight: bold;
            color: #666;
          }
          .total {
            font-size: 1.3em;
            font-weight: bold;
            color: #009B3A;
            text-align: right;
            padding: 15px 0;
            margin-top: 10px;
            border-top: 2px solid #FCD116;
          }
          .footer {
            text-align: center;
            padding: 20px;
            color: #666;
            font-size: 0.9em;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #009B3A;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 15px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Payment Receipt</h1>
          <p>Receipt #${receiptNumber}</p>
        </div>
        
        <div class="content">
          <h2>Hi ${member.name},</h2>
          <p>Thank you for your payment to <strong>${group.name}</strong>!</p>
          
          <div class="details">
            <div class="detail-row">
              <span class="detail-label">Payment Amount:</span>
              <span>$${parseFloat(payment.amount.toString()).toFixed(2)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Payment Method:</span>
              <span>${payment.paymentMethod || 'N/A'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Payment Date:</span>
              <span>${new Date(payment.paidDate || new Date()).toLocaleDateString()}</span>
            </div>
            ${lateFee > 0 ? `
            <div class="detail-row" style="color: #dc2626;">
              <span class="detail-label">Late Fee:</span>
              <span>$${lateFee.toFixed(2)}</span>
            </div>
            ` : ''}
            ${payment.externalTransactionId ? `
            <div class="detail-row">
              <span class="detail-label">Transaction ID:</span>
              <span>${payment.externalTransactionId}</span>
            </div>
            ` : ''}
            <div class="total">
              Total: $${totalAmount.toFixed(2)}
            </div>
          </div>
          
          <p>Your payment has been recorded and your receipt is attached to this email as a PDF document.</p>
          
          <p style="margin-top: 30px;">
            <a href="${process.env.REPLIT_DEV_DOMAIN || 'https://pardna.replit.app'}/group/${group.id}" class="button">
              View Group Details
            </a>
          </p>
        </div>
        
        <div class="footer">
          <p>This is an automated email from Pardna - Jamaican Savings Circle Management</p>
          <p>Please do not reply to this email. If you have questions, contact your group banker.</p>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      from: `Pardna <noreply@${process.env.REPLIT_DEV_DOMAIN || 'pardna.app'}>`,
      to: toEmail,
      subject: `Payment Receipt - ${group.name} - $${payment.amount}`,
      html,
      attachments: [
        {
          filename: `receipt-${receiptNumber}.pdf`,
          content: receiptPdf,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  async sendPayoutReceiptEmail(
    payout: Payout,
    group: Group,
    member: GroupMember,
    receiptPdf: Buffer,
    receiptNumber: string
  ): Promise<boolean> {
    const toEmail = member.email;
    if (!toEmail) {
      console.log(`No email address for member ${member.name}`);
      return false;
    }

    const payoutAmount = parseFloat(payout.amount.toString());

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #2E7D32 0%, #66BB6A 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border: 1px solid #ddd;
          }
          .details {
            background: white;
            padding: 20px;
            margin: 20px 0;
            border-left: 4px solid #2E7D32;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
          }
          .detail-label {
            font-weight: bold;
            color: #666;
          }
          .total {
            font-size: 1.3em;
            font-weight: bold;
            color: #2E7D32;
            text-align: right;
            padding: 15px 0;
            margin-top: 10px;
            border-top: 2px solid #66BB6A;
          }
          .footer {
            text-align: center;
            padding: 20px;
            color: #666;
            font-size: 0.9em;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #2E7D32;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 15px 0;
          }
          .success-badge {
            background-color: #4CAF50;
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            display: inline-block;
            margin: 10px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>✓ Payout Receipt</h1>
          <p>Receipt #${receiptNumber}</p>
        </div>
        
        <div class="content">
          <h2>Hi ${member.name},</h2>
          <p>Great news! Your payout from <strong>${group.name}</strong> has been distributed!</p>
          
          <div class="success-badge">
            ✓ Payout Confirmed & Distributed
          </div>
          
          <div class="details">
            <div class="detail-row">
              <span class="detail-label">Payout Amount:</span>
              <span>$${payoutAmount.toFixed(2)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Distribution Method:</span>
              <span>${payout.paymentMethod || 'Manual'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Scheduled Date:</span>
              <span>${new Date(payout.scheduledDate).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Paid Date:</span>
              <span>${new Date(payout.paidDate || new Date()).toLocaleDateString()}</span>
            </div>
            <div class="total">
              Total Payout: $${payoutAmount.toFixed(2)}
            </div>
          </div>
          
          <p>Your payout has been distributed by the banker and your receipt is attached to this email as a PDF document.</p>
          
          ${payout.notes ? `
          <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
            <strong>Note from Banker:</strong><br/>
            ${payout.notes}
          </div>
          ` : ''}
          
          <p style="margin-top: 30px;">
            <a href="${process.env.REPLIT_DEV_DOMAIN || 'https://pardna.replit.app'}/group/${group.id}" class="button">
              View Group Details
            </a>
          </p>
        </div>
        
        <div class="footer">
          <p>This is an automated email from Pardna - Jamaican Savings Circle Management</p>
          <p>Please do not reply to this email. If you have questions, contact your group banker.</p>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      from: `Pardna <noreply@${process.env.REPLIT_DEV_DOMAIN || 'pardna.app'}>`,
      to: toEmail,
      subject: `Payout Distributed - ${group.name} - $${payoutAmount.toFixed(2)}`,
      html,
      attachments: [
        {
          filename: `payout-receipt-${receiptNumber}.pdf`,
          content: receiptPdf,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  async sendPaymentReminder(
    member: GroupMember,
    payment: Payment,
    group: Group,
    daysUntilDue: number
  ): Promise<boolean> {
    const toEmail = member.email;
    if (!toEmail) {
      return false;
    }

    const urgency = daysUntilDue <= 0 ? 'URGENT' : daysUntilDue === 1 ? 'REMINDER' : 'UPCOMING';
    const subject = `${urgency}: Payment ${daysUntilDue <= 0 ? 'Overdue' : 'Due'} - ${group.name}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: ${daysUntilDue <= 0 ? '#dc2626' : '#FCD116'}; color: ${daysUntilDue <= 0 ? 'white' : '#000'}; padding: 30px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background-color: #009B3A; color: white; text-decoration: none; border-radius: 5px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${daysUntilDue <= 0 ? 'Payment Overdue!' : 'Payment Reminder'}</h1>
        </div>
        <div class="content">
          <h2>Hi ${member.name},</h2>
          <p>${daysUntilDue <= 0 
            ? `Your payment for <strong>${group.name}</strong> is now <strong>${Math.abs(daysUntilDue)} day(s) overdue</strong>.` 
            : `Your payment for <strong>${group.name}</strong> is due in ${daysUntilDue} day(s).`
          }</p>
          <p><strong>Amount Due:</strong> $${payment.amount}</p>
          <p><strong>Due Date:</strong> ${new Date(payment.dueDate).toLocaleDateString()}</p>
          <p>
            <a href="${process.env.REPLIT_DEV_DOMAIN || 'https://pardna.app'}/submit-payment/${payment.id}" class="button">
              Make Payment Now
            </a>
          </p>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      from: `Pardna <noreply@${process.env.REPLIT_DEV_DOMAIN || 'pardna.app'}>`,
      to: toEmail,
      subject,
      html,
    });
  }
}

export const emailService = new EmailService();
