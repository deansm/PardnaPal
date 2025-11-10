import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, X, Calculator } from "lucide-react";
import ContributionCalculator from "@/components/ContributionCalculator";
import type { Group, Invitation } from "@shared/schema";

interface AcceptInvitationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: number;
  invitationId: number;
  onAccept: () => void;
  onDecline: () => void;
  isAccepting: boolean;
  isDeclining: boolean;
}

export default function AcceptInvitationDialog({
  open,
  onOpenChange,
  groupId,
  invitationId,
  onAccept,
  onDecline,
  isAccepting,
  isDeclining,
}: AcceptInvitationDialogProps) {
  const [agreementAccepted, setAgreementAccepted] = useState(false);

  const { data: group, isLoading: isLoadingGroup } = useQuery<Group>({
    queryKey: [`/api/invitations/${invitationId}/group`],
    enabled: open,
  });

  const { data: invitation, isLoading: isLoadingInvitation } = useQuery<Invitation>({
    queryKey: [`/api/invitations/${invitationId}`],
    enabled: open,
  });

  const isLoading = isLoadingGroup || isLoadingInvitation;

  const handleAccept = () => {
    if (!agreementAccepted) return;
    onAccept();
    setAgreementAccepted(false);
  };

  const handleDecline = () => {
    onDecline();
    setAgreementAccepted(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setAgreementAccepted(false);
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid={`dialog-accept-invitation-${invitationId}`}>
        <DialogHeader>
          <DialogTitle>Accept Invitation & Agreement</DialogTitle>
          <DialogDescription>
            Please review and accept the group agreement to join this pardner
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : group ? (
          <div className="space-y-6">
            <Tabs defaultValue="agreement" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="agreement" data-testid="tab-agreement">
                  Agreement
                </TabsTrigger>
                <TabsTrigger value="calculator" data-testid="tab-calculator">
                  <Calculator className="h-4 w-4 mr-2" />
                  Financial Breakdown
                </TabsTrigger>
              </TabsList>

              <TabsContent value="agreement" className="space-y-4 mt-4">
                <div className="p-6 bg-muted rounded-lg space-y-4 max-h-96 overflow-y-auto">
              <h3 className="font-semibold text-lg">Pardner Group Agreement</h3>

              <div className="space-y-3 text-sm">
                <p>
                  <strong>Group Name:</strong> {group.name}
                </p>

                <div className="space-y-2">
                  <p className="font-semibold">Terms and Conditions:</p>
                  <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                    <li>
                      <strong>Contribution Commitment:</strong> I agree to contribute ${group.handAmount}{" "}
                      {group.paymentFrequency} for the duration of this pardner group ({group.totalMembers} total members).
                    </li>
                    <li>
                      <strong>Payment Timing:</strong> Contributions must be made on or before the scheduled payment date. 
                      Late payments may result in penalties or removal from the group.
                    </li>
                    <li>
                      <strong>Payout Distribution:</strong> Payouts will be distributed using the{" "}
                      {group.payoutMethod === "fixed"
                        ? "Fixed Rotation"
                        : group.payoutMethod === "random"
                        ? "Random Draw"
                        : "Bidding"}{" "}
                      method as agreed upon by all members.
                    </li>
                    <li>
                      <strong>Trust and Integrity:</strong> I understand that this pardner is based on trust and mutual accountability. 
                      I commit to honoring my financial obligations to all group members.
                    </li>
                    <li>
                      <strong>Banker Role:</strong>{" "}
                      {group.rotateBanker
                        ? "The banker role will rotate among members each cycle. Each banker is responsible for collecting payments and distributing payouts during their term."
                        : "The group creator serves as the banker, responsible for collecting payments and distributing payouts throughout the pardner cycle."}
                    </li>
                    <li>
                      <strong>Withdrawal Policy:</strong> Members who withdraw before completing the full cycle forfeit their right to receive a payout 
                      and may be held liable for any disruptions caused to other members.
                    </li>
                    <li>
                      <strong>Dispute Resolution:</strong> Any disputes will be resolved through discussion among group members. 
                      The banker's decision is final in case of unresolved conflicts.
                    </li>
                    <li>
                      <strong>Data and Privacy:</strong> I consent to my payment and participation data being tracked within this platform 
                      to maintain transparency and trust among group members.
                    </li>
                  </ol>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    By accepting this agreement, you acknowledge that you have read, understood, and agree to be bound by these terms. 
                    This digital agreement is legally binding and serves as your commitment to participate in good faith.
                  </p>
                </div>
              </div>
            </div>
              </TabsContent>

              <TabsContent value="calculator" className="mt-4">
                <ContributionCalculator 
                  group={group} 
                  position={invitation?.position ?? undefined}
                />
              </TabsContent>
            </Tabs>

            <div className="flex items-start space-x-3 p-4 border rounded-lg">
              <Switch
                id={`agreement-${invitationId}`}
                checked={agreementAccepted}
                onCheckedChange={setAgreementAccepted}
                data-testid={`switch-agreement-${invitationId}`}
              />
              <div className="space-y-1">
                <Label htmlFor={`agreement-${invitationId}`} className="text-sm font-medium leading-none cursor-pointer">
                  I accept the terms and conditions
                </Label>
                <p className="text-xs text-muted-foreground">
                  You must accept the agreement to join this pardner group
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={handleAccept}
                disabled={!agreementAccepted || isAccepting || isDeclining}
                className="w-full gap-2"
                data-testid={`button-confirm-accept-${invitationId}`}
              >
                <Check className="h-4 w-4" />
                {isAccepting ? "Accepting..." : "Accept & Join Group"}
              </Button>
              <Button
                variant="outline"
                onClick={handleDecline}
                disabled={isAccepting || isDeclining}
                className="w-full gap-2"
                data-testid={`button-confirm-decline-${invitationId}`}
              >
                <X className="h-4 w-4" />
                {isDeclining ? "Declining..." : "Decline"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Failed to load group details
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
