import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, ShieldAlert, Flag, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

interface BlacklistEntry {
  id: number;
  userId: string;
  reportedBy: string;
  groupId?: number;
  reason: string;
  severity: "low" | "medium" | "high" | "critical";
  isPlatformBan: boolean;
  evidenceUrl?: string;
  status: "active" | "resolved";
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
}

interface BlacklistManagementProps {
  userId: string;
  isOwnProfile?: boolean;
  groupId?: number;
  className?: string;
}

export default function BlacklistManagement({ userId, isOwnProfile = false, groupId, className = "" }: BlacklistManagementProps) {
  const { toast } = useToast();
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reason, setReason] = useState("");
  const [severity, setSeverity] = useState<string>("medium");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [isPlatformBan, setIsPlatformBan] = useState(false);

  const { data: blacklistEntries = [], isLoading } = useQuery<BlacklistEntry[]>({
    queryKey: ["/api/blacklist", userId],
    queryFn: async () => {
      const response = await fetch(`/api/blacklist/${userId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch blacklist entries');
      return response.json();
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (data: { userId: string; groupId?: number; reason: string; severity: string; isPlatformBan: boolean; evidenceUrl?: string }) => {
      return await apiRequest("POST", "/api/blacklist", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blacklist", userId] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "trust-score"] });
      toast({
        title: "Report submitted",
        description: "The member has been reported and will be reviewed.",
      });
      setReason("");
      setEvidenceUrl("");
      setShowReportDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleReport = () => {
    if (!reason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for the report",
        variant: "destructive",
      });
      return;
    }

    reportMutation.mutate({
      userId,
      groupId,
      reason: reason.trim(),
      severity,
      isPlatformBan,
      evidenceUrl: evidenceUrl.trim() || undefined,
    });
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return (
          <Badge variant="destructive" className="gap-1" data-testid={`badge-severity-critical`}>
            <ShieldAlert className="h-3 w-3" />
            Critical
          </Badge>
        );
      case "high":
        return (
          <Badge className="bg-orange-600 text-white gap-1" data-testid={`badge-severity-high`}>
            <AlertTriangle className="h-3 w-3" />
            High
          </Badge>
        );
      case "medium":
        return (
          <Badge className="bg-yellow-600 text-white gap-1" data-testid={`badge-severity-medium`}>
            <Flag className="h-3 w-3" />
            Medium
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="gap-1" data-testid={`badge-severity-low`}>
            <Flag className="h-3 w-3" />
            Low
          </Badge>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "resolved") {
      return (
        <Badge className="bg-[hsl(145,100%,35%)] text-white gap-1" data-testid={`badge-status-resolved`}>
          <CheckCircle2 className="h-3 w-3" />
          Resolved
        </Badge>
      );
    }
    return (
      <Badge variant="destructive" className="gap-1" data-testid={`badge-status-active`}>
        <XCircle className="h-3 w-3" />
        Active
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card className={className} data-testid="card-blacklist-loading">
        <CardHeader>
          <div className="h-6 w-40 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="h-24 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  const activeEntries = blacklistEntries.filter(e => e.status === "active");
  const hasActiveBlacklist = activeEntries.length > 0;

  if (!isOwnProfile) {
    return (
      <div className={`flex items-center gap-2 ${className}`} data-testid="blacklist-badge">
        {hasActiveBlacklist ? (
          <>
            <AlertTriangle className="h-4 w-4 text-destructive" data-testid="icon-blacklisted" />
            <span className="text-sm font-medium text-destructive" data-testid="text-blacklisted">
              Has Flags
            </span>
            <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-view-flags">
                  View
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="dialog-view-flags">
                <DialogHeader>
                  <DialogTitle data-testid="title-flags">Blacklist Flags</DialogTitle>
                  <DialogDescription data-testid="description-flags">
                    This member has the following active flags
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  {activeEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="border rounded-lg p-3 space-y-2"
                      data-testid={`flag-item-${entry.id}`}
                    >
                      <div className="flex items-center justify-between">
                        {getSeverityBadge(entry.severity)}
                        {entry.isPlatformBan && (
                          <Badge variant="destructive" data-testid={`badge-platform-ban-${entry.id}`}>
                            Platform Ban
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground" data-testid={`text-date-${entry.id}`}>
                        Reported: {format(new Date(entry.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4 text-[hsl(145,100%,35%)]" data-testid="icon-clean" />
            <span className="text-sm text-muted-foreground" data-testid="text-clean">
              No Flags
            </span>
            <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1" data-testid="button-report-member">
                  <Flag className="h-3 w-3" />
                  Report
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="dialog-report">
                <DialogHeader>
                  <DialogTitle data-testid="title-report">Report Member</DialogTitle>
                  <DialogDescription data-testid="description-report">
                    Report problematic behavior to help protect the community
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="severity" data-testid="label-severity">Severity</Label>
                    <Select value={severity} onValueChange={setSeverity}>
                      <SelectTrigger id="severity" data-testid="select-severity">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low" data-testid="option-severity-low">Low - Minor issue</SelectItem>
                        <SelectItem value="medium" data-testid="option-severity-medium">Medium - Concerning behavior</SelectItem>
                        <SelectItem value="high" data-testid="option-severity-high">High - Serious violation</SelectItem>
                        <SelectItem value="critical" data-testid="option-severity-critical">Critical - Fraudulent activity</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reason" data-testid="label-reason">Reason *</Label>
                    <Textarea
                      id="reason"
                      placeholder="Describe the issue..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={4}
                      data-testid="textarea-reason"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="evidenceUrl" data-testid="label-evidence">Evidence URL (Optional)</Label>
                    <input
                      id="evidenceUrl"
                      type="url"
                      placeholder="https://example.com/evidence.pdf"
                      value={evidenceUrl}
                      onChange={(e) => setEvidenceUrl(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      data-testid="input-evidence"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id="platformBan"
                      type="checkbox"
                      checked={isPlatformBan}
                      onChange={(e) => setIsPlatformBan(e.target.checked)}
                      className="h-4 w-4"
                      data-testid="checkbox-platform-ban"
                    />
                    <Label htmlFor="platformBan" className="text-sm" data-testid="label-platform-ban">
                      Recommend platform-wide ban
                    </Label>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleReport}
                      disabled={reportMutation.isPending}
                      className="flex-1"
                      variant="destructive"
                      data-testid="button-submit-report"
                    >
                      {reportMutation.isPending ? "Submitting..." : "Submit Report"}
                    </Button>
                    <Button
                      onClick={() => setShowReportDialog(false)}
                      variant="outline"
                      data-testid="button-cancel-report"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    );
  }

  return (
    <Card className={className} data-testid="card-blacklist">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2" data-testid="title-blacklist">
          <ShieldAlert className="h-5 w-5" />
          Blacklist Status
        </CardTitle>
        <CardDescription data-testid="description-blacklist">
          View any reports or flags on your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {blacklistEntries.length === 0 ? (
          <Alert data-testid="alert-no-flags">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              You have no blacklist entries. Keep up the good work!
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {blacklistEntries.map((entry) => (
              <div
                key={entry.id}
                className="border rounded-lg p-4 space-y-2"
                data-testid={`entry-item-${entry.id}`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  {getSeverityBadge(entry.severity)}
                  {getStatusBadge(entry.status)}
                  {entry.isPlatformBan && (
                    <Badge variant="destructive" data-testid={`badge-platform-${entry.id}`}>
                      Platform Ban
                    </Badge>
                  )}
                </div>
                <p className="text-sm" data-testid={`text-reason-${entry.id}`}>
                  <strong>Reason:</strong> {entry.reason}
                </p>
                <p className="text-xs text-muted-foreground" data-testid={`text-created-${entry.id}`}>
                  Reported: {format(new Date(entry.createdAt), "MMM d, yyyy")}
                </p>
                {entry.evidenceUrl && (
                  <a
                    href={entry.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline"
                    data-testid={`link-evidence-${entry.id}`}
                  >
                    View Evidence →
                  </a>
                )}
                {entry.status === "resolved" && entry.resolutionNotes && (
                  <Alert className="mt-2" data-testid={`alert-resolution-${entry.id}`}>
                    <AlertDescription className="text-xs">
                      <strong>Resolution:</strong> {entry.resolutionNotes}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
