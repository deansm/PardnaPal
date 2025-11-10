import Navbar from "@/components/Navbar";
import PaymentTimeline from "@/components/PaymentTimeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import type { Group } from "@shared/schema";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Calendar, DollarSign, Users, TrendingUp } from "lucide-react";

export default function Activity() {
  const [selectedGroup, setSelectedGroup] = useState<string>("all");

  const { data: groups = [], isLoading: groupsLoading } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  const { data: stats } = useQuery<{
    totalGroups: number;
    totalMembers: number;
    totalContributions: number;
    pendingPayments: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-accent" data-testid="text-activity-title">
              Activity
            </h1>
            <p className="text-muted-foreground mt-1">
              Track your payments and contributions
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Contributed
              </CardTitle>
              <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold" data-testid="text-total-contributed">
                ${stats?.totalContributions || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                All groups
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Groups
              </CardTitle>
              <Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold" data-testid="text-active-groups">
                {stats?.totalGroups || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                Active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Pending
              </CardTitle>
              <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold" data-testid="text-pending-payments">
                {stats?.pendingPayments || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                Due soon
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Members
              </CardTitle>
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-members">
                {stats?.totalMembers || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                In your network
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <CardTitle data-testid="text-payment-history-title">Payment History</CardTitle>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger className="w-full sm:w-64" data-testid="select-group-filter">
                  <SelectValue placeholder="Filter by group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Groups</SelectItem>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id.toString()}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {groupsLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading activity...
              </div>
            ) : groups.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="text-no-activity">
                No payment activity yet. Create a group to get started.
              </div>
            ) : (
              <PaymentTimeline payments={[]} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
