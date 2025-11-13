import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle, Clock, XCircle, DollarSign, User, Calendar } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { Payment, GroupMember } from "@shared/schema";

interface BankerPaymentConfirmationProps {
  groupId: number;
  groupName: string;
  isCreator: boolean;
  members: GroupMember[];
}

export default function BankerPaymentConfirmation({ 
  groupId, 
  groupName,
  isCreator,
  members
}: BankerPaymentConfirmationProps) {
  const { toast } = useToast();
  const [confirmDialog, setConfirmDialog] = useState<{ payment: Payment | null; action: 'confirm' | 'reject' }>({
    payment: null,
    action: 'confirm'
  });

  // Fetch pending payments that need banker confirmation
  const { data: payments = [], isLoading } = useQuery<Payment[]>({
    queryKey: ['/api/groups', groupId, 'payments', 'pending-confirmation'],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}/payments?status=paid&confirmed=false`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch payments');
      return response.json();
    },
    enabled: isCreator,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Mutation to confirm payment
  const confirmPayment = useMutation({
    mutationFn: async (paymentId: number) => {
      return apiRequest("PATCH", `/api/payments/${paymentId}/confirm`, {
        confirmed: true,
        confirmedDate: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups', groupId, 'payments'] });
      toast({
        title: "Payment Confirmed",
        description: "The payment has been successfully confirmed.",
      });
      setConfirmDialog({ payment: null, action: 'confirm' });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to confirm payment",
        variant: "destructive",
      });
    },
  });

  // Mutation to reject payment
  const rejectPayment = useMutation({
    mutationFn: async (paymentId: number) => {
      return apiRequest("PATCH", `/api/payments/${paymentId}/confirm`, {
        confirmed: false,
        status: 'pending',
        notes: 'Payment rejected by banker',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups', groupId, 'payments'] });
      toast({
        title: "Payment Rejected",
        description: "The payment has been marked as unconfirmed.",
      });
      setConfirmDialog({ payment: null, action: 'confirm' });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reject payment",
        variant: "destructive",
      });
    },
  });

  if (!isCreator) {
    return null;
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (payments.length === 0) {
    return null;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Banker Confirmations</span>
            <Badge variant="secondary" data-testid="badge-pending-count">
              {payments.length} Pending
            </Badge>
          </CardTitle>
          <CardDescription>
            Review and confirm member payments received for {groupName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {payments.map((payment) => {
              const member = members.find(m => m.id === payment.memberId);
              
              return (
                <div
                  key={payment.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg gap-4"
                  data-testid={`payment-confirmation-${payment.id}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{member?.name || 'Unknown Member'}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        <span>${payment.amount}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>Paid {payment.paidDate ? format(new Date(payment.paidDate), 'MMM dd, yyyy') : 'Unknown'}</span>
                      </div>
                    </div>
                    {payment.paymentMethod && (
                      <Badge variant="outline" className="text-xs">
                        {payment.paymentMethod}
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmDialog({ payment, action: 'reject' })}
                      data-testid={`button-reject-${payment.id}`}
                    >
                      <XCircle className="mr-1 h-3 w-3" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setConfirmDialog({ payment, action: 'confirm' })}
                      data-testid={`button-confirm-${payment.id}`}
                    >
                      <CheckCircle className="mr-1 h-3 w-3" />
                      Confirm
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog 
        open={!!confirmDialog.payment} 
        onOpenChange={() => setConfirmDialog({ payment: null, action: 'confirm' })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmDialog.action === 'confirm' ? 'Confirm Payment' : 'Reject Payment'}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.action === 'confirm'
                ? 'Are you sure you want to confirm this payment has been received?'
                : 'Are you sure you want to reject this payment? The member will need to resubmit.'
              }
            </DialogDescription>
          </DialogHeader>
          {confirmDialog.payment && (
            <div className="py-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Member:</span>
                  <span className="font-medium">
                    {members.find(m => m.id === confirmDialog.payment?.memberId)?.name || 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount:</span>
                  <span className="font-medium">${confirmDialog.payment.amount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Method:</span>
                  <span className="font-medium">{confirmDialog.payment.paymentMethod || 'Unknown'}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ payment: null, action: 'confirm' })}
            >
              Cancel
            </Button>
            <Button
              variant={confirmDialog.action === 'confirm' ? 'default' : 'destructive'}
              onClick={() => {
                if (confirmDialog.payment) {
                  if (confirmDialog.action === 'confirm') {
                    confirmPayment.mutate(confirmDialog.payment.id);
                  } else {
                    rejectPayment.mutate(confirmDialog.payment.id);
                  }
                }
              }}
              disabled={confirmPayment.isPending || rejectPayment.isPending}
            >
              {confirmDialog.action === 'confirm' ? 'Confirm Payment' : 'Reject Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}