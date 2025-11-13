import { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, CheckCircle, AlertCircle, DollarSign } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Payment, Group } from '@/../../shared/schema';

// Load Stripe with public key
const stripePromise = import.meta.env.VITE_STRIPE_PUBLIC_KEY 
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
  : null;

interface PaymentFormProps {
  payment: Payment;
  group: Group;
  onSuccess: () => void;
}

function PaymentForm({ payment, group, onSuccess }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success?paymentId=${payment.id}&groupId=${group.id}`,
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message || 'Payment failed');
        toast({
          title: "Payment Failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        // Payment succeeded
        toast({
          title: "Payment Successful",
          description: "Your contribution has been recorded.",
        });
        
        // Update payment status via API
        await apiRequest("PATCH", `/api/payments/${payment.id}`, {
          status: 'paid',
          paidDate: new Date().toISOString(),
          paymentMethod: 'stripe',
        });
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/payments'] });
        queryClient.invalidateQueries({ queryKey: ['/api/groups', group.id, 'payments'] });
        
        onSuccess();
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'An unexpected error occurred');
      toast({
        title: "Error",
        description: error.message || 'Failed to process payment',
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      
      <Button 
        type="submit" 
        disabled={!stripe || isProcessing}
        className="w-full"
        size="lg"
        data-testid="button-submit-payment"
      >
        {isProcessing ? (
          <>Processing...</>
        ) : (
          <>
            <DollarSign className="mr-2 h-4 w-4" />
            Pay ${payment.amount}
          </>
        )}
      </Button>
    </form>
  );
}

export default function SubmitPayment() {
  const [, params] = useRoute('/submit-payment/:paymentId');
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const paymentId = params?.paymentId ? parseInt(params.paymentId) : null;
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  // Fetch payment details
  const { data: payment, isLoading: isLoadingPayment } = useQuery<Payment>({
    queryKey: [`/api/payments/${paymentId}`],
    enabled: !!paymentId,
  });

  // Fetch group details
  const { data: group, isLoading: isLoadingGroup } = useQuery<Group>({
    queryKey: [`/api/groups/${payment?.groupId}`],
    enabled: !!payment?.groupId,
  });

  // Create payment intent mutation
  const createPaymentIntent = useMutation({
    mutationFn: async () => {
      if (!payment) throw new Error('Payment not found');
      
      const data = await apiRequest("POST", "/api/stripe/create-payment-intent", {
        paymentId: payment.id,
        amount: parseFloat(payment.amount.toString()),
        groupId: payment.groupId,
      });
      
      return data;
    },
    onSuccess: (data) => {
      setClientSecret(data.clientSecret);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to initialize payment',
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (payment && !clientSecret) {
      createPaymentIntent.mutate();
    }
  }, [payment]);

  const handlePaymentSuccess = () => {
    navigate(`/group/${group?.id}`);
  };

  if (!stripePromise) {
    return (
      <div className="container max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>Payment System Unavailable</CardTitle>
            <CardDescription>
              Stripe is not configured. Please contact the administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!paymentId) {
    return (
      <div className="container max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>Invalid Payment</CardTitle>
            <CardDescription>
              No payment ID provided.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (isLoadingPayment || isLoadingGroup) {
    return (
      <div className="container max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!payment || !group) {
    return (
      <div className="container max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>Payment Not Found</CardTitle>
            <CardDescription>
              The requested payment could not be found.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (payment.status === 'paid') {
    return (
      <div className="container max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <CardTitle>Payment Already Completed</CardTitle>
            </div>
            <CardDescription>
              This payment of ${payment.amount} for {group.name} has already been processed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => navigate(`/group/${group.id}`)}
              variant="outline"
              className="w-full"
              data-testid="button-back-to-group"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Group
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle>Submit Payment</CardTitle>
          <CardDescription>
            Payment for {group.name} - Cycle {Math.floor((payment.id - 1) / group.totalMembers) + 1}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Payment Details */}
            <div className="rounded-lg border p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Group:</span>
                <span className="font-medium">{group.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount Due:</span>
                <span className="font-medium text-lg">${payment.amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Due Date:</span>
                <span className="font-medium">
                  {new Date(payment.dueDate).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Stripe Payment Form */}
            {clientSecret ? (
              <Elements 
                stripe={stripePromise} 
                options={{ 
                  clientSecret,
                  appearance: {
                    theme: 'stripe',
                    variables: {
                      colorPrimary: '#FCD116', // Jamaican gold
                    },
                  },
                }}
              >
                <PaymentForm 
                  payment={payment} 
                  group={group} 
                  onSuccess={handlePaymentSuccess}
                />
              </Elements>
            ) : (
              <div className="space-y-4">
                <Skeleton className="h-40 w-full" />
                <Button disabled className="w-full" size="lg">
                  <DollarSign className="mr-2 h-4 w-4" />
                  Initializing Payment...
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}