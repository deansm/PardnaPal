import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Star, MessageCircle, CheckCircle2, User } from "lucide-react";
import { format } from "date-fns";

interface Reference {
  id: number;
  referenceBy: string;
  referenceFor: string;
  groupId?: number;
  rating: number;
  trustworthinessRating: number;
  communicationRating: number;
  reliabilityRating: number;
  comment?: string;
  createdAt: string;
}

interface ReferenceSystemProps {
  userId: string;
  currentUserId?: string;
  groupId?: number;
  canGiveReference?: boolean;
  className?: string;
}

export default function ReferenceSystem({ 
  userId, 
  currentUserId, 
  groupId,
  canGiveReference = false, 
  className = "" 
}: ReferenceSystemProps) {
  const { toast } = useToast();
  const [showReferenceDialog, setShowReferenceDialog] = useState(false);
  const [rating, setRating] = useState(5);
  const [trustworthinessRating, setTrustworthinessRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [reliabilityRating, setReliabilityRating] = useState(5);
  const [comment, setComment] = useState("");

  const { data: references = [], isLoading } = useQuery<Reference[]>({
    queryKey: ["/api/references", userId],
    queryFn: async () => {
      const response = await fetch(`/api/references/${userId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch references');
      return response.json();
    },
  });

  const giveReferenceMutation = useMutation({
    mutationFn: async (data: { 
      referenceFor: string; 
      groupId?: number;
      rating: number; 
      trustworthinessRating: number;
      communicationRating: number;
      reliabilityRating: number;
      comment?: string;
    }) => {
      return await apiRequest("POST", "/api/references", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/references", userId] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "trust-score"] });
      toast({
        title: "Reference submitted",
        description: "Your endorsement has been added.",
      });
      setComment("");
      setRating(5);
      setTrustworthinessRating(5);
      setCommunicationRating(5);
      setReliabilityRating(5);
      setShowReferenceDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit reference. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (userId === currentUserId) {
      toast({
        title: "Error",
        description: "You cannot give yourself a reference",
        variant: "destructive",
      });
      return;
    }

    giveReferenceMutation.mutate({
      referenceFor: userId,
      groupId,
      rating,
      trustworthinessRating,
      communicationRating,
      reliabilityRating,
      comment: comment.trim() || undefined,
    });
  };

  const renderStars = (count: number, filled: number, onSelect?: (rating: number) => void, testIdPrefix?: string) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-${count <= 3 ? '3' : '4'} w-${count <= 3 ? '3' : '4'} ${
              star <= filled ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
            } ${onSelect ? "cursor-pointer hover:scale-110 transition-transform" : ""}`}
            onClick={() => onSelect?.(star)}
            data-testid={testIdPrefix ? `${testIdPrefix}-${star}` : undefined}
          />
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card className={className} data-testid="card-references-loading">
        <CardHeader>
          <div className="h-6 w-40 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  const averageRating = references.length > 0
    ? references.reduce((sum, ref) => sum + ref.rating, 0) / references.length
    : 0;

  const averageTrustworthiness = references.length > 0
    ? references.reduce((sum, ref) => sum + ref.trustworthinessRating, 0) / references.length
    : 0;

  const averageCommunication = references.length > 0
    ? references.reduce((sum, ref) => sum + ref.communicationRating, 0) / references.length
    : 0;

  const averageReliability = references.length > 0
    ? references.reduce((sum, ref) => sum + ref.reliabilityRating, 0) / references.length
    : 0;

  return (
    <Card className={className} data-testid="card-references">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg flex items-center gap-2" data-testid="title-references">
            <MessageCircle className="h-5 w-5" />
            References & Endorsements
          </CardTitle>
          <CardDescription data-testid="description-references">
            {references.length} reference{references.length !== 1 ? 's' : ''} from pardner group members
          </CardDescription>
        </div>
        {canGiveReference && currentUserId !== userId && (
          <Dialog open={showReferenceDialog} onOpenChange={setShowReferenceDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1" data-testid="button-give-reference">
                <Star className="h-3 w-3" />
                Give Reference
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-give-reference">
              <DialogHeader>
                <DialogTitle data-testid="title-dialog">Give Reference</DialogTitle>
                <DialogDescription data-testid="description-dialog">
                  Endorse this member based on your experience working together
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label data-testid="label-overall">Overall Rating</Label>
                  {renderStars(5, rating, setRating, "star-overall")}
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-semibold" data-testid="title-detailed">Detailed Ratings</h4>
                  
                  <div className="space-y-1">
                    <Label className="text-sm" data-testid="label-trustworthiness">Trustworthiness</Label>
                    {renderStars(5, trustworthinessRating, setTrustworthinessRating, "star-trustworthiness")}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-sm" data-testid="label-communication">Communication</Label>
                    {renderStars(5, communicationRating, setCommunicationRating, "star-communication")}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-sm" data-testid="label-reliability">Reliability</Label>
                    {renderStars(5, reliabilityRating, setReliabilityRating, "star-reliability")}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comment" data-testid="label-comment">Comment (Optional)</Label>
                  <Textarea
                    id="comment"
                    placeholder="Share your experience working with this member..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                    data-testid="textarea-comment"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSubmit}
                    disabled={giveReferenceMutation.isPending}
                    className="flex-1"
                    data-testid="button-submit-reference"
                  >
                    {giveReferenceMutation.isPending ? "Submitting..." : "Submit Reference"}
                  </Button>
                  <Button
                    onClick={() => setShowReferenceDialog(false)}
                    variant="outline"
                    data-testid="button-cancel-reference"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {references.length === 0 ? (
          <Alert data-testid="alert-no-references">
            <MessageCircle className="h-4 w-4" />
            <AlertDescription>
              No references yet. Build trust by participating in pardner groups.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {/* Average Ratings Summary */}
            <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg" data-testid="summary-ratings">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground" data-testid="label-avg-overall">Overall</p>
                {renderStars(5, Math.round(averageRating))}
                <p className="text-xs text-muted-foreground" data-testid="text-avg-overall">{averageRating.toFixed(1)}/5.0</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground" data-testid="label-avg-trustworthiness">Trustworthiness</p>
                {renderStars(3, Math.round(averageTrustworthiness * 3 / 5))}
                <p className="text-xs text-muted-foreground" data-testid="text-avg-trustworthiness">{averageTrustworthiness.toFixed(1)}/5.0</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground" data-testid="label-avg-communication">Communication</p>
                {renderStars(3, Math.round(averageCommunication * 3 / 5))}
                <p className="text-xs text-muted-foreground" data-testid="text-avg-communication">{averageCommunication.toFixed(1)}/5.0</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground" data-testid="label-avg-reliability">Reliability</p>
                {renderStars(3, Math.round(averageReliability * 3 / 5))}
                <p className="text-xs text-muted-foreground" data-testid="text-avg-reliability">{averageReliability.toFixed(1)}/5.0</p>
              </div>
            </div>

            {/* Individual References */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold" data-testid="title-individual">Individual References</h4>
              {references.map((reference) => (
                <div
                  key={reference.id}
                  className="border rounded-lg p-4 space-y-3"
                  data-testid={`reference-item-${reference.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium" data-testid={`text-by-${reference.id}`}>Anonymous Member</p>
                        <p className="text-xs text-muted-foreground" data-testid={`text-date-${reference.id}`}>
                          {format(new Date(reference.createdAt), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    {renderStars(5, reference.rating)}
                  </div>

                  {reference.comment && (
                    <p className="text-sm text-muted-foreground" data-testid={`text-comment-${reference.id}`}>
                      "{reference.comment}"
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1" data-testid={`label-trust-${reference.id}`}>Trust</p>
                      <div className="flex justify-center">
                        {renderStars(3, Math.round(reference.trustworthinessRating * 3 / 5))}
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1" data-testid={`label-comm-${reference.id}`}>Comm.</p>
                      <div className="flex justify-center">
                        {renderStars(3, Math.round(reference.communicationRating * 3 / 5))}
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1" data-testid={`label-reliable-${reference.id}`}>Reliable</p>
                      <div className="flex justify-center">
                        {renderStars(3, Math.round(reference.reliabilityRating * 3 / 5))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
