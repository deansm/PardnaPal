import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Clock, AlertCircle, DollarSign } from "lucide-react";
import { format } from "date-fns";

interface PaymentEntry {
  id: string;
  memberName: string;
  amount: number;
  date: Date;
  status: "paid" | "pending" | "late";
}

interface PaymentTimelineProps {
  payments: PaymentEntry[];
}

export default function PaymentTimeline({ payments }: PaymentTimelineProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="h-5 w-5 text-primary" />;
      case "late":
        return <AlertCircle className="h-5 w-5 text-destructive" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {payments.map((payment, index) => (
            <div
              key={payment.id}
              className="flex items-start gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
              data-testid={`payment-entry-${payment.id}`}
            >
              <div className="mt-1">{getStatusIcon(payment.status)}</div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm" data-testid={`text-payment-member-${payment.id}`}>
                  {payment.memberName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(payment.date, "MMM dd, yyyy 'at' h:mm a")}
                </p>
              </div>
              <div className="flex items-center gap-1 font-semibold text-sm" data-testid={`text-payment-amount-${payment.id}`}>
                <DollarSign className="h-4 w-4" />
                {payment.amount}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}