import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRight, ArrowLeft, Check, AlertCircle, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function CreateGroup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    memberCount: "",
    contributionAmount: "",
    frequency: "",
    startDate: "",
    endDate: "",
    payoutMethod: "fixed",
    rotateBanker: false,
  });

  // Query user's groups to check against limit
  const { data: userGroups } = useQuery({
    queryKey: ["/api/groups"],
  });

  // Default to 3 for beta users, or unlimited (Infinity) if groupCreationLimit is not set
  // This prevents blocking users who don't have the field yet
  const groupCreationLimit = user?.groupCreationLimit ?? Infinity;
  const currentGroupCount = (userGroups as any)?.length || 0;
  const hasReachedLimit = groupCreationLimit !== Infinity && currentGroupCount >= groupCreationLimit;
  const isNearLimit = groupCreationLimit !== Infinity && groupCreationLimit > 0 && currentGroupCount >= groupCreationLimit - 1;

  const createGroupMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const groupData = {
        name: data.name,
        description: data.description || null,
        handAmount: data.contributionAmount,
        paymentFrequency: data.frequency,
        totalMembers: parseInt(data.memberCount),
        startDate: new Date(data.startDate).toISOString(),
        endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
        payoutMethod: data.payoutMethod,
        rotateBanker: data.rotateBanker,
        status: 'active',
      };
      return await apiRequest('POST', '/api/groups', groupData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Success!",
        description: "Your pardna group has been created.",
      });
      setLocation("/dashboard");
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create group. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData({ ...formData, [field]: value });
    console.log(`${field} updated:`, value);
    
    const criticalFields = ['name', 'memberCount', 'contributionAmount', 'frequency', 'startDate', 'payoutMethod', 'rotateBanker'];
    if (criticalFields.includes(field) && agreementAccepted) {
      setAgreementAccepted(false);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.name || !formData.memberCount) {
        toast({
          title: "Missing Information",
          description: "Please fill in the group name and member count.",
          variant: "destructive",
        });
        return;
      }
    }
    
    if (step === 2) {
      if (!formData.contributionAmount || !formData.frequency || !formData.startDate) {
        toast({
          title: "Missing Information",
          description: "Please fill in all payment configuration fields.",
          variant: "destructive",
        });
        return;
      }
    }
    
    console.log("Next step", step + 1);
    setStep(step + 1);
  };

  const handleBack = () => {
    console.log("Previous step", step - 1);
    setAgreementAccepted(false);
    setStep(step - 1);
  };

  const handleSubmit = () => {
    // Check group creation limit
    if (hasReachedLimit) {
      toast({
        title: "Group Creation Limit Reached",
        description: `You've reached your limit of ${groupCreationLimit} groups. Upgrade to create more.`,
        variant: "destructive",
      });
      return;
    }

    const trimmedName = formData.name.trim();
    if (!trimmedName || !formData.memberCount || !formData.contributionAmount || !formData.frequency || !formData.startDate) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields before submitting.",
        variant: "destructive",
      });
      return;
    }
    
    const startDate = new Date(formData.startDate);
    if (isNaN(startDate.getTime())) {
      toast({
        title: "Invalid Date",
        description: "Please enter a valid start date.",
        variant: "destructive",
      });
      return;
    }
    
    if (formData.endDate) {
      const endDate = new Date(formData.endDate);
      if (isNaN(endDate.getTime())) {
        toast({
          title: "Invalid Date",
          description: "Please enter a valid end date.",
          variant: "destructive",
        });
        return;
      }
      
      if (endDate <= startDate) {
        toast({
          title: "Invalid Date Range",
          description: "End date must be after start date.",
          variant: "destructive",
        });
        return;
      }
    }
    
    if (!agreementAccepted) {
      toast({
        title: "Agreement Required",
        description: "You must accept the terms and conditions to create a group.",
        variant: "destructive",
      });
      return;
    }
    
    console.log("Creating group:", formData);
    createGroupMutation.mutate(formData);
  };

  const steps = [
    { number: 1, title: "Basic Info" },
    { number: 2, title: "Payment Details" },
    { number: 3, title: "Review" },
    { number: 4, title: "Agreement" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold font-accent" data-testid="text-create-group-title">
              Create New Pardna Group
            </h1>
            <p className="text-muted-foreground">
              Set up your savings circle in a few simple steps
            </p>
          </div>

          {hasReachedLimit && (
            <Alert variant="destructive" data-testid="alert-group-limit-reached">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You've reached your limit of {groupCreationLimit} groups. To create more groups, please upgrade your account.
              </AlertDescription>
            </Alert>
          )}

          {!hasReachedLimit && isNearLimit && (
            <Alert data-testid="alert-near-limit">
              <Sparkles className="h-4 w-4" />
              <AlertDescription>
                You're using {currentGroupCount} of {groupCreationLimit} available group slots. Upgrade to create unlimited groups!
              </AlertDescription>
            </Alert>
          )}

          <div className="flex justify-between mb-8 px-2">
            {steps.map((s) => (
              <div key={s.number} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 rounded-full border-2 text-sm sm:text-base ${
                      step >= s.number
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border text-muted-foreground"
                    }`}
                    data-testid={`step-indicator-${s.number}`}
                  >
                    {step > s.number ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <span className="font-semibold">{s.number}</span>
                    )}
                  </div>
                  <span className="text-xs mt-2 text-muted-foreground hidden sm:block">
                    {s.title}
                  </span>
                </div>
                {s.number < steps.length && (
                  <div className={`h-0.5 flex-1 ${step > s.number ? "bg-primary" : "bg-border"}`} />
                )}
              </div>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>
                {step === 1 && "Group Information"}
                {step === 2 && "Payment Configuration"}
                {step === 3 && "Review & Confirm"}
                {step === 4 && "Digital Agreement"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {step === 1 && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Group Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., Family Savings Circle"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      data-testid="input-group-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      placeholder="What is this pardna for?"
                      value={formData.description}
                      onChange={(e) => handleInputChange("description", e.target.value)}
                      data-testid="input-group-description"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="memberCount">Number of Members</Label>
                    <Select
                      value={formData.memberCount}
                      onValueChange={(value) => handleInputChange("memberCount", value)}
                    >
                      <SelectTrigger id="memberCount" data-testid="select-member-count">
                        <SelectValue placeholder="Select member count" />
                      </SelectTrigger>
                      <SelectContent>
                        {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                          <SelectItem key={num} value={num.toString()}>
                            {num} members
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="contributionAmount">Contribution Amount (per member)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input
                        id="contributionAmount"
                        type="number"
                        placeholder="500"
                        className="pl-7"
                        value={formData.contributionAmount}
                        onChange={(e) => handleInputChange("contributionAmount", e.target.value)}
                        data-testid="input-contribution-amount"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="frequency">Payment Frequency</Label>
                    <Select
                      value={formData.frequency}
                      onValueChange={(value) => handleInputChange("frequency", value)}
                    >
                      <SelectTrigger id="frequency" data-testid="select-frequency">
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="bi-weekly">Bi-weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => handleInputChange("startDate", e.target.value)}
                      data-testid="input-start-date"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date (Optional)</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => handleInputChange("endDate", e.target.value)}
                      data-testid="input-end-date"
                    />
                    <p className="text-xs text-muted-foreground">
                      If not set, group will run for {formData.memberCount || "N"} cycles
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payoutMethod">Payout Method</Label>
                    <Select
                      value={formData.payoutMethod}
                      onValueChange={(value) => handleInputChange("payoutMethod", value)}
                    >
                      <SelectTrigger id="payoutMethod" data-testid="select-payout-method">
                        <SelectValue placeholder="Select payout method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed Rotation - Members take turns in order</SelectItem>
                        <SelectItem value="random">Random Draw - Winner selected randomly each cycle</SelectItem>
                        <SelectItem value="bidding">Bidding - Members bid for their payout turn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <div className="space-y-0.5">
                      <Label htmlFor="rotateBanker">Rotate Banker Role</Label>
                      <p className="text-xs text-muted-foreground">
                        Automatically rotate the banker/administrator role each cycle
                      </p>
                    </div>
                    <Switch
                      id="rotateBanker"
                      checked={formData.rotateBanker}
                      onCheckedChange={(checked) => handleInputChange("rotateBanker", checked)}
                      data-testid="switch-rotate-banker"
                    />
                  </div>
                </>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="p-4 bg-muted rounded-lg space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Group Name:</span>
                      <span className="font-semibold" data-testid="text-review-name">{formData.name || "Not set"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Members:</span>
                      <span className="font-semibold" data-testid="text-review-members">{formData.memberCount || "Not set"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Contribution:</span>
                      <span className="font-semibold" data-testid="text-review-amount">
                        ${formData.contributionAmount || "0"} {formData.frequency || ""}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Start Date:</span>
                      <span className="font-semibold" data-testid="text-review-date">{formData.startDate || "Not set"}</span>
                    </div>
                    {formData.endDate && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">End Date:</span>
                        <span className="font-semibold" data-testid="text-review-end-date">{formData.endDate}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Payout Method:</span>
                      <span className="font-semibold" data-testid="text-review-payout-method">
                        {formData.payoutMethod === "fixed" && "Fixed Rotation"}
                        {formData.payoutMethod === "random" && "Random Draw"}
                        {formData.payoutMethod === "bidding" && "Bidding"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Rotate Banker:</span>
                      <span className="font-semibold" data-testid="text-review-rotate-banker">
                        {formData.rotateBanker ? "Yes" : "No"}
                      </span>
                    </div>
                    {formData.contributionAmount && formData.memberCount && (
                      <div className="flex justify-between pt-3 border-t">
                        <span className="text-muted-foreground">Total Pool:</span>
                        <span className="text-lg font-bold text-primary" data-testid="text-review-total">
                          ${parseInt(formData.contributionAmount) * parseInt(formData.memberCount)}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    After creating the group, you'll be able to invite members via email.
                  </p>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <div className="p-6 bg-muted rounded-lg space-y-4 max-h-96 overflow-y-auto">
                    <h3 className="font-semibold text-lg">Pardna Group Agreement</h3>
                    
                    <div className="space-y-3 text-sm">
                      <p><strong>Group Name:</strong> {formData.name}</p>
                      
                      <div className="space-y-2">
                        <p className="font-semibold">Terms and Conditions:</p>
                        <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                          <li>
                            <strong>Contribution Commitment:</strong> I agree to contribute ${formData.contributionAmount} {formData.frequency} 
                            for the duration of this pardna group ({formData.memberCount} total members).
                          </li>
                          <li>
                            <strong>Payment Timing:</strong> Contributions must be made on or before the scheduled payment date. 
                            Late payments may result in penalties or removal from the group.
                          </li>
                          <li>
                            <strong>Payout Distribution:</strong> Payouts will be distributed using the {formData.payoutMethod === "fixed" ? "Fixed Rotation" : formData.payoutMethod === "random" ? "Random Draw" : "Bidding"} method 
                            as agreed upon by all members.
                          </li>
                          <li>
                            <strong>Trust and Integrity:</strong> I understand that this pardna is based on trust and mutual accountability. 
                            I commit to honoring my financial obligations to all group members.
                          </li>
                          <li>
                            <strong>Banker Role:</strong> {formData.rotateBanker 
                              ? "The banker role will rotate among members each cycle. Each banker is responsible for collecting payments and distributing payouts during their term."
                              : "The group creator will serve as the banker, responsible for collecting payments and distributing payouts throughout the pardna cycle."}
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

                  <div className="flex items-start space-x-3 p-4 border rounded-lg">
                    <Checkbox
                      id="agreement"
                      checked={agreementAccepted}
                      onCheckedChange={(checked) => setAgreementAccepted(checked === true)}
                      data-testid="checkbox-accept-agreement"
                    />
                    <div className="space-y-1">
                      <Label htmlFor="agreement" className="text-sm font-medium leading-none cursor-pointer">
                        I accept the terms and conditions
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        You must accept the agreement to create this pardna group
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-6">
                {step > 1 ? (
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    className="gap-2"
                    data-testid="button-back"
                    disabled={createGroupMutation.isPending}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                ) : (
                  <div />
                )}
                {step < 4 ? (
                  <Button onClick={handleNext} className="gap-2" data-testid="button-next">
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit} 
                    className="gap-2" 
                    data-testid="button-create-group"
                    disabled={createGroupMutation.isPending || !agreementAccepted || hasReachedLimit}
                  >
                    <Check className="h-4 w-4" />
                    {createGroupMutation.isPending ? "Creating..." : "Create Group"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
