import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, differenceInDays, differenceInHours, differenceInMinutes, isPast, isFuture, startOfDay } from "date-fns";
import { Calendar as CalendarIcon, List, Clock, Target, Check } from "lucide-react";

interface PayoutScheduleEntry {
  id: string;
  memberName: string;
  avatar?: string;
  date: Date;
  amount: number;
  isCompleted: boolean;
  isNext: boolean;
}

interface PayoutCalendarProps {
  schedule: PayoutScheduleEntry[];
}

function useCountdown(targetDate: Date) {
  const [countdown, setCountdown] = useState<string>("");

  useEffect(() => {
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
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [targetDate]);

  return countdown;
}

export default function PayoutCalendar({ schedule }: PayoutCalendarProps) {
  const [viewMode, setViewMode] = useState<"timeline" | "calendar">("timeline");
  
  const nextPayout = schedule.find(entry => entry.isNext);
  const countdown = useCountdown(nextPayout?.date || new Date());

  return (
    <Card data-testid="card-payout-calendar">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">Payout Schedule</CardTitle>
          <div className="flex gap-1">
            <Button
              variant={viewMode === "timeline" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("timeline")}
              data-testid="button-timeline-view"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "calendar" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("calendar")}
              data-testid="button-calendar-view"
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {nextPayout && (
          <div className="mb-4 p-4 rounded-lg bg-primary/5 border border-primary" data-testid="next-payout-banner">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Target className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm" data-testid="text-next-payout-member">
                    Next Payout: {nextPayout.memberName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(nextPayout.date, "MMMM dd, yyyy")}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-primary" data-testid="text-next-payout-amount">
                  ${nextPayout.amount}
                </p>
                <Badge variant="secondary" className="gap-1" data-testid="badge-countdown">
                  <Clock className="h-3 w-3" />
                  {countdown}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {viewMode === "timeline" ? (
          <TimelineView schedule={schedule} />
        ) : (
          <CalendarGridView schedule={schedule} />
        )}
      </CardContent>
    </Card>
  );
}

function TimelineView({ schedule }: { schedule: PayoutScheduleEntry[] }) {
  return (
    <div className="space-y-3">
      {schedule.map((entry, index) => {
        const initials = entry.memberName
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2);

        const daysUntil = differenceInDays(entry.date, new Date());
        const isPending = isFuture(entry.date) && !entry.isCompleted;

        return (
          <div
            key={entry.id}
            className="relative"
            data-testid={`payout-entry-${entry.id}`}
          >
            {/* Timeline connector */}
            {index < schedule.length - 1 && (
              <div className="absolute left-5 top-12 w-0.5 h-full bg-border" />
            )}
            
            <div
              className={`flex items-center gap-4 p-3 rounded-lg border relative ${
                entry.isNext
                  ? "bg-primary/5 border-primary"
                  : entry.isCompleted
                  ? "bg-muted/30 border-border"
                  : "border-border"
              }`}
            >
              {/* Progress indicator */}
              <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 ${
                entry.isCompleted
                  ? "bg-muted border-muted-foreground/20"
                  : entry.isNext
                  ? "bg-primary border-primary"
                  : "bg-background border-border"
              }`}>
                {entry.isCompleted ? (
                  <Check className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={entry.avatar} alt={entry.memberName} />
                    <AvatarFallback className={entry.isNext ? "bg-primary text-primary-foreground text-xs" : "bg-primary/10 text-primary text-xs"}>
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${entry.isCompleted ? "text-muted-foreground" : ""}`} data-testid={`text-payout-member-${entry.id}`}>
                  {entry.memberName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(entry.date, "MMM dd, yyyy")}
                </p>
              </div>

              <div className="text-right flex flex-col items-end gap-1">
                <p className={`font-semibold text-sm ${entry.isCompleted ? "text-muted-foreground" : ""}`} data-testid={`text-payout-amount-${entry.id}`}>
                  ${entry.amount}
                </p>
                {entry.isCompleted && (
                  <Badge variant="secondary" className="text-xs">
                    <Check className="h-3 w-3 mr-1" />
                    Paid
                  </Badge>
                )}
                {isPending && !entry.isNext && daysUntil >= 0 && (
                  <Badge variant="outline" className="text-xs">
                    {daysUntil}d
                  </Badge>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CalendarGridView({ schedule }: { schedule: PayoutScheduleEntry[] }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Group payouts by date
  const payoutsByDate = schedule.reduce((acc, entry) => {
    const dateKey = format(startOfDay(entry.date), "yyyy-MM-dd");
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(entry);
    return acc;
  }, {} as Record<string, PayoutScheduleEntry[]>);

  // Generate calendar days for current month
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startingDayOfWeek = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const calendarDays = [];
  
  // Add empty cells for days before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }
  
  // Add all days in month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(new Date(year, month, day));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold" data-testid="text-calendar-month">{format(currentMonth, "MMMM yyyy")}</h3>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
            data-testid="button-prev-month"
          >
            ←
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
            data-testid="button-next-month"
          >
            →
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
          <div key={day} className="text-center text-xs font-medium text-muted-foreground p-2">
            {day}
          </div>
        ))}
        
        {calendarDays.map((day, index) => {
          if (!day) {
            return <div key={`empty-${index}`} className="aspect-square" />;
          }

          const dateKey = format(startOfDay(day), "yyyy-MM-dd");
          const payouts = payoutsByDate[dateKey] || [];
          const hasPayouts = payouts.length > 0;

          return (
            <div
              key={dateKey}
              className={`aspect-square p-1 border rounded-md ${
                hasPayouts ? "bg-primary/5 border-primary" : "border-border"
              }`}
              data-testid={`calendar-day-${dateKey}`}
            >
              <div className="text-xs text-center mb-1">{day.getDate()}</div>
              {payouts.length > 0 && (
                <div className="space-y-1">
                  {payouts.slice(0, 2).map(payout => {
                    const initials = payout.memberName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
                    return (
                      <div
                        key={payout.id}
                        className="w-full h-5 rounded-sm bg-primary/10 border border-primary/20 flex items-center justify-center"
                        title={`${payout.memberName} - $${payout.amount}`}
                      >
                        <span className="text-[10px] font-medium text-primary">{initials}</span>
                      </div>
                    );
                  })}
                  {payouts.length > 2 && (
                    <div className="text-[10px] text-center text-muted-foreground">
                      +{payouts.length - 2}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}