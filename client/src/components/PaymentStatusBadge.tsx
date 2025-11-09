import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertCircle } from "lucide-react";

interface PaymentStatusBadgeProps {
  status: "paid" | "pending" | "late";
  className?: string;
}

export default function PaymentStatusBadge({ status, className = "" }: PaymentStatusBadgeProps) {
  const config = {
    paid: {
      label: "Paid",
      variant: "default" as const,
      icon: CheckCircle,
      className: "bg-[hsl(145,100%,35%)] text-white dark:bg-[hsl(145,100%,40%)]",
    },
    pending: {
      label: "Pending",
      variant: "secondary" as const,
      icon: Clock,
      className: "bg-muted text-muted-foreground",
    },
    late: {
      label: "Late",
      variant: "destructive" as const,
      icon: AlertCircle,
      className: "bg-destructive text-destructive-foreground",
    },
  };

  const { label, variant, icon: Icon, className: statusClass } = config[status];

  return (
    <Badge variant={variant} className={`${statusClass} ${className} gap-1`} data-testid={`badge-${status}`}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}