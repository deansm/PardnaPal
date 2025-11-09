import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Users, DollarSign, Calendar, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";

interface GroupCardProps {
  id: string;
  name: string;
  memberCount: number;
  contributionAmount: number;
  nextPayoutDate: string;
  paymentProgress: number;
  currentCycle: number;
  totalCycles: number;
}

export default function GroupCard({
  id,
  name,
  memberCount,
  contributionAmount,
  nextPayoutDate,
  paymentProgress,
  currentCycle,
  totalCycles,
}: GroupCardProps) {
  const [, setLocation] = useLocation();

  return (
    <Card className="hover-elevate" data-testid={`card-group-${id}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-accent" data-testid={`text-group-name-${id}`}>
          {name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{memberCount} members</span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <span className="font-semibold" data-testid={`text-contribution-${id}`}>
              ${contributionAmount}
            </span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Payment Progress</span>
            <span className="font-semibold" data-testid={`text-progress-${id}`}>
              {paymentProgress}%
            </span>
          </div>
          <Progress value={paymentProgress} className="h-2" />
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span data-testid={`text-next-payout-${id}`}>Next payout: {nextPayoutDate}</span>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground" data-testid={`text-cycle-${id}`}>
            Cycle {currentCycle} of {totalCycles}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1"
            onClick={() => {
              console.log(`Viewing group ${id}`);
              setLocation(`/group/${id}`);
            }}
            data-testid={`button-view-group-${id}`}
          >
            View
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}