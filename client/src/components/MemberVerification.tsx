import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Shield, Upload, CheckCircle2, XCircle, Clock, AlertTriangle, FileText } from "lucide-react";
import { format } from "date-fns";

interface MemberVerification {
  id: number;
  userId: string;
  documentType: "government_id" | "proof_of_address" | "employment" | "other";
  documentUrl: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  notes?: string;
}

interface MemberVerificationProps {
  userId: string;
  isOwnProfile?: boolean;
  className?: string;
}

export default function MemberVerification({ userId, isOwnProfile = false, className = "" }: MemberVerificationProps) {
  const { toast } = useToast();
  const [documentType, setDocumentType] = useState<string>("government_id");
  const [documentUrl, setDocumentUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);

  const { data: verifications = [], isLoading } = useQuery<MemberVerification[]>({
    queryKey: ["/api/users", userId, "verifications"],
    queryFn: async () => {
      const response = await fetch(`/api/users/${userId}/verifications`, {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 403) {
          return [];
        }
        throw new Error('Failed to fetch verifications');
      }
      return response.json();
    },
    enabled: isOwnProfile,
  });

  const submitVerificationMutation = useMutation({
    mutationFn: async (data: { verificationType: string; documentUrl: string; notes?: string }) => {
      return await apiRequest("POST", "/api/verifications", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "verifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/verifications"] });
      toast({
        title: "Verification submitted",
        description: "Your document has been submitted for review.",
      });
      setDocumentUrl("");
      setNotes("");
      setShowUploadForm(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit verification. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!documentUrl.trim()) {
      toast({
        title: "Error",
        description: "Please provide a document URL",
        variant: "destructive",
      });
      return;
    }

    submitVerificationMutation.mutate({
      verificationType: documentType,
      documentUrl: documentUrl.trim(),
      notes: notes.trim() || undefined,
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-[hsl(145,100%,35%)] text-white gap-1" data-testid={`badge-status-approved`}>
            <CheckCircle2 className="h-3 w-3" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive" className="gap-1" data-testid={`badge-status-rejected`}>
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="gap-1" data-testid={`badge-status-pending`}>
            <Clock className="h-3 w-3" />
            Pending Review
          </Badge>
        );
    }
  };

  const getDocumentTypeLabel = (type: string) => {
    switch (type) {
      case "government_id":
        return "Government ID";
      case "proof_of_address":
        return "Proof of Address";
      case "employment":
        return "Employment Verification";
      default:
        return "Other Document";
    }
  };

  if (!isOwnProfile) {
    const hasApprovedVerification = verifications.some(v => v.status === "approved");
    return (
      <div className={`flex items-center gap-2 ${className}`} data-testid="verification-badge">
        {hasApprovedVerification ? (
          <>
            <Shield className="h-4 w-4 text-[hsl(180,100%,35%)]" data-testid="icon-verified" />
            <span className="text-sm font-medium text-[hsl(180,100%,35%)]" data-testid="text-verified">
              Verified
            </span>
          </>
        ) : (
          <>
            <Shield className="h-4 w-4 text-muted-foreground" data-testid="icon-unverified" />
            <span className="text-sm text-muted-foreground" data-testid="text-unverified">
              Not Verified
            </span>
          </>
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <Card className={className} data-testid="card-verification-loading">
        <CardHeader>
          <div className="h-6 w-40 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  const hasApprovedVerification = verifications.some(v => v.status === "approved");

  return (
    <Card className={className} data-testid="card-verification">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg flex items-center gap-2" data-testid="title-verification">
            <Shield className="h-5 w-5" />
            Identity Verification
          </CardTitle>
          <CardDescription data-testid="description-verification">
            Upload documents to verify your identity for high-value groups
          </CardDescription>
        </div>
        {hasApprovedVerification && (
          <Badge className="bg-[hsl(180,100%,35%)] text-white" data-testid="badge-verified-main">
            Verified
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Info Alert */}
        <Alert data-testid="alert-info">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Verification is optional but may be required for certain high-value pardner groups. Approved documents are kept secure.
          </AlertDescription>
        </Alert>

        {/* Verification History */}
        {verifications.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold" data-testid="title-history">Verification History</h4>
            {verifications.map((verification) => (
              <div
                key={verification.id}
                className="border rounded-lg p-4 space-y-2"
                data-testid={`verification-item-${verification.id}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-sm" data-testid={`text-doc-type-${verification.id}`}>
                      {getDocumentTypeLabel(verification.documentType)}
                    </span>
                  </div>
                  {getStatusBadge(verification.status)}
                </div>
                <p className="text-xs text-muted-foreground" data-testid={`text-submitted-${verification.id}`}>
                  Submitted: {format(new Date(verification.submittedAt), "MMM d, yyyy")}
                </p>
                {verification.reviewedAt && (
                  <p className="text-xs text-muted-foreground" data-testid={`text-reviewed-${verification.id}`}>
                    Reviewed: {format(new Date(verification.reviewedAt), "MMM d, yyyy")}
                  </p>
                )}
                {verification.rejectionReason && (
                  <Alert variant="destructive" data-testid={`alert-rejection-${verification.id}`}>
                    <AlertDescription className="text-xs">
                      <strong>Rejection Reason:</strong> {verification.rejectionReason}
                    </AlertDescription>
                  </Alert>
                )}
                {verification.notes && (
                  <p className="text-xs text-muted-foreground" data-testid={`text-notes-${verification.id}`}>
                    <strong>Notes:</strong> {verification.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Upload Form */}
        {!showUploadForm ? (
          <Button
            onClick={() => setShowUploadForm(true)}
            variant="outline"
            className="w-full gap-2"
            data-testid="button-show-upload"
          >
            <Upload className="h-4 w-4" />
            Submit New Verification
          </Button>
        ) : (
          <div className="space-y-4 border rounded-lg p-4" data-testid="form-upload">
            <div className="space-y-2">
              <Label htmlFor="documentType" data-testid="label-doc-type">Document Type</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger id="documentType" data-testid="select-doc-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="government_id" data-testid="option-government-id">Government ID</SelectItem>
                  <SelectItem value="proof_of_address" data-testid="option-proof-of-address">Proof of Address</SelectItem>
                  <SelectItem value="employment" data-testid="option-employment">Employment Verification</SelectItem>
                  <SelectItem value="other" data-testid="option-other">Other Document</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="documentUrl" data-testid="label-doc-url">Document URL</Label>
              <input
                id="documentUrl"
                type="url"
                placeholder="https://example.com/document.pdf"
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="input-doc-url"
              />
              <p className="text-xs text-muted-foreground">
                Upload your document to a secure service (e.g., Google Drive, Dropbox) and paste the link here
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" data-testid="label-notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any additional information..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                data-testid="textarea-notes"
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleSubmit}
                disabled={submitVerificationMutation.isPending}
                className="flex-1 gap-2"
                data-testid="button-submit-verification"
              >
                <Upload className="h-4 w-4" />
                {submitVerificationMutation.isPending ? "Submitting..." : "Submit for Review"}
              </Button>
              <Button
                onClick={() => {
                  setShowUploadForm(false);
                  setDocumentUrl("");
                  setNotes("");
                }}
                variant="outline"
                data-testid="button-cancel-upload"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
