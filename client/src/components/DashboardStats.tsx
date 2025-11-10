import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Users, TrendingUp, Calendar } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  trend?: string;
}

function StatCard({ title, value, subtitle, icon, trend }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
        <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex-shrink-0">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-xl sm:text-2xl font-bold" data-testid={`text-stat-value-${title.toLowerCase().replace(/\s/g, "-")}`}>
          {value}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          {trend && (
            <span className="text-xs text-primary font-medium flex-shrink-0">{trend}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface DashboardStatsProps {
  totalContributed: number;
  activeGroups: number;
  nextPayout: number;
  upcomingDate: string;
  onTimeRate: number;
}

export default function DashboardStats({
  totalContributed,
  activeGroups,
  nextPayout,
  upcomingDate,
  onTimeRate,
}: DashboardStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <StatCard
        title="Total Contributed"
        value={`$${totalContributed.toLocaleString()}`}
        subtitle="All time"
        icon={<DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />}
      />
      <StatCard
        title="Active Groups"
        value={activeGroups.toString()}
        subtitle="Participating now"
        icon={<Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />}
      />
      <StatCard
        title="Next Payout"
        value={`$${nextPayout.toLocaleString()}`}
        subtitle={upcomingDate}
        icon={<Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />}
      />
      <StatCard
        title="Payment Rate"
        value={`${onTimeRate}%`}
        subtitle="On-time payments"
        icon={<TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />}
        trend="+2%"
      />
    </div>
  );
}