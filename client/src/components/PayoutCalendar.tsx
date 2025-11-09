import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format, addMonths } from "date-fns";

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

export default function PayoutCalendar({ schedule }: PayoutCalendarProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Payout Schedule</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {schedule.map((entry) => {
            const initials = entry.memberName
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2);

            return (
              <div
                key={entry.id}
                className={`flex items-center gap-4 p-3 rounded-lg border ${
                  entry.isNext
                    ? "bg-primary/5 border-primary"
                    : entry.isCompleted
                    ? "bg-muted/30 border-border"
                    : "border-border"
                }`}
                data-testid={`payout-entry-${entry.id}`}
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={entry.avatar} alt={entry.memberName} />
                  <AvatarFallback className={entry.isCompleted ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${entry.isCompleted ? "text-muted-foreground" : ""}`} data-testid={`text-payout-member-${entry.id}`}>
                    {entry.memberName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(entry.date, "MMM dd, yyyy")}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-semibold text-sm ${entry.isCompleted ? "text-muted-foreground" : ""}`} data-testid={`text-payout-amount-${entry.id}`}>
                    ${entry.amount}
                  </p>
                  {entry.isNext && (
                    <span className="text-xs font-medium text-primary">Next</span>
                  )}
                  {entry.isCompleted && (
                    <span className="text-xs text-muted-foreground">Completed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}