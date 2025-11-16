import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Copy, Share2, Check } from "lucide-react";

interface SocialShareDialogProps {
  title: string;
  message: string;
  url: string;
  children?: React.ReactNode;
  trigger?: React.ReactNode;
}

export function SocialShareDialog({
  title,
  message,
  url,
  children,
  trigger,
}: SocialShareDialogProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  const canUseWebShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleShare = async () => {
    // Try Web Share API first (mobile-friendly)
    if (canUseWebShare) {
      try {
        await navigator.share({
          title,
          text: message,
          url,
        });
        toast({
          title: "Shared successfully",
          description: "Thank you for spreading the word!",
        });
        setOpen(false);
      } catch (error) {
        // User cancelled or error occurred
        if (error instanceof Error && error.name !== "AbortError") {
          handleCopyLink();
        }
      }
    } else {
      // Fallback to copying to clipboard
      handleCopyLink();
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({
        title: "Link copied!",
        description: "Share link has been copied to clipboard.",
      });
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || children || (
          <Button variant="outline" size="sm" data-testid="button-share">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-social-share">
        <DialogHeader>
          <DialogTitle data-testid="text-share-title">{title}</DialogTitle>
          <DialogDescription data-testid="text-share-description">
            {message}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
            <code className="flex-1 text-sm break-all" data-testid="text-share-url">
              {url}
            </code>
          </div>

          <div className="flex gap-2">
            {canUseWebShare ? (
              <>
                <Button
                  onClick={handleShare}
                  className="flex-1"
                  data-testid="button-native-share"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
                <Button
                  onClick={handleCopyLink}
                  variant="outline"
                  className="flex-1"
                  data-testid="button-copy-link"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Link
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button
                onClick={handleCopyLink}
                className="w-full"
                data-testid="button-copy-link"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy to Clipboard
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
