import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CreditCard, Wallet, DollarSign, Building2, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { SiPaypal, SiVenmo, SiCashapp, SiZelle } from 'react-icons/si';

export type PaymentMethodType = 'stripe' | 'manual';

interface PaymentMethod {
  id: PaymentMethodType;
  name: string;
  description: string;
  icon: React.ReactNode;
  enabled: boolean;
  processingFee?: string;
  badge?: string;
}

const paymentMethods: PaymentMethod[] = [
  {
    id: 'stripe',
    name: 'Credit/Debit Card',
    description: 'Pay securely with Stripe',
    icon: <CreditCard className="h-5 w-5" />,
    enabled: true,
    processingFee: '2.9% + $0.30',
    badge: 'Instant',
  },
  {
    id: 'manual',
    name: 'Cash/Other',
    description: 'Pay in cash or other method',
    icon: <DollarSign className="h-5 w-5" />,
    enabled: true,
    processingFee: 'Free',
    badge: 'Manual Confirm',
  },
];

interface PaymentMethodSelectorProps {
  selectedMethod?: PaymentMethodType;
  onSelectMethod: (method: PaymentMethodType) => void;
  amount: number;
}

export default function PaymentMethodSelector({ selectedMethod, onSelectMethod, amount }: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold" data-testid="text-select-payment-method">Select Payment Method</h3>
        <p className="text-sm text-muted-foreground">
          Choose how you'd like to make your payment of ${amount}
        </p>
      </div>

      <div className="grid gap-3">
        {paymentMethods.map((method) => (
          <Card
            key={method.id}
            className={`cursor-pointer transition-all ${
              selectedMethod === method.id
                ? 'border-primary bg-primary/5 shadow-sm'
                : 'hover-elevate active-elevate-2'
            } ${!method.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => method.enabled && onSelectMethod(method.id)}
            data-testid={`card-payment-method-${method.id}`}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center h-12 w-12 rounded-full ${
                  selectedMethod === method.id ? 'bg-primary/20' : 'bg-muted'
                }`}>
                  {method.icon}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-sm" data-testid={`text-method-name-${method.id}`}>
                      {method.name}
                    </h4>
                    {method.badge && (
                      <Badge variant="secondary" className="text-xs">
                        {method.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{method.description}</p>
                  {method.processingFee && (
                    <p className="text-xs text-muted-foreground">
                      Processing fee: {method.processingFee}
                    </p>
                  )}
                </div>

                {selectedMethod === method.id && (
                  <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" data-testid={`icon-selected-${method.id}`} />
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedMethod === 'manual' && (
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <AlertCircle className="h-4 w-4 text-blue-500" />
          <AlertDescription className="text-sm">
            <strong>Manual Confirmation Required:</strong> After making your payment, the group banker will need to confirm receipt before your payment is marked as complete.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
