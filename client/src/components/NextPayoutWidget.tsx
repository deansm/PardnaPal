import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery, useQueries } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { format, differenceInDays, differenceInHours, differenceInMinutes, isPast } from "date-fns";
import { Target, Clock, Calendar, ArrowRight } from "lucide-react";
import { generatePayoutSchedule } from "@/lib/payoutSchedule";
import type { Group, GroupMember } from "@shared/schema";

function useCountdown(targetDate: Date | null) {
  const [countdown, setCountdown] = useState<string>("");

  useEffect(() => {
    if (!targetDate) return;

    const updateCountdown = () => {
      const now = new Date();
      const target = new Date(targetDate);

      if (isPast(target)) {
        setCountdown("Overdue");
        return;
      }

      const days = differenceInDays(target, now);
      const hours = differenceInHours(target, now) % 24;
      const minutes = differenceInMinutes(target, now) % 60;

      if (days > 0) {
        setCountdown(`${days}d ${hours}h`);
      } else if (hours > 0) {
        setCountdown(`${hours}h ${minutes}m`);
      } else {
        setCountdown(`${minutes}m`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000);

    return () => clearInterval(interval);
  }, [targetDate]);

  return countdown;
}

export default function NextPayoutWidget() {
  const [, setLocation] = useLocation();
  
  const { data: groups = [] } = useQuery<Group[]>({
    queryKey: ["/api/my-groups"],
  });

  // Fetch members for all groups using useQueries (Rules of Hooks compliant)
  const groupQueries = useQueries({
    queries: groups.map(group => ({
      queryKey: ["/api/groups", group.id, "members"],
      queryFn: async () => {
        const response = await fetch(`/api/groups/${group.id}/members`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to fetch members');
        return response.json() as Promise<GroupMember[]>;
      },
      enabled: !!group.id,
    })),
  });

  // Find the next payout across all groups
  const nextPayout = (() => {
    let earliest: any = null;

    groups.forEach((group, index) => {
      const queryResult = groupQueries[index];
      const members = queryResult?.data;
      if (!members) return;

      const schedule = generatePayoutSchedule(group, members);
      const next = schedule.find(entry => entry.isNext);

      if (next && (!earliest || next.date < earliest.date)) {
        earliest = {
          ...next,
          groupName: group.name,
          groupId: group.id,
        };
      }
    });

    return earliest;
  })();

  const countdown = useCountdown(nextPayout?.date || null);

  if (!nextPayout) {
    return (
      <Card data-testid="card-next-payout-widget">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5 text-muted-foreground" />
            Next Payout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No upcoming payouts scheduled
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20" data-testid="card-next-payout-widget">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Next Payout
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Clock className="h-5 w-5 text-primary" />
            <Badge variant="secondary" className="text-lg px-3 py-1" data-testid="badge-countdown">
              {countdown}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">until next payout</p>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Amount</p>
            <p className="text-2xl font-bold text-primary" data-testid="text-payout-amount">
              ${nextPayout.amount}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1">Recipient</p>
            <p className="font-medium" data-testid="text-payout-recipient">
              {nextPayout.memberName}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1">Group</p>
            <p className="font-medium text-sm" data-testid="text-payout-group">
              {nextPayout.groupName}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Date
            </p>
            <p className="text-sm" data-testid="text-payout-date">
              {format(nextPayout.date, "MMMM dd, yyyy")}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={() => setLocation(`/group/${nextPayout.groupId}`)}
          data-testid="button-view-group"
        >
          View Group Details
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
