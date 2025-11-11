import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Invitation } from "@shared/schema";
import { Mail, Check, X, Calendar, User, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navbar from "@/components/Navbar";
import { useLocation } from "wouter";
import AcceptInvitationDialog from "@/components/AcceptInvitationDialog";

export default function Invitations() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);

  const { data: invitations = [], isLoading } = useQuery<Invitation[]>({
    queryKey: ["/api/invitations"],
  });

  const acceptMutation = useMutation({
    mutationFn: ({ invitationId, groupId }: { invitationId: number; groupId: number }) =>
      apiRequest("POST", `/api/invitations/${invitationId}/accept`, {}),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-groups"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", String(variables.groupId)] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", String(variables.groupId), "members"] });
      setSelectedInvitation(null);
      toast({
        title: "Invitation accepted",
        description: "You've joined the pardner group!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to accept invitation",
        variant: "destructive",
      });
    },
  });

  const declineMutation = useMutation({
    mutationFn: (invitationId: number) =>
      apiRequest("POST", `/api/invitations/${invitationId}/decline`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
      setSelectedInvitation(null);
      toast({
        title: "Invitation declined",
        description: "The invitation has been declined",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to decline invitation",
        variant: "destructive",
      });
    },
  });

  const pendingInvitations = invitations.filter((inv) => inv.status === "pending");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto p-3 sm:p-6 max-w-4xl">
          <Skeleton className="h-8 w-48 mb-6" />
          <div className="space-y-3">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto p-3 sm:p-6 max-w-4xl">
        <div className="mb-4">
          <Button
            variant="ghost"
            className="gap-2 mb-4"
            onClick={() => setLocation("/")}
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold font-accent" data-testid="text-invitations-title">
            Invitations
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {pendingInvitations.length} pending invitation{pendingInvitations.length !== 1 ? "s" : ""}
          </p>
        </div>

        {pendingInvitations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Mail className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-2">No pending invitations</p>
              <p className="text-sm text-muted-foreground">
                When someone invites you to join a pardner group, it will appear here
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {pendingInvitations.map((invitation) => (
              <Card key={invitation.id} data-testid={`invitation-${invitation.id}`}>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <CardTitle className="text-base sm:text-lg">
                      Pardner Group #{invitation.groupId}
                    </CardTitle>
                    <Badge variant="secondary" className="w-fit">Pending</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-muted-foreground">Invited by:</span>
                      <span className="font-medium">{invitation.invitedBy}</span>
                    </div>
                    {invitation.message && (
                      <div className="flex items-start gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="text-muted-foreground">Message:</span>
                          <p className="text-sm mt-1">{invitation.message}</p>
                        </div>
                      </div>
                    )}
                    {invitation.position && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Position:</span>
                        <span className="font-medium">#{invitation.position}</span>
                      </div>
                    )}
                    {invitation.createdAt && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-muted-foreground">Received:</span>
                        <span className="font-medium">
                          {new Date(invitation.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <Button
                      className="w-full sm:w-auto gap-2"
                      onClick={() => setSelectedInvitation(invitation)}
                      disabled={acceptMutation.isPending || declineMutation.isPending}
                      data-testid={`button-accept-${invitation.id}`}
                    >
                      <Check className="h-4 w-4" />
                      Accept
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto gap-2"
                      onClick={() => declineMutation.mutate(invitation.id)}
                      disabled={acceptMutation.isPending || declineMutation.isPending}
                      data-testid={`button-decline-${invitation.id}`}
                    >
                      <X className="h-4 w-4" />
                      {declineMutation.isPending ? "Declining..." : "Decline"}
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full sm:w-auto"
                      onClick={() => setLocation(`/group/${invitation.groupId}`)}
                      data-testid={`button-view-group-${invitation.id}`}
                    >
                      View Group
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {selectedInvitation && (
          <AcceptInvitationDialog
            open={!!selectedInvitation}
            onOpenChange={(open) => !open && setSelectedInvitation(null)}
            groupId={selectedInvitation.groupId}
            invitationId={selectedInvitation.id}
            onAccept={() =>
              acceptMutation.mutate({ invitationId: selectedInvitation.id, groupId: selectedInvitation.groupId })
            }
            onDecline={() => declineMutation.mutate(selectedInvitation.id)}
            isAccepting={acceptMutation.isPending}
            isDeclining={declineMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
