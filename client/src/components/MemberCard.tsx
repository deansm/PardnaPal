import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PaymentStatusBadge from "./PaymentStatusBadge";
import { Crown } from "lucide-react";

interface MemberCardProps {
  name: string;
  avatar?: string;
  paymentStatus: "paid" | "pending" | "late";
  isBanker?: boolean;
  contributionRate?: number;
  onClick?: () => void;
}

export default function MemberCard({ 
  name, 
  avatar, 
  paymentStatus, 
  isBanker = false, 
  contributionRate = 0,
  onClick 
}: MemberCardProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card 
      className="p-4 hover-elevate cursor-pointer" 
      onClick={onClick}
      data-testid={`card-member-${name.toLowerCase().replace(/\s/g, "-")}`}
    >
      <div className="flex items-center gap-3">
        <Avatar className="h-12 w-12">
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm truncate" data-testid={`text-member-name-${name.toLowerCase().replace(/\s/g, "-")}`}>
              {name}
            </h3>
            {isBanker && (
              <Crown className="h-4 w-4 text-primary flex-shrink-0" data-testid="icon-banker" />
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <PaymentStatusBadge status={paymentStatus} />
            {contributionRate > 0 && (
              <span className="text-xs text-muted-foreground" data-testid="text-contribution-rate">
                {contributionRate}% on-time
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}