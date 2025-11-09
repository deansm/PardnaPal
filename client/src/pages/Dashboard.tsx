import { useState } from "react";
import Navbar from "@/components/Navbar";
import DashboardStats from "@/components/DashboardStats";
import GroupCard from "@/components/GroupCard";
import PaymentTimeline from "@/components/PaymentTimeline";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useLocation } from "wouter";

export default function Dashboard() {
  const [, setLocation] = useLocation();

  //todo: remove mock functionality
  const mockGroups = [
    {
      id: "1",
      name: "Family Savings Circle",
      memberCount: 6,
      contributionAmount: 500,
      nextPayoutDate: "Nov 15, 2025",
      paymentProgress: 83,
      currentCycle: 3,
      totalCycles: 12,
    },
    {
      id: "2",
      name: "Friends Holiday Fund",
      memberCount: 8,
      contributionAmount: 250,
      nextPayoutDate: "Nov 20, 2025",
      paymentProgress: 100,
      currentCycle: 5,
      totalCycles: 8,
    },
    {
      id: "3",
      name: "Church Building Project",
      memberCount: 12,
      contributionAmount: 1000,
      nextPayoutDate: "Dec 1, 2025",
      paymentProgress: 67,
      currentCycle: 2,
      totalCycles: 12,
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
      amount: 250,
      date: new Date("2025-11-06T16:45:00"),
      status: "paid" as const,
    },
    {
      id: "4",
      memberName: "Keisha Thompson",
      amount: 500,
      date: new Date("2025-11-05T09:00:00"),
      status: "late" as const,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-accent" data-testid="text-dashboard-title">
              Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Welcome back! Here's your pardner overview
            </p>
          </div>
          <Button
            className="gap-2"
            onClick={() => {
              console.log("Create New Group clicked");
              setLocation("/create-group");
            }}
            data-testid="button-create-new-group"
          >
            <Plus className="h-4 w-4" />
            Create New Group
          </Button>
        </div>

        <DashboardStats
          totalContributed={12500}
          activeGroups={3}
          nextPayout={3000}
          upcomingDate="Nov 15, 2025"
          onTimeRate={98}
        />

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4" data-testid="text-active-groups-title">
                Active Groups
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {mockGroups.map((group) => (
                  <GroupCard key={group.id} {...group} />
                ))}
              </div>
            </div>
          </div>

          <div>
            <PaymentTimeline payments={mockPayments} />
          </div>
        </div>
      </div>
    </div>
  );
}