import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Info, Copy, CheckCircle2, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { PaymentMethodType } from './PaymentMethodSelector';

interface ManualPaymentInstructionsProps {
  method: PaymentMethodType;
  amount: number;
  groupName: string;
  bankerInfo: {
    name: string;
    venmoHandle?: string;
    cashAppHandle?: string;
    zelleEmail?: string;
    bankAccountInfo?: string;
  };
  onSubmit: (data: { transactionId: string; notes: string; proofOfPayment?: File }) => void;
  isSubmitting?: boolean;
}

const paymentInstructions: Record<string, { title: string; steps: string[]; infoField: keyof ManualPaymentInstructionsProps['bankerInfo'] }> = {
  venmo: {
    title: 'Pay via Venmo',
    infoField: 'venmoHandle',
    steps: [
      'Open your Venmo app',
      'Send payment to the banker\'s Venmo handle shown below',
      'Include your group name in the payment note',
      'Enter the transaction ID below after sending',
    ],
  },
  cashapp: {
    title: 'Pay via Cash App',
    infoField: 'cashAppHandle',
    steps: [
      'Open your Cash App',
      'Send payment to the banker\'s Cash App handle shown below',
      'Include your group name in the payment note',
      'Enter the transaction ID below after sending',
    ],
  },
  zelle: {
    title: 'Pay via Zelle',
    infoField: 'zelleEmail',
    steps: [
      'Open your bank\'s Zelle feature',
      'Send payment to the banker\'s email shown below',
      'Include your group name in the payment note',
      'Enter the transaction ID/confirmation number below',
    ],
  },
  bank_transfer: {
    title: 'Bank Transfer',
    infoField: 'bankAccountInfo',
    steps: [
      'Initiate a bank transfer from your account',
      'Use the account information shown below',
      'Include your group name in the transfer memo',
      'Enter the transaction reference number below',
    ],
  },
  manual: {
    title: 'Manual Payment',
    infoField: 'name',
    steps: [
      'Arrange payment with the banker directly',
      'Complete the payment in person or via agreed method',
      'Get a receipt or confirmation from the banker',
      'Enter details below for record keeping',
    ],
  },
};

export default function ManualPaymentInstructions({
  method,
  amount,
  groupName,
  bankerInfo,
  onSubmit,
  isSubmitting = false,
}: ManualPaymentInstructionsProps) {
  const { toast } = useToast();
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [proofOfPayment, setProofOfPayment] = useState<File | undefined>();

  const instructions = paymentInstructions[method];
  const paymentInfo = bankerInfo[instructions.infoField];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Information copied to clipboard",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter a transaction ID or reference number",
        variant: "destructive",
      });
      return;
    }
    onSubmit({ transactionId, notes, proofOfPayment });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{instructions.title}</CardTitle>
          <CardDescription>
            Follow these steps to complete your ${amount} payment for {groupName}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <h4 className="font-semibold text-sm">Instructions:</h4>
            <ol className="space-y-2">
              {instructions.steps.map((step, index) => (
                <li key={index} className="flex gap-3 text-sm">
                  <Badge variant="outline" className="h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0">
                    {index + 1}
                  </Badge>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {paymentInfo && (
            <Alert className="bg-primary/5 border-primary/20">
              <Info className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <p className="font-semibold text-sm mb-1">Payment Information:</p>
                      <p className="font-mono text-sm" data-testid={`text-payment-info-${method}`}>
                        {paymentInfo}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(paymentInfo)}
                      data-testid="button-copy-payment-info"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Banker: {bankerInfo.name}
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Confirm Payment</CardTitle>
          <CardDescription>
            After completing the payment, enter the details below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transactionId">
                Transaction ID / Reference Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="transactionId"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="Enter transaction ID"
                required
                data-testid="input-transaction-id"
              />
              <p className="text-xs text-muted-foreground">
                This helps track your payment. Required for record keeping.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any relevant details about this payment..."
                rows={3}
                data-testid="input-payment-notes"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isSubmitting || !transactionId.trim()}
              data-testid="button-confirm-payment"
            >
              {isSubmitting ? (
                <>Submitting...</>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Confirm Payment Sent
                </>
              )}
            </Button>

            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Your payment will be marked as "pending confirmation" until the group banker verifies receipt. 
                You'll receive a notification once it's confirmed.
              </AlertDescription>
            </Alert>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
