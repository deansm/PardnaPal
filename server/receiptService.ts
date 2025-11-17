import PDFDocument from 'pdfkit';
import { Readable } from 'stream';
import { format } from 'date-fns';
import type { Payment, Payout, Group, GroupMember } from '@shared/schema';

interface ReceiptData {
  receiptNumber: string;
  payment: Payment;
  group: Group;
  member: GroupMember;
  lateFee?: number;
}

interface PayoutReceiptData {
  receiptNumber: string;
  payout: Payout;
  group: Group;
  member: GroupMember;
  cycleNumber?: number;
}

export class ReceiptService {
  generateReceiptNumber(): string {
    const year = new Date().getFullYear();
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `RCP-${year}-${timestamp}${random}`;
  }

  generatePayoutReceiptNumber(): string {
    const year = new Date().getFullYear();
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `PYO-${year}-${timestamp}${random}`;
  }

  async generateReceipt(data: ReceiptData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc
        .fontSize(24)
        .text('PAYMENT RECEIPT', { align: 'center' })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Receipt #: ${data.receiptNumber}`, { align: 'center' })
        .text(`Date: ${format(new Date(), 'PPP')}`, { align: 'center' })
        .moveDown(1);

      // Divider line
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke()
        .moveDown(1);

      // Group Information
      doc
        .fontSize(14)
        .text('Group Information', { underline: true })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Group Name: ${data.group.name}`)
        .text(`Payment Frequency: ${data.group.paymentFrequency}`)
        .text(`Hand Amount: $${data.group.handAmount}`)
        .moveDown(1);

      // Member Information
      doc
        .fontSize(14)
        .text('Member Information', { underline: true })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Name: ${data.member.name}`)
        .text(`Email: ${data.member.email || 'N/A'}`)
        .text(`Phone: ${data.member.phone || 'N/A'}`)
        .moveDown(1);

      // Payment Details
      doc
        .fontSize(14)
        .text('Payment Details', { underline: true })
        .moveDown(0.5);

      const paymentAmount = parseFloat(data.payment.amount.toString());
      const lateFee = data.lateFee || parseFloat(data.payment.lateFeeApplied?.toString() || '0');
      const totalAmount = paymentAmount + lateFee;

      doc
        .fontSize(10)
        .text(`Payment Amount: $${paymentAmount.toFixed(2)}`)
        .text(`Payment Method: ${data.payment.paymentMethod || 'N/A'}`)
        .text(`Due Date: ${format(new Date(data.payment.dueDate), 'PPP')}`)
        .text(`Paid Date: ${format(new Date(data.payment.paidDate || new Date()), 'PPP')}`);

      if (lateFee > 0) {
        doc
          .fillColor('red')
          .text(`Late Fee: $${lateFee.toFixed(2)}`)
          .fillColor('black');
      }

      if (data.payment.externalTransactionId) {
        doc.text(`Transaction ID: ${data.payment.externalTransactionId}`);
      }

      if (data.payment.stripePaymentId) {
        doc.text(`Stripe Payment ID: ${data.payment.stripePaymentId}`);
      }

      if (data.payment.paypalTransactionId) {
        doc.text(`PayPal Transaction ID: ${data.payment.paypalTransactionId}`);
      }

      doc.moveDown(1);

      // Total Section
      doc
        .moveTo(350, doc.y)
        .lineTo(545, doc.y)
        .stroke();

      doc
        .fontSize(12)
        .text(`Total Amount: $${totalAmount.toFixed(2)}`, 350, doc.y + 10, { align: 'right' })
        .moveDown(2);

      // Footer
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke()
        .moveDown(0.5);

      doc
        .fontSize(8)
        .fillColor('gray')
        .text('Pardna - Jamaican Savings Circle Management', { align: 'center' })
        .text('This receipt is automatically generated and valid without signature.', { align: 'center' })
        .text(`Generated on ${format(new Date(), 'PPP p')}`, { align: 'center' });

      // Notes section if available
      if (data.payment.notes) {
        doc
          .moveDown(1)
          .fontSize(10)
          .fillColor('black')
          .text('Notes:', { underline: true })
          .fontSize(9)
          .text(data.payment.notes, { align: 'left' });
      }

      doc.end();
    });
  }

  async generatePayoutReceipt(data: PayoutReceiptData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc
        .fontSize(24)
        .fillColor('#2E7D32')
        .text('PAYOUT RECEIPT', { align: 'center' })
        .fillColor('black')
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Receipt #: ${data.receiptNumber}`, { align: 'center' })
        .text(`Date: ${format(new Date(), 'PPP')}`, { align: 'center' })
        .moveDown(1);

      // Divider line
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke()
        .moveDown(1);

      // Group Information
      doc
        .fontSize(14)
        .text('Group Information', { underline: true })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Group Name: ${data.group.name}`)
        .text(`Payment Frequency: ${data.group.paymentFrequency}`)
        .text(`Hand Amount: $${data.group.handAmount}`);
      
      if (data.cycleNumber !== undefined) {
        doc.text(`Cycle Number: ${data.cycleNumber}`);
      }
      
      doc.moveDown(1);

      // Recipient Information
      doc
        .fontSize(14)
        .text('Payout Recipient', { underline: true })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .text(`Name: ${data.member.name}`)
        .text(`Email: ${data.member.email || 'N/A'}`)
        .text(`Phone: ${data.member.phone || 'N/A'}`)
        .moveDown(1);

      // Payout Details
      doc
        .fontSize(14)
        .text('Payout Details', { underline: true })
        .moveDown(0.5);

      const payoutAmount = parseFloat(data.payout.amount.toString());

      doc
        .fontSize(10)
        .text(`Payout Amount: $${payoutAmount.toFixed(2)}`)
        .text(`Scheduled Date: ${format(new Date(data.payout.scheduledDate), 'PPP')}`)
        .text(`Paid Date: ${format(new Date(data.payout.paidDate || new Date()), 'PPP')}`);

      if (data.payout.paymentMethod) {
        doc.text(`Distribution Method: ${data.payout.paymentMethod}`);
      }

      doc.moveDown(1);

      // Total Section
      doc
        .moveTo(350, doc.y)
        .lineTo(545, doc.y)
        .stroke();

      doc
        .fontSize(12)
        .fillColor('#2E7D32')
        .text(`Total Payout: $${payoutAmount.toFixed(2)}`, 350, doc.y + 10, { align: 'right' })
        .fillColor('black')
        .moveDown(2);

      // Confirmation section if confirmed
      if (data.payout.confirmedBy) {
        doc
          .fontSize(10)
          .fillColor('green')
          .text(`✓ Payout confirmed and distributed by banker`, { align: 'center' })
          .fillColor('black')
          .moveDown(0.5);
      }

      // Footer
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke()
        .moveDown(0.5);

      doc
        .fontSize(8)
        .fillColor('gray')
        .text('Pardna - Jamaican Savings Circle Management', { align: 'center' })
        .text('This payout receipt confirms the distribution of funds to the member.', { align: 'center' })
        .text(`Generated on ${format(new Date(), 'PPP p')}`, { align: 'center' });

      // Notes section if available
      if (data.payout.notes) {
        doc
          .moveDown(1)
          .fontSize(10)
          .fillColor('black')
          .text('Notes:', { underline: true })
          .fontSize(9)
          .text(data.payout.notes, { align: 'left' });
      }

      doc.end();
    });
  }
}

export const receiptService = new ReceiptService();
