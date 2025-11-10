import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format, addDays, addWeeks, addMonths, differenceInDays } from "date-fns";
import { DollarSign, Calendar, TrendingUp, Wallet, AlertCircle, CheckCircle } from "lucide-react";
import type { Group } from "@shared/schema";

interface ContributionCalculatorProps {
  group: Group;
  position?: number;
}

function getNextPaymentDate(startDate: Date, frequency: string, cycleNumber: number): Date {
  const start = new Date(startDate);
  
  switch (frequency) {
    case "weekly":
      return addWeeks(start, cycleNumber);
    case "bi-weekly":
      return addWeeks(start, cycleNumber * 2);
    case "monthly":
      return addMonths(start, cycleNumber);
    default:
      return addWeeks(start, cycleNumber);
  }
}

function getFrequencyLabel(frequency: string): string {
  const labels: Record<string, string> = {
    weekly: "week",
    "bi-weekly": "2 weeks",
    monthly: "month",
  };
  return labels[frequency] || frequency;
}

export default function ContributionCalculator({ group, position }: ContributionCalculatorProps) {
  const handAmount = parseFloat(group.handAmount);
  const totalMembers = group.totalMembers;
  const totalCycles = totalMembers;
  
  const totalContribution = handAmount * totalCycles;
  const totalReceived = handAmount * totalMembers;
  
  const startDate = group.startDate ? new Date(group.startDate) : null;
  const isValidStartDate = startDate && !isNaN(startDate.getTime());
  const yourPayoutDate = position && isValidStartDate ? getNextPaymentDate(startDate, group.paymentFrequency, position - 1) : null;
  
  const daysUntilPayout = yourPayoutDate ? differenceInDays(yourPayoutDate, new Date()) : null;
  
  const monthlyEquivalent = (() => {
    switch (group.paymentFrequency) {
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
  const affordabilityIcons = {
    low: CheckCircle,
    moderate: AlertCircle,
    high: AlertCircle,
  };
  
  const AffordabilityIcon = affordabilityIcons[affordabilityScore];

  return (
    <Card data-testid="card-contribution-calculator">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          Financial Breakdown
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
              <Wallet className="h-4 w-4" />
              Per Cycle
            </div>
            <p className="text-2xl font-bold text-primary" data-testid="text-per-cycle">
              ${handAmount.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">
              Every {getFrequencyLabel(group.paymentFrequency)}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <TrendingUp className="h-4 w-4" />
              Total Cycles
            </div>
            <p className="text-2xl font-bold" data-testid="text-total-cycles">
              {totalCycles}
            </p>
            <p className="text-xs text-muted-foreground">
              {getFrequencyLabel(group.paymentFrequency)}ly payments
            </p>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
            <span className="text-sm font-medium">Total You'll Pay</span>
            <span className="text-lg font-bold text-destructive" data-testid="text-total-contribution">
              ${totalContribution.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary">
            <span className="text-sm font-medium">Total You'll Receive</span>
            <span className="text-lg font-bold text-primary" data-testid="text-total-received">
              ${totalReceived.toFixed(2)}
            </span>
          </div>
        </div>

        {position && yourPayoutDate && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4 text-primary" />
                Your Payout Details
              </div>
              
              <div className="p-4 rounded-lg bg-muted space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Position in rotation</span>
                  <Badge variant="secondary" data-testid="badge-position">
                    #{position} of {totalMembers}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Payout date</span>
                  <span className="text-sm font-medium" data-testid="text-payout-date">
                    {format(yourPayoutDate, "MMM dd, yyyy")}
                  </span>
                </div>

                {daysUntilPayout !== null && daysUntilPayout > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Days until payout</span>
                    <Badge variant="outline" data-testid="badge-days-until">
                      {daysUntilPayout} days
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <AffordabilityIcon className={`h-4 w-4 ${affordabilityColors[affordabilityScore]}`} />
            Monthly Impact
          </div>
          
          <div className="p-4 rounded-lg bg-muted space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Est. monthly commitment</span>
              <span className="text-lg font-bold" data-testid="text-monthly-equivalent">
                ${monthlyEquivalent.toFixed(2)}/mo
              </span>
            </div>
            
            <div className="text-xs text-muted-foreground">
              <p className="mb-2">Consider this commitment in your monthly budget:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Regular {getFrequencyLabel(group.paymentFrequency)}ly payments of ${handAmount.toFixed(2)}</li>
                <li>Commitment for {totalCycles} cycles ({Math.ceil(totalCycles * (group.paymentFrequency === 'weekly' ? 0.25 : group.paymentFrequency === 'bi-weekly' ? 0.5 : 1))} months)</li>
                <li>Ensure you have stable income to meet all payment deadlines</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="space-y-2">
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
      </CardContent>
    </Card>
  );
}
