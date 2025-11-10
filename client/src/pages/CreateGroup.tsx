import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function CreateGroup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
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
        description: "Your pardner group has been created.",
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
  };

  const handleNext = () => {
    console.log("Next step", step + 1);
    setStep(step + 1);
  };

  const handleBack = () => {
    console.log("Previous step", step - 1);
    setStep(step - 1);
  };

  const handleSubmit = () => {
    console.log("Creating group:", formData);
    createGroupMutation.mutate(formData);
  };

  const steps = [
    { number: 1, title: "Basic Info" },
    { number: 2, title: "Payment Details" },
    { number: 3, title: "Review" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold font-accent" data-testid="text-create-group-title">
              Create New Pardner Group
            </h1>
            <p className="text-muted-foreground">
              Set up your savings circle in a few simple steps
            </p>
          </div>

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
                      placeholder="What is this pardner for?"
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
                {step < 3 ? (
                  <Button onClick={handleNext} className="gap-2" data-testid="button-next">
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit} 
                    className="gap-2" 
                    data-testid="button-create"
                    disabled={createGroupMutation.isPending}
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
