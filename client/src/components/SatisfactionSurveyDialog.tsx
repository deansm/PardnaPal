import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ThumbsUp, MessageSquare } from "lucide-react";

interface SatisfactionSurveyDialogProps {
  trigger?: React.ReactNode;
}

export default function SatisfactionSurveyDialog({ trigger }: SatisfactionSurveyDialogProps) {
  const [open, setOpen] = useState(false);
  const [npsScore, setNpsScore] = useState<number | null>(null);
  const [wouldRecommend, setWouldRecommend] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState("");
  const { toast } = useToast();

  const submitSurveyMutation = useMutation({
    mutationFn: async (data: {
      surveyType: string;
      npsScore?: number;
      wouldRecommend?: boolean;
      feedback?: string;
    }) => {
      return await apiRequest("POST", "/api/surveys", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/satisfaction-analytics'] });
      toast({
        title: "Survey submitted",
        description: "Thank you for your valuable feedback!",
      });
      
      // Reset form
      setNpsScore(null);
      setWouldRecommend(null);
      setFeedback("");
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit survey",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (npsScore === null) {
      toast({
        title: "Required field",
        description: "Please select a rating before submitting",
        variant: "destructive",
      });
      return;
    }

    submitSurveyMutation.mutate({
      surveyType: "nps",
      npsScore,
      wouldRecommend: wouldRecommend ?? undefined,
      feedback: feedback.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" data-testid="button-satisfaction-survey">
            <MessageSquare className="h-4 w-4 mr-2" />
            Share Feedback
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" data-testid="dialog-satisfaction-survey">
        <DialogHeader>
          <DialogTitle>Help Us Improve</DialogTitle>
          <DialogDescription>
            Your feedback helps us build a better experience for everyone
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <label className="text-sm font-medium">
              How likely are you to recommend Pardna to a friend?
            </label>
            <div className="grid grid-cols-11 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setNpsScore(score)}
                  className={`h-10 rounded text-sm font-medium transition-all ${
                    npsScore === score
                      ? "bg-primary text-primary-foreground scale-110"
                      : "bg-muted hover:bg-muted/80"
                  }`}
                  data-testid={`button-nps-${score}`}
                >
                  {score}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-secondary-foreground">
              <span>Not likely</span>
              <span>Very likely</span>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium">
              Would you recommend Pardna to others?
            </label>
            <RadioGroup
              value={wouldRecommend === null ? undefined : wouldRecommend.toString()}
              onValueChange={(value) => setWouldRecommend(value === "true")}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="true" id="recommend-yes" data-testid="radio-recommend-yes" />
                <Label htmlFor="recommend-yes" className="cursor-pointer">
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="h-4 w-4 text-green-600" />
                    Yes, absolutely
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="false" id="recommend-no" data-testid="radio-recommend-no" />
                <Label htmlFor="recommend-no" className="cursor-pointer">
                  Not really
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <label htmlFor="feedback" className="text-sm font-medium">
              Additional Feedback (Optional)
            </label>
            <Textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us what we're doing well or what could be better..."
              rows={4}
              data-testid="textarea-feedback"
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleSubmit}
              disabled={submitSurveyMutation.isPending || npsScore === null}
              className="flex-1"
              data-testid="button-submit-survey"
            >
              {submitSurveyMutation.isPending ? "Submitting..." : "Submit Survey"}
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
