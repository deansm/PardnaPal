import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Shield, DollarSign, TrendingUp, FileText, CheckCircle2, Clock, XCircle } from "lucide-react";
import { format } from "date-fns";

interface InsuranceFund {
  id: number;
  groupId: number;
  contributionPercentage: string;
  totalFund: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface InsuranceContribution {
  id: number;
  fundId: number;
  userId: string;
  amount: string;
  contributedAt: string;
  notes?: string;
}

interface InsuranceClaim {
  id: number;
  fundId: number;
  claimedBy: string;
  amount: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "paid";
  evidenceUrl?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

interface InsuranceFundProps {
  groupId: number;
  isCreator?: boolean;
  currentUserId?: string;
  className?: string;
}

export default function InsuranceFund({ groupId, isCreator = false, currentUserId, className = "" }: InsuranceFundProps) {
  const { toast } = useToast();
  const [showSetupDialog, setShowSetupDialog] = useState(false);
  const [showContributeDialog, setShowContributeDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [contributionPercentage, setContributionPercentage] = useState("5");
  const [contributionAmount, setContributionAmount] = useState("");
  const [contributionNotes, setContributionNotes] = useState("");
  const [claimAmount, setClaimAmount] = useState("");
  const [claimReason, setClaimReason] = useState("");
  const [claimEvidence, setClaimEvidence] = useState("");

  const { data: fund, isLoading: fundLoading } = useQuery<InsuranceFund>({
    queryKey: ["/api/groups", groupId, "insurance-fund"],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}/insurance-fund`, {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error('Failed to fetch insurance fund');
      }
      return response.json();
    },
  });

  const { data: contributions = [], isLoading: contributionsLoading } = useQuery<InsuranceContribution[]>({
    queryKey: ["/api/insurance-funds", fund?.id, "contributions"],
    queryFn: async () => {
      if (!fund) return [];
      const response = await fetch(`/api/insurance-funds/${fund.id}/contributions`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch contributions');
      return response.json();
    },
    enabled: !!fund,
  });

  const { data: claims = [], isLoading: claimsLoading } = useQuery<InsuranceClaim[]>({
    queryKey: ["/api/insurance-funds", fund?.id, "claims"],
    queryFn: async () => {
      if (!fund) return [];
      const response = await fetch(`/api/insurance-funds/${fund.id}/claims`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch claims');
      return response.json();
    },
    enabled: !!fund,
  });

  const setupFundMutation = useMutation({
    mutationFn: async (data: { contributionPercentage: string }) => {
      return await apiRequest("POST", `/api/groups/${groupId}/insurance-fund`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "insurance-fund"] });
      toast({
        title: "Fund created",
        description: "Insurance fund has been set up successfully.",
      });
      setShowSetupDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create fund. Please try again.",
        variant: "destructive",
      });
    },
  });

  const contributeMutation = useMutation({
    mutationFn: async (data: { amount: string; notes?: string }) => {
      if (!fund) throw new Error("No fund found");
      return await apiRequest("POST", `/api/insurance-funds/${fund.id}/contributions`, data);
    },
    onSuccess: () => {
      if (fund) {
        queryClient.invalidateQueries({ queryKey: ["/api/insurance-funds", fund.id, "contributions"] });
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "insurance-fund"] });
      }
      toast({
        title: "Contribution added",
        description: "Your contribution has been recorded.",
      });
      setContributionAmount("");
      setContributionNotes("");
      setShowContributeDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add contribution. Please try again.",
        variant: "destructive",
      });
    },
  });

  const submitClaimMutation = useMutation({
    mutationFn: async (data: { amount: string; reason: string; evidenceUrl?: string }) => {
      if (!fund) throw new Error("No fund found");
      return await apiRequest("POST", `/api/insurance-funds/${fund.id}/claims`, data);
    },
    onSuccess: () => {
      if (fund) {
        queryClient.invalidateQueries({ queryKey: ["/api/insurance-funds", fund.id, "claims"] });
      }
      toast({
        title: "Claim submitted",
        description: "Your claim has been submitted for review.",
      });
      setClaimAmount("");
      setClaimReason("");
      setClaimEvidence("");
      setShowClaimDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit claim. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSetupFund = () => {
    const percentage = parseFloat(contributionPercentage);
    if (isNaN(percentage) || percentage <= 0 || percentage > 100) {
      toast({
        title: "Error",
        description: "Please enter a valid percentage (1-100)",
        variant: "destructive",
      });
      return;
    }
    setupFundMutation.mutate({ contributionPercentage });
  };

  const handleContribute = () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }
    contributeMutation.mutate({
      amount: contributionAmount,
      notes: contributionNotes.trim() || undefined,
    });
  };

  const handleSubmitClaim = () => {
    const amount = parseFloat(claimAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid claim amount",
        variant: "destructive",
      });
      return;
    }
    if (!claimReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for the claim",
        variant: "destructive",
      });
      return;
    }
    submitClaimMutation.mutate({
      amount: claimAmount,
      reason: claimReason.trim(),
      evidenceUrl: claimEvidence.trim() || undefined,
    });
  };

  const getClaimStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-[hsl(145,100%,35%)] text-white gap-1" data-testid={`badge-claim-approved`}>
            <CheckCircle2 className="h-3 w-3" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive" className="gap-1" data-testid={`badge-claim-rejected`}>
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        );
      case "paid":
        return (
          <Badge className="bg-[hsl(180,100%,35%)] text-white gap-1" data-testid={`badge-claim-paid`}>
            <DollarSign className="h-3 w-3" />
            Paid
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="gap-1" data-testid={`badge-claim-pending`}>
            <Clock className="h-3 w-3" />
            Pending
          </Badge>
        );
    }
  };

  if (fundLoading) {
    return (
      <Card className={className} data-testid="card-insurance-loading">
        <CardHeader>
          <div className="h-6 w-48 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  if (!fund) {
    return (
      <Card className={className} data-testid="card-insurance-setup">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2" data-testid="title-insurance">
            <Shield className="h-5 w-5" />
            Insurance / Guarantee Fund
          </CardTitle>
          <CardDescription data-testid="description-insurance">
            Protect your group against payment defaults
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert data-testid="alert-no-fund">
            <Shield className="h-4 w-4" />
            <AlertDescription>
              This group doesn't have an insurance fund set up yet.
              {isCreator && " As the creator, you can set one up now."}
            </AlertDescription>
          </Alert>

          {isCreator && (
            <Dialog open={showSetupDialog} onOpenChange={setShowSetupDialog}>
              <DialogTrigger asChild>
                <Button className="w-full gap-2" data-testid="button-setup-fund">
                  <Shield className="h-4 w-4" />
                  Set Up Insurance Fund
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="dialog-setup">
                <DialogHeader>
                  <DialogTitle data-testid="title-setup">Set Up Insurance Fund</DialogTitle>
                  <DialogDescription data-testid="description-setup">
                    Configure percentage-based contributions to protect against defaults
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="percentage" data-testid="label-percentage">
                      Contribution Percentage
                    </Label>
                    <div className="flex items-center gap-2">
                      <input
                        id="percentage"
                        type="number"
                        min="1"
                        max="100"
                        step="0.5"
                        value={contributionPercentage}
                        onChange={(e) => setContributionPercentage(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="input-percentage"
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Each member contributes this percentage of their pardner amount to the fund
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleSetupFund}
                      disabled={setupFundMutation.isPending}
                      className="flex-1"
                      data-testid="button-create-fund"
                    >
                      {setupFundMutation.isPending ? "Creating..." : "Create Fund"}
                    </Button>
                    <Button
                      onClick={() => setShowSetupDialog(false)}
                      variant="outline"
                      data-testid="button-cancel-setup"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardContent>
      </Card>
    );
  }

  const myContributions = contributions.filter(c => c.userId === currentUserId);
  const myTotalContributed = myContributions.reduce((sum, c) => sum + parseFloat(c.amount), 0);
  const myClaims = claims.filter(c => c.claimedBy === currentUserId);

  return (
    <Card className={className} data-testid="card-insurance">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg flex items-center gap-2" data-testid="title-fund">
            <Shield className="h-5 w-5" />
            Insurance Fund
          </CardTitle>
          <CardDescription data-testid="description-fund">
            {fund.contributionPercentage}% contribution per payment
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Badge 
            className={fund.isActive ? "bg-[hsl(145,100%,35%)] text-white" : "bg-muted text-muted-foreground"} 
            data-testid="badge-fund-status"
          >
            {fund.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3" data-testid="tabs-insurance">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="contributions" data-testid="tab-contributions">Contributions</TabsTrigger>
            <TabsTrigger value="claims" data-testid="tab-claims">Claims</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4" data-testid="content-overview">
            {/* Fund Summary */}
            <div className="grid grid-cols-2 gap-4">
              <Card data-testid="card-total-fund">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs">Total Fund</CardDescription>
                  <CardTitle className="text-2xl font-bold" data-testid="text-total-fund">
                    ${parseFloat(fund.totalFund).toFixed(2)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    <TrendingUp className="h-3 w-3 inline mr-1" />
                    {contributions.length} contributions
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-my-contribution">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs">My Contribution</CardDescription>
                  <CardTitle className="text-2xl font-bold" data-testid="text-my-contribution">
                    ${myTotalContributed.toFixed(2)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    <DollarSign className="h-3 w-3 inline mr-1" />
                    {myContributions.length} payments
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2">
              <Dialog open={showContributeDialog} onOpenChange={setShowContributeDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full gap-2" data-testid="button-contribute">
                    <DollarSign className="h-4 w-4" />
                    Contribute
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="dialog-contribute">
                  <DialogHeader>
                    <DialogTitle data-testid="title-contribute">Make Contribution</DialogTitle>
                    <DialogDescription data-testid="description-contribute">
                      Add funds to the insurance pool
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount" data-testid="label-amount">Amount ($)</Label>
                      <input
                        id="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="0.00"
                        value={contributionAmount}
                        onChange={(e) => setContributionAmount(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="input-amount"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="notes" data-testid="label-contrib-notes">Notes (Optional)</Label>
                      <Textarea
                        id="notes"
                        placeholder="Add any notes..."
                        value={contributionNotes}
                        onChange={(e) => setContributionNotes(e.target.value)}
                        rows={3}
                        data-testid="textarea-contrib-notes"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleContribute}
                        disabled={contributeMutation.isPending}
                        className="flex-1"
                        data-testid="button-submit-contribution"
                      >
                        {contributeMutation.isPending ? "Adding..." : "Add Contribution"}
                      </Button>
                      <Button
                        onClick={() => setShowContributeDialog(false)}
                        variant="outline"
                        data-testid="button-cancel-contribute"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={showClaimDialog} onOpenChange={setShowClaimDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full gap-2" data-testid="button-claim">
                    <FileText className="h-4 w-4" />
                    Submit Claim
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="dialog-claim">
                  <DialogHeader>
                    <DialogTitle data-testid="title-claim">Submit Insurance Claim</DialogTitle>
                    <DialogDescription data-testid="description-claim">
                      Request coverage for a payment default
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="claimAmount" data-testid="label-claim-amount">Claim Amount ($)</Label>
                      <input
                        id="claimAmount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="0.00"
                        value={claimAmount}
                        onChange={(e) => setClaimAmount(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="input-claim-amount"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reason" data-testid="label-claim-reason">Reason *</Label>
                      <Textarea
                        id="reason"
                        placeholder="Explain why you're filing this claim..."
                        value={claimReason}
                        onChange={(e) => setClaimReason(e.target.value)}
                        rows={4}
                        data-testid="textarea-claim-reason"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="evidence" data-testid="label-claim-evidence">Evidence URL (Optional)</Label>
                      <input
                        id="evidence"
                        type="url"
                        placeholder="https://example.com/evidence.pdf"
                        value={claimEvidence}
                        onChange={(e) => setClaimEvidence(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="input-claim-evidence"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleSubmitClaim}
                        disabled={submitClaimMutation.isPending}
                        className="flex-1"
                        variant="destructive"
                        data-testid="button-submit-claim"
                      >
                        {submitClaimMutation.isPending ? "Submitting..." : "Submit Claim"}
                      </Button>
                      <Button
                        onClick={() => setShowClaimDialog(false)}
                        variant="outline"
                        data-testid="button-cancel-claim"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </TabsContent>

          <TabsContent value="contributions" className="space-y-3" data-testid="content-contributions">
            {contributionsLoading ? (
              <div className="h-32 bg-muted animate-pulse rounded" />
            ) : contributions.length === 0 ? (
              <Alert data-testid="alert-no-contributions">
                <DollarSign className="h-4 w-4" />
                <AlertDescription>
                  No contributions yet. Be the first to contribute!
                </AlertDescription>
              </Alert>
            ) : (
              contributions.map((contribution) => (
                <div
                  key={contribution.id}
                  className="border rounded-lg p-3 flex items-center justify-between"
                  data-testid={`contribution-item-${contribution.id}`}
                >
                  <div>
                    <p className="font-medium" data-testid={`text-contrib-amount-${contribution.id}`}>
                      ${parseFloat(contribution.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`text-contrib-date-${contribution.id}`}>
                      {format(new Date(contribution.contributedAt), "MMM d, yyyy")}
                    </p>
                    {contribution.notes && (
                      <p className="text-xs text-muted-foreground mt-1" data-testid={`text-contrib-notes-${contribution.id}`}>
                        {contribution.notes}
                      </p>
                    )}
                  </div>
                  {contribution.userId === currentUserId && (
                    <Badge variant="secondary" data-testid={`badge-my-contrib-${contribution.id}`}>You</Badge>
                  )}
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="claims" className="space-y-3" data-testid="content-claims">
            {claimsLoading ? (
              <div className="h-32 bg-muted animate-pulse rounded" />
            ) : claims.length === 0 ? (
              <Alert data-testid="alert-no-claims">
                <FileText className="h-4 w-4" />
                <AlertDescription>
                  No claims have been filed yet.
                </AlertDescription>
              </Alert>
            ) : (
              claims.map((claim) => (
                <div
                  key={claim.id}
                  className="border rounded-lg p-4 space-y-2"
                  data-testid={`claim-item-${claim.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium" data-testid={`text-claim-amount-${claim.id}`}>
                        ${parseFloat(claim.amount).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground" data-testid={`text-claim-date-${claim.id}`}>
                        {format(new Date(claim.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                    {getClaimStatusBadge(claim.status)}
                  </div>
                  <p className="text-sm" data-testid={`text-claim-reason-${claim.id}`}>
                    <strong>Reason:</strong> {claim.reason}
                  </p>
                  {claim.evidenceUrl && (
                    <a
                      href={claim.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                      data-testid={`link-claim-evidence-${claim.id}`}
                    >
                      View Evidence →
                    </a>
                  )}
                  {claim.rejectionReason && (
                    <Alert variant="destructive" data-testid={`alert-claim-rejection-${claim.id}`}>
                      <AlertDescription className="text-xs">
                        <strong>Rejection Reason:</strong> {claim.rejectionReason}
                      </AlertDescription>
                    </Alert>
                  )}
                  {claim.claimedBy === currentUserId && (
                    <Badge variant="secondary" data-testid={`badge-my-claim-${claim.id}`}>Your Claim</Badge>
                  )}
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
