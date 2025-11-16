import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface RateAppDialogProps {
  trigger?: React.ReactNode;
}

interface AppRating {
  id: number;
  userId: string;
  rating: number;
  review: string | null;
  createdAt: string;
}

export default function RateAppDialog({ trigger }: RateAppDialogProps) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [hoveredRating, setHoveredRating] = useState(0);
  const { toast } = useToast();

  // Fetch existing rating
  const { data: existingRating } = useQuery<AppRating | null>({
    queryKey: ['/api/ratings/my-rating'],
    enabled: open,
  });

  // Set existing values when data is loaded
  useEffect(() => {
    if (existingRating) {
      setRating(existingRating.rating);
      setReview(existingRating.review || "");
    }
  }, [existingRating]);

  const submitRatingMutation = useMutation({
    mutationFn: async (data: { rating: number; review?: string }) => {
      return await apiRequest("POST", "/api/ratings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ratings/my-rating'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rating-analytics'] });
      toast({
        title: existingRating ? "Rating updated" : "Rating submitted",
        description: "Thank you for your feedback!",
      });
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit rating",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    submitRatingMutation.mutate({
      rating,
      review: review.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" data-testid="button-rate-app">
            <Star className="h-4 w-4 mr-2" />
            Rate Pardna
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" data-testid="dialog-rate-app">
        <DialogHeader>
          <DialogTitle>
            {existingRating ? "Update Your Rating" : "Rate Pardna"}
          </DialogTitle>
          <DialogDescription>
            Help us improve by sharing your experience
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                  data-testid={`button-star-${star}`}
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= (hoveredRating || rating)
                        ? "text-yellow-600"
                        : "text-muted"
                    }`}
                    fill={star <= (hoveredRating || rating) ? "currentColor" : "none"}
                  />
                </button>
              ))}
              <span className="text-sm text-secondary-foreground ml-2">
                {rating} / 5
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="review" className="text-sm font-medium">
              Review (Optional)
            </label>
            <Textarea
              id="review"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Tell us what you think about Pardna..."
              rows={4}
              data-testid="textarea-review"
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleSubmit}
              disabled={submitRatingMutation.isPending}
              className="flex-1"
              data-testid="button-submit-rating"
            >
              {submitRatingMutation.isPending
                ? "Submitting..."
                : existingRating
                ? "Update Rating"
                : "Submit Rating"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
