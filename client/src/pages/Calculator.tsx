import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Calculator as CalculatorIcon, DollarSign, Users, Calendar, TrendingUp, Wallet, AlertCircle, CheckCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import type { Group } from "@shared/schema";

export default function Calculator() {
  const [contributionAmount, setContributionAmount] = useState("100");
  const [frequency, setFrequency] = useState("monthly");
  const [memberCount, setMemberCount] = useState("10");
  const [position, setPosition] = useState("1");

  const handAmount = parseFloat(contributionAmount) || 0;
  const totalMembers = parseInt(memberCount) || 1;
  const userPosition = parseInt(position) || 1;

  const totalCycles = totalMembers;
  const totalContribution = handAmount * totalCycles;
  const totalReceived = handAmount * totalMembers;

  const monthlyEquivalent = (() => {
    switch (frequency) {
      case "weekly":
        return handAmount * 4.33;
      case "bi-weekly":
        return handAmount * 2.16;
      case "monthly":
        return handAmount;
      default:
        return handAmount;
    }
  })();

  const affordabilityScore = monthlyEquivalent < 200 ? "low" : monthlyEquivalent < 500 ? "moderate" : "high";
  const affordabilityColors = {
    low: "text-green-600 dark:text-green-400",
    moderate: "text-yellow-600 dark:text-yellow-400",
    high: "text-red-600 dark:text-red-400",
  };
  const affordabilityLabels = {
    low: "Low Impact",
    moderate: "Moderate Impact",
    high: "High Impact",
  };
  const affordabilityIcons = {
    low: CheckCircle,
    moderate: AlertCircle,
    high: AlertCircle,
  };

  const AffordabilityIcon = affordabilityIcons[affordabilityScore];

  const frequencyLabels: Record<string, string> = {
    weekly: "week",
    "bi-weekly": "2 weeks",
    monthly: "month",
  };

  const durationInMonths = Math.ceil(
    totalCycles * (frequency === "weekly" ? 0.25 : frequency === "bi-weekly" ? 0.5 : 1)
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto p-3 sm:p-6 max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold font-accent flex items-center gap-2" data-testid="text-calculator-title">
            <CalculatorIcon className="h-8 w-8 text-primary" />
            Contribution Calculator
          </h1>
          <p className="text-muted-foreground mt-2">
            Plan your pardner participation by exploring different contribution scenarios
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <Card data-testid="card-calculator-inputs">
              <CardHeader>
                <CardTitle>Group Settings</CardTitle>
                <CardDescription>
                  Adjust the parameters to see how different group configurations affect your finances
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="contribution-amount">Contribution Amount ($)</Label>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <Input
                      id="contribution-amount"
                      type="number"
                      min="1"
                      step="10"
                      value={contributionAmount}
                      onChange={(e) => setContributionAmount(e.target.value)}
                      placeholder="100"
                      data-testid="input-contribution-amount"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Amount you'll pay each cycle
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frequency">Payment Frequency</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <Select value={frequency} onValueChange={setFrequency}>
                      <SelectTrigger id="frequency" data-testid="select-frequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="bi-weekly">Bi-weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    How often payments are made
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="member-count">Total Members</Label>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <Input
                      id="member-count"
                      type="number"
                      min="2"
                      max="50"
                      value={memberCount}
                      onChange={(e) => setMemberCount(e.target.value)}
                      placeholder="10"
                      data-testid="input-member-count"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Number of people in the group
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="position">Your Position</Label>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    <Select
                      value={position}
                      onValueChange={setPosition}
                    >
                      <SelectTrigger id="position" data-testid="select-position">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: totalMembers }, (_, i) => i + 1).map((pos) => (
                          <SelectItem key={pos} value={String(pos)}>
                            Position #{pos}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    When you'll receive your payout
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <Card data-testid="card-financial-summary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-primary" />
                  Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-sm font-medium text-center">
                    This is a net-zero commitment: Every dollar you pay in comes back in your hand when it's your turn.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      Per Cycle
                    </div>
                    <p className="text-2xl font-bold text-primary" data-testid="text-per-cycle-result">
                      ${handAmount.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Every {frequencyLabels[frequency]}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="h-4 w-4" />
                      Total Cycles
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-total-cycles-result">
                      {totalCycles}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {frequencyLabels[frequency]}ly payments
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                    <span className="text-sm font-medium">Total You'll Pay</span>
                    <span className="text-lg font-bold text-destructive" data-testid="text-total-paid-result">
                      ${totalContribution.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary">
                    <span className="text-sm font-medium">Total You'll Receive</span>
                    <span className="text-lg font-bold text-primary" data-testid="text-total-received-result">
                      ${totalReceived.toFixed(2)}
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="p-4 rounded-lg bg-muted space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Your position</span>
                      <Badge variant="secondary" data-testid="badge-position-result">
                        #{userPosition} of {totalMembers}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">You'll receive payout in</span>
                      <span className="text-sm font-medium" data-testid="text-cycles-until">
                        {userPosition === 1 ? "First cycle" : `${userPosition} cycles`}
                      </span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <AffordabilityIcon className={`h-4 w-4 ${affordabilityColors[affordabilityScore]}`} />
                    Monthly Budget Impact
                  </div>

                  <div className="p-4 rounded-lg bg-muted space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Est. monthly commitment</span>
                      <span className="text-lg font-bold" data-testid="text-monthly-result">
                        ${monthlyEquivalent.toFixed(2)}/mo
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Affordability</span>
                      <Badge
                        variant={affordabilityScore === "low" ? "default" : affordabilityScore === "moderate" ? "secondary" : "destructive"}
                        data-testid="badge-affordability"
                      >
                        {affordabilityLabels[affordabilityScore]}
                      </Badge>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      <p className="mb-2">Key considerations:</p>
                      <ul className="list-disc list-inside space-y-1 ml-2">
                        <li>Total duration: ~{durationInMonths} months</li>
                        <li>Regular {frequencyLabels[frequency]}ly payments of ${handAmount.toFixed(2)}</li>
                        <li>Ensure stable income to meet all deadlines</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-900 dark:text-blue-100">
                  <strong>What is a Pardner?</strong> Unlike savings accounts or loans, pardner groups are community-based
                  rotating savings where each member gets a lump sum once per cycle. No interest, no fees—just mutual support.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                <p className="text-xs text-amber-900 dark:text-amber-100">
                  <strong>Important:</strong> Missing payments can affect your trust score and group participation.
                  Only join if you're confident you can meet the financial commitment on time, every cycle.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
