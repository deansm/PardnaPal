import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { Loader2, CheckCircle2 } from "lucide-react";

interface ConfirmPayoutDialogProps {
  payoutId: number;
  memberName: string;
  amount: number;
  scheduledDate: Date;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function ConfirmPayoutDialog({
  payoutId,
  memberName,
  amount,
  scheduledDate,
  open,
  onOpenChange,
  onSuccess,
}: ConfirmPayoutDialogProps) {
  const { toast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState<string>("manual");
  const [notes, setNotes] = useState<string>("");
  const [cycleNumber, setCycleNumber] = useState<string>("");

  const confirmMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/payouts/${payoutId}/confirm`, {
        paymentMethod,
        notes: notes.trim() || undefined,
        cycleNumber: cycleNumber ? parseInt(cycleNumber) : undefined,
      });
    },
    onSuccess: (data: any) => {
      const { emailSent, emailError, hasEmail } = data;
      
      let description = '';
      if (!hasEmail) {
        description = `Payout to ${memberName} confirmed. Member has no email address on file.`;
      } else if (emailSent) {
        description = `Payout to ${memberName} confirmed and receipt sent via email.`;
      } else {
        description = `Payout to ${memberName} confirmed, but receipt email failed to send${emailError ? `: ${emailError}` : ''}.`;
      }
      
      toast({
        title: emailSent || !hasEmail ? "Payout Confirmed" : "Payout Confirmed (Email Warning)",
        description,
        variant: emailSent || !hasEmail ? "default" : "destructive",
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payouts'] });
      onOpenChange(false);
      setPaymentMethod("manual");
      setNotes("");
      setCycleNumber("");
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to confirm payout. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConfirm = () => {
    confirmMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-confirm-payout">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            Confirm Payout Distribution
          </DialogTitle>
          <DialogDescription>
            Confirm that you have distributed the payout to {memberName}. A receipt will be automatically generated and sent via email.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-muted">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-muted-foreground">Member:</span>
                <span className="font-medium" data-testid="text-confirm-member">{memberName}</span>
              </div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-muted-foreground">Amount:</span>
                <span className="font-bold text-lg text-primary" data-testid="text-confirm-amount">
                  ${amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Scheduled Date:</span>
                <span className="text-sm" data-testid="text-confirm-date">
                  {new Date(scheduledDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentMethod">Distribution Method</Label>
            <Select
              value={paymentMethod}
              onValueChange={setPaymentMethod}
            >
              <SelectTrigger id="paymentMethod" data-testid="select-payment-method">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Cash/Manual</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="mobile_money">Mobile Money</SelectItem>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cycleNumber">Cycle Number (Optional)</Label>
            <Input
              id="cycleNumber"
              type="number"
              placeholder="e.g., 1, 2, 3..."
              value={cycleNumber}
              onChange={(e) => setCycleNumber(e.target.value)}
              data-testid="input-cycle-number"
            />
            <p className="text-xs text-muted-foreground">
              Which round or cycle of the group is this payout for?
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this payout distribution..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              data-testid="textarea-notes"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirmMutation.isPending}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={confirmMutation.isPending}
            data-testid="button-confirm-payout"
          >
            {confirmMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Confirming...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Confirm Distribution
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
