import { useState } from "react";
import { useRoute } from "wouter";
import Navbar from "@/components/Navbar";
import MemberCard from "@/components/MemberCard";
import PayoutCalendar from "@/components/PayoutCalendar";
import PaymentTimeline from "@/components/PaymentTimeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { DollarSign, Users, Calendar, Settings } from "lucide-react";
import { addMonths } from "date-fns";

export default function GroupDetails() {
  const [, params] = useRoute("/group/:id");
  const groupId = params?.id || "1";

  //todo: remove mock functionality
  const mockGroup = {
    id: groupId,
    name: "Family Savings Circle",
    memberCount: 6,
    contributionAmount: 500,
    frequency: "Monthly",
    nextPayoutDate: "Nov 15, 2025",
    paymentProgress: 83,
    currentCycle: 3,
    totalCycles: 12,
  };

  const mockMembers = [
    {
      name: "Sarah Johnson",
      paymentStatus: "paid" as const,
      isBanker: true,
      contributionRate: 100,
    },
    {
      name: "Marcus Williams",
      paymentStatus: "paid" as const,
      contributionRate: 100,
    },
    {
      name: "Keisha Thompson",
      paymentStatus: "pending" as const,
      contributionRate: 95,
    },
    {
      name: "Devon Brown",
      paymentStatus: "paid" as const,
      contributionRate: 100,
    },
    {
      name: "Lisa Chen",
      paymentStatus: "paid" as const,
      contributionRate: 98,
    },
    {
      name: "Andre Williams",
      paymentStatus: "late" as const,
      contributionRate: 85,
    },
  ];

  const mockPayments = [
    {
      id: "1",
      memberName: "Sarah Johnson",
      amount: 500,
      date: new Date("2025-11-08T10:30:00"),
      status: "paid" as const,
    },
    {
      id: "2",
      memberName: "Marcus Williams",
      amount: 500,
      date: new Date("2025-11-07T14:15:00"),
      status: "paid" as const,
    },
    {
      id: "3",
      memberName: "Devon Brown",
      amount: 500,
      date: new Date("2025-11-06T16:45:00"),
      status: "paid" as const,
    },
  ];

  const baseDate = new Date("2025-09-01");
  const mockSchedule = [
    {
      id: "1",
      memberName: "Sarah Johnson",
      date: baseDate,
      amount: 3000,
      isCompleted: true,
      isNext: false,
    },
    {
      id: "2",
      memberName: "Marcus Williams",
      date: addMonths(baseDate, 1),
      amount: 3000,
      isCompleted: true,
      isNext: false,
    },
    {
      id: "3",
      memberName: "Keisha Thompson",
      date: addMonths(baseDate, 2),
      amount: 3000,
      isCompleted: false,
      isNext: true,
    },
    {
      id: "4",
      memberName: "Devon Brown",
      date: addMonths(baseDate, 3),
      amount: 3000,
      isCompleted: false,
      isNext: false,
    },
    {
      id: "5",
      memberName: "Lisa Chen",
      date: addMonths(baseDate, 4),
      amount: 3000,
      isCompleted: false,
      isNext: false,
    },
    {
      id: "6",
      memberName: "Andre Williams",
      date: addMonths(baseDate, 5),
      amount: 3000,
      isCompleted: false,
      isNext: false,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold font-accent" data-testid={`text-group-name-${groupId}`}>
                {mockGroup.name}
              </h1>
              <p className="text-muted-foreground mt-1">
                Cycle {mockGroup.currentCycle} of {mockGroup.totalCycles}
              </p>
            </div>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => console.log("Group settings clicked")}
              data-testid="button-group-settings"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Contribution
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-contribution-amount">
                  ${mockGroup.contributionAmount}
                </div>
                <p className="text-xs text-muted-foreground">{mockGroup.frequency}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Members
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-member-count">
                  {mockGroup.memberCount}
                </div>
                <p className="text-xs text-muted-foreground">Active participants</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Next Payout
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-next-payout-amount">
                  ${mockGroup.contributionAmount * mockGroup.memberCount}
                </div>
                <p className="text-xs text-muted-foreground">{mockGroup.nextPayoutDate}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Payment Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold mb-2" data-testid="text-payment-progress">
                  {mockGroup.paymentProgress}%
                </div>
                <Progress value={mockGroup.paymentProgress} className="h-2" />
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="members" className="space-y-6">
          <TabsList>
            <TabsTrigger value="members" data-testid="tab-members">Members</TabsTrigger>
            <TabsTrigger value="schedule" data-testid="tab-schedule">Schedule</TabsTrigger>
            <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="members" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Group Members</h2>
              <Button
                onClick={() => console.log("Invite member clicked")}
                data-testid="button-invite-member"
              >
                Invite Member
              </Button>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockMembers.map((member, index) => (
                <MemberCard
                  key={index}
                  {...member}
                  onClick={() => console.log(`View member: ${member.name}`)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="schedule">
            <PayoutCalendar schedule={mockSchedule} />
          </TabsContent>

          <TabsContent value="activity">
            <PaymentTimeline payments={mockPayments} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}