import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import DashboardStats from "@/components/DashboardStats";
import GroupCard from "@/components/GroupCard";
import PaymentTimeline from "@/components/PaymentTimeline";
import NextPayoutWidget from "@/components/NextPayoutWidget";
import ComplianceOnboarding from "@/components/ComplianceOnboarding";
import { PlanLimitsBanner } from "@/components/UpgradePrompt";
import { TwoFactorPromptBanner } from "@/components/TwoFactorPromptBanner";
import { JamaicanPattern, JamaicanCircle } from "@/components/JamaicanPattern";
import { Button } from "@/components/ui/button";
import { Plus, Share2 } from "lucide-react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Group } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { SocialShareDialog } from "@/components/SocialShareDialog";
import { useAuth } from "@/hooks/useAuth";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [showCompliance, setShowCompliance] = useState(false);
  
  // Check compliance status
  const { data: complianceStatus, refetch: refetchCompliance } = useQuery({
    queryKey: ["/api/compliance/status"],
  });
  
  useEffect(() => {
    if (complianceStatus && !complianceStatus.isCompliant) {
      setShowCompliance(true);
    } else if (complianceStatus && complianceStatus.isCompliant) {
      setShowCompliance(false);
    }
  }, [complianceStatus]);

  const { data: groups = [], isLoading: groupsLoading } = useQuery<Group[]>({
    queryKey: ["/api/my-groups"],
  });

  const { data: referralData } = useQuery<{ referralCode: string }>({
    queryKey: ["/api/referrals/my-code"],
  });

  const referralUrl = referralData?.referralCode
    ? `${window.location.origin}/?ref=${referralData.referralCode}`
    : "";

  const { data: stats } = useQuery<{
    totalGroups: number;
    totalMembers: number;
    totalContributions: number;
    pendingPayments: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: twoFactorStatus } = useQuery<{ enabled: boolean }>({
    queryKey: ["/api/user/2fa/status"],
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // Show compliance onboarding if needed
  if (showCompliance && complianceStatus && !complianceStatus.isCompliant) {
    return <ComplianceOnboarding onComplete={async () => {
      setShowCompliance(false);
      await refetchCompliance();
    }} />;
  }

  return (
    <div className="min-h-screen bg-background relative">
      <JamaicanPattern />
      <JamaicanCircle className="top-20 right-10 hidden lg:block" />
      <JamaicanCircle className="bottom-40 left-20 hidden lg:block" />
      
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8 relative z-10">
        <PlanLimitsBanner />
        {twoFactorStatus && !twoFactorStatus.enabled && (
          <TwoFactorPromptBanner />
        )}
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-accent bg-gradient-to-r from-primary to-destructive bg-clip-text text-transparent" data-testid="text-dashboard-title">
              {getGreeting()}!
            </h1>
            <p className="text-muted-foreground mt-1">
              Welcome to your pardna circle. One hand wash the other!
            </p>
          </div>
          <div className="flex gap-2">
            {referralUrl && (
              <SocialShareDialog
                trigger={
                  <Button variant="outline" className="gap-2" data-testid="button-share-referral">
                    <Share2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Share Pardna</span>
                  </Button>
                }
                title="Join me on Pardna!"
                message={`I'm using Pardna to manage my pardna groups. Join me and get rewarded! Use my code: ${referralData?.referralCode}`}
                url={referralUrl}
              />
            )}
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
        </div>

        {stats && (
          <DashboardStats
            totalContributed={stats.totalContributions || 0}
            activeGroups={stats.totalGroups || 0}
            nextPayout={0}
            upcomingDate="N/A"
            onTimeRate={100}
          />
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4" data-testid="text-active-groups-title">
                Active Groups
              </h2>
              {groupsLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading groups...
                </div>
              ) : groups.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground mb-4">
                      You haven't joined any pardna groups yet
                    </p>
                    <Button onClick={() => setLocation("/create-group")}>
                      Create Your First Group
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                  {groups.map((group) => (
                    <GroupCard
                      key={group.id}
                      id={group.id.toString()}
                      name={group.name}
                      memberCount={group.totalMembers}
                      contributionAmount={parseFloat(group.handAmount)}
                      nextPayoutDate="TBD"
                      paymentProgress={0}
                      currentCycle={1}
                      totalCycles={group.totalMembers}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <NextPayoutWidget />
            <PaymentTimeline payments={[]} />
          </div>
        </div>
      </div>
    </div>
  );
}
