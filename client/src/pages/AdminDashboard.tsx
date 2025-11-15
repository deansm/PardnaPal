import { useQuery } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Users, TrendingUp, CreditCard } from "lucide-react";

interface SubscriptionStats {
  totalRevenue: string;
  activeSubscriptions: number;
  freeUsers: number;
  proUsers: number;
  enterpriseUsers: number;
  totalFees: string;
  monthlyRecurringRevenue: string;
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<SubscriptionStats>({
    queryKey: ['/api/admin/subscription-stats'],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Monthly Recurring Revenue",
      value: `$${stats?.monthlyRecurringRevenue || '0'}`,
      icon: DollarSign,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Total Revenue",
      value: `$${stats?.totalRevenue || '0'}`,
      icon: TrendingUp,
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      title: "Transaction Fees Collected",
      value: `$${stats?.totalFees || '0'}`,
      icon: CreditCard,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    {
      title: "Active Subscriptions",
      value: stats?.activeSubscriptions || 0,
      icon: Users,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-admin-title">
            Admin Dashboard
          </h1>
          <p className="text-secondary-foreground">
            Monitor subscription revenue and user metrics
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat) => {
            const IconComponent = stat.icon;
            return (
              <Card key={stat.title} className="p-6" data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold" data-testid={`text-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      {stat.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <IconComponent className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">User Distribution by Plan</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline">Free</Badge>
                <span className="text-sm text-secondary-foreground">Basic features</span>
              </div>
              <span className="font-medium" data-testid="text-free-users">
                {stats?.freeUsers || 0} users
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/10 text-primary border-primary/20">Pro</Badge>
                <span className="text-sm text-secondary-foreground">$4.99/month</span>
              </div>
              <span className="font-medium" data-testid="text-pro-users">
                {stats?.proUsers || 0} users
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-destructive/10 text-destructive border-destructive/20">Enterprise</Badge>
                <span className="text-sm text-secondary-foreground">$19.99/month</span>
              </div>
              <span className="font-medium" data-testid="text-enterprise-users">
                {stats?.enterpriseUsers || 0} users
              </span>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total Users</span>
              <span className="font-semibold" data-testid="text-total-users">
                {(stats?.freeUsers || 0) + (stats?.proUsers || 0) + (stats?.enterpriseUsers || 0)}
              </span>
            </div>
          </div>
        </Card>

        <div className="text-center text-sm text-secondary-foreground">
          <p>Revenue data is updated in real-time as subscriptions are created and fees are collected.</p>
        </div>
      </div>
    </div>
  );
}
