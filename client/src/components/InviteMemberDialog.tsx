import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  currentMemberCount: number;
  totalMembers: number;
}

export default function InviteMemberDialog({
  open,
  onOpenChange,
  groupId,
  currentMemberCount,
  totalMembers,
}: InviteMemberDialogProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const inviteMemberMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const memberData = {
        groupId: parseInt(groupId),
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        position: currentMemberCount + 1,
        status: "active",
      };
      return await apiRequest("POST", `/api/groups/${groupId}/members`, memberData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "members"] });
      toast({
        title: "Member invited!",
        description: `${formData.name} has been added to the group.`,
      });
      setFormData({ name: "", email: "", phone: "" });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error inviting member",
        description: error.message || "Failed to invite member. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter the member's name.",
        variant: "destructive",
      });
      return;
    }
    inviteMemberMutation.mutate(formData);
  };

  const canAddMoreMembers = currentMemberCount < totalMembers;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-invite-member">
        <DialogHeader>
          <DialogTitle>Invite Group Member</DialogTitle>
          <DialogDescription>
            {canAddMoreMembers 
              ? `Add a new member to your pardner group. ${totalMembers - currentMemberCount} spots remaining.`
              : "This group is full. All member slots are filled."}
          </DialogDescription>
        </DialogHeader>
        
        {canAddMoreMembers ? (
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="Enter member's full name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  data-testid="input-member-name"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email (optional)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="member@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  data-testid="input-member-email"
                />
                <p className="text-xs text-muted-foreground">
                  Email is optional but recommended for notifications
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  data-testid="input-member-phone"
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={inviteMemberMutation.isPending}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={inviteMemberMutation.isPending}
                data-testid="button-submit-invite"
              >
                {inviteMemberMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Inviting...
                  </>
                ) : (
                  "Invite Member"
                )}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <DialogFooter>
            <Button
              onClick={() => onOpenChange(false)}
              data-testid="button-close"
            >
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
