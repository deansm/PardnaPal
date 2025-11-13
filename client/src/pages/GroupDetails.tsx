import { useState, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Group, GroupMember, Payment } from "@shared/schema";
import Navbar from "@/components/Navbar";
import MemberCard from "@/components/MemberCard";
import PayoutCalendar from "@/components/PayoutCalendar";
import PaymentTimeline from "@/components/PaymentTimeline";
import InviteMemberDialog from "@/components/InviteMemberDialog";
import GroupChat from "@/components/GroupChat";
import VideoMeetings from "@/components/VideoMeetings";
import ExportButton from "@/components/ExportButton";
import InsuranceFund from "@/components/InsuranceFund";
import BankerPaymentConfirmation from "@/components/BankerPaymentConfirmation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DollarSign, Users, Calendar, Settings, CreditCard, AlertCircle } from "lucide-react";
import { generatePayoutSchedule } from "@/lib/payoutSchedule";
import { useAuth } from "@/hooks/useAuth";
import { usePaymentUpdates } from "@/hooks/usePaymentUpdates";
import { format } from "date-fns";

export default function GroupDetails() {
  const [, params] = useRoute("/group/:id");
  const groupId = params?.id || "1";
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const { user } = useAuth();
  const [, navigate] = useLocation();
  
  // Subscribe to real-time payment updates
  usePaymentUpdates(groupId);

  const { data: group, isLoading: groupLoading } = useQuery<Group>({
    queryKey: ["/api/groups", groupId],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch group');
      return response.json();
    },
  });

  const { data: members = [], isLoading: membersLoading } = useQuery<GroupMember[]>({
    queryKey: ["/api/groups", groupId, "members"],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}/members`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch members');
      return response.json();
    },
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ["/api/groups", groupId, "payments"],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}/payments`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch payments');
      return response.json();
    },
    enabled: !!group,
  });

  // Generate payout schedule from real data
  const payoutSchedule = useMemo(() => {
    if (!group || !members) return [];
    return generatePayoutSchedule(group, members);
  }, [group, members]);

  if (groupLoading || !group) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12 text-muted-foreground">
            Loading group details...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold font-accent" data-testid={`text-group-name-${groupId}`}>
                {group.name}
              </h1>
              <p className="text-muted-foreground mt-1">
                {group.description || `${group.paymentFrequency} pardna group`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ExportButton
                type="group"
                group={group}
                members={members}
              />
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
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                  Contribution
                </CardTitle>
                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold" data-testid="text-contribution-amount">
                  ${parseFloat(group.handAmount)}
                </div>
                <p className="text-xs text-muted-foreground">{group.paymentFrequency}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                  Members
                </CardTitle>
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold" data-testid="text-member-count">
                  {members.length}/{group.totalMembers}
                </div>
                <p className="text-xs text-muted-foreground">Active</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                  Next Payout
                </CardTitle>
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold" data-testid="text-next-payout-amount">
                  ${parseFloat(group.handAmount) * group.totalMembers}
                </div>
                <p className="text-xs text-muted-foreground">TBD</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                  Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold mb-2" data-testid="text-payment-progress">
                  {members.length > 0 ? Math.round((members.length / group.totalMembers) * 100) : 0}%
                </div>
                <Progress value={members.length > 0 ? (members.length / group.totalMembers) * 100 : 0} className="h-2" />
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="members" className="space-y-6">
          <TabsList className="w-full grid grid-cols-6">
            <TabsTrigger value="members" data-testid="tab-members" className="text-xs sm:text-sm">Members</TabsTrigger>
            <TabsTrigger value="schedule" data-testid="tab-schedule" className="text-xs sm:text-sm">Schedule</TabsTrigger>
            <TabsTrigger value="activity" data-testid="tab-activity" className="text-xs sm:text-sm">Activity</TabsTrigger>
            <TabsTrigger value="meetings" data-testid="tab-meetings" className="text-xs sm:text-sm">Meetings</TabsTrigger>
            <TabsTrigger value="chat" data-testid="tab-chat" className="text-xs sm:text-sm">Chat</TabsTrigger>
            <TabsTrigger value="insurance" data-testid="tab-insurance" className="text-xs sm:text-sm">Insurance</TabsTrigger>
          </TabsList>

          <TabsContent value="members" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h2 className="text-lg sm:text-xl font-semibold">Group Members</h2>
              <Button
                onClick={() => setInviteDialogOpen(true)}
                data-testid="button-invite-member"
                className="w-full sm:w-auto"
              >
                Invite Member
              </Button>
            </div>
            {membersLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading members...
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="text-no-members">
                No members yet. Invite members to get started!
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {members.map((member) => (
                  <MemberCard
                    key={member.id}
                    name={member.name}
                    paymentStatus="pending"
                    isBanker={member.position === 1}
                    contributionRate={100}
                    onClick={() => console.log(`View member: ${member.name}`)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <InviteMemberDialog
            open={inviteDialogOpen}
            onOpenChange={setInviteDialogOpen}
            groupId={groupId}
            currentMemberCount={members.length}
            totalMembers={group.totalMembers}
          />

          <TabsContent value="schedule" className="space-y-4">
            {members.length < group.totalMembers && members.length > 0 && (
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-4" data-testid="banner-roster-status">
                <p className="text-sm">
                  <strong className="font-semibold">{members.length} of {group.totalMembers} spots filled</strong>
                  {" — "}Schedule shows {payoutSchedule.length} payout{payoutSchedule.length !== 1 ? 's' : ''} for current members. 
                  The schedule will expand as you add more members.
                </p>
              </div>
            )}
            
            {members.length === group.totalMembers && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4" data-testid="banner-roster-complete">
                <p className="text-sm">
                  <strong className="font-semibold">Roster complete!</strong>
                  {" "}All {group.totalMembers} member slots are filled. Ready to start contributions.
                </p>
              </div>
            )}
            
            {payoutSchedule.length > 0 ? (
              <PayoutCalendar schedule={payoutSchedule} />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payout Schedule</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-muted-foreground" data-testid="text-no-schedule">
                    {members.length === 0 
                      ? "Add members to generate a payout schedule"
                      : "Schedule unavailable. Please check group settings."}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            {/* Banker payment confirmations */}
            {user?.id === group.createdById && (
              <BankerPaymentConfirmation
                groupId={parseInt(groupId)}
                groupName={group.name}
                isCreator={true}
                members={members}
              />
            )}
            
            {/* Display pending payments for current user */}
            {payments.length > 0 && (
              <div className="space-y-4">
                {payments
                  .filter(p => {
                    const member = members.find(m => m.id === p.memberId);
                    return member?.userId === user?.id && p.status === 'pending';
                  })
                  .map((payment) => (
                    <Alert key={payment.id} className="bg-amber-500/10 border-amber-500/20">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <span className="font-semibold">Payment Due: </span>
                          ${payment.amount} by {format(new Date(payment.dueDate), 'MMM dd, yyyy')}
                        </div>
                        <Button 
                          size="sm"
                          onClick={() => navigate(`/submit-payment/${payment.id}`)}
                          data-testid={`button-pay-${payment.id}`}
                        >
                          <CreditCard className="mr-2 h-4 w-4" />
                          Pay Now
                        </Button>
                      </AlertDescription>
                    </Alert>
                  ))}
              </div>
            )}
            
            {/* Payment timeline for all payments */}
            <PaymentTimeline 
              payments={payments.map(p => {
                const member = members.find(m => m.id === p.memberId);
                return {
                  id: p.id.toString(),
                  memberName: member?.name || 'Unknown',
                  amount: parseFloat(p.amount.toString()),
                  status: p.status as 'paid' | 'pending' | 'late',
                  date: new Date(p.dueDate),
                };
              })} 
            />
          </TabsContent>

          <TabsContent value="meetings">
            <VideoMeetings groupId={parseInt(groupId)} />
          </TabsContent>

          <TabsContent value="chat">
            <GroupChat groupId={parseInt(groupId)} creatorId={group.createdById} />
          </TabsContent>

          <TabsContent value="insurance">
            <InsuranceFund 
              groupId={parseInt(groupId)} 
              isCreator={user?.id === group.createdById}
              currentUserId={user?.id}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}