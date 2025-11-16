import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SocialShareDialog } from "./SocialShareDialog";
import { Gift, Users, TrendingUp, Copy, Check, AlertCircle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface ReferralStats {
  referralCode: string;
  totalReferrals: number;
  successfulSignups: number;
  qualifiedReferrals: number;
  totalRewards: string;
  conversionRate: string;
}

export function ReferralDashboard() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: referralData, isLoading, error } = useQuery<ReferralStats>({
    queryKey: ["/api/referrals/my-code"],
  });

  const referralUrl = referralData?.referralCode
    ? `${window.location.origin}/?ref=${referralData.referralCode}`
    : "";

  const handleCopyCode = async () => {
    if (!referralData?.referralCode) return;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(referralData.referralCode);
        setCopied(true);
        toast({
          title: "Code copied!",
          description: "Your referral code has been copied to clipboard.",
        });
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback for insecure contexts
        toast({
          title: "Clipboard unavailable",
          description: "Please copy the code manually.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Referral Program
          </CardTitle>
          <CardDescription>Loading your referral stats...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 animate-pulse">
            <div className="h-12 bg-muted rounded"></div>
            <div className="grid grid-cols-4 gap-4">
              <div className="h-16 bg-muted rounded"></div>
              <div className="h-16 bg-muted rounded"></div>
              <div className="h-16 bg-muted rounded"></div>
              <div className="h-16 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Referral Program
          </CardTitle>
          <CardDescription>Failed to load referral stats</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Unable to load your referral data. Please try again later.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card data-testid="card-referral-dashboard">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Referral Program
          </CardTitle>
          <CardDescription>
            Invite friends to Pardna and earn rewards when they join and participate
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Referral Code Section */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Referral Code</label>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 p-3 bg-muted rounded-md">
                <code 
                  className="text-lg font-mono font-bold text-primary flex-1"
                  data-testid="text-referral-code"
                >
                  {referralData?.referralCode || "Loading..."}
                </code>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyCode}
                  data-testid="button-copy-referral-code"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <SocialShareDialog
                title="Invite Friends to Pardna"
                message={`Join me on Pardna and let's build wealth together! Use my referral code: ${referralData?.referralCode}`}
                url={referralUrl}
                trigger={
                  <Button data-testid="button-share-referral">
                    Share Code
                  </Button>
                }
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Share this code with friends when they sign up
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                <span className="text-xs">Total Referred</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-total-referrals">
                {referralData?.totalReferrals || 0}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                <span className="text-xs">Signups</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-successful-signups">
                {referralData?.successfulSignups || 0}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs">Conversion</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-conversion-rate">
                {referralData?.conversionRate || "0"}%
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Gift className="h-4 w-4" />
                <span className="text-xs">Rewards</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-total-rewards">
                ${referralData?.totalRewards || "0.00"}
              </p>
            </div>
          </div>

          {/* How it Works */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <h4 className="font-medium text-sm">How Referrals Work</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Share your referral code with friends and family</li>
              <li>• They sign up using your code during registration</li>
              <li>• Earn rewards when they create their first pardna group</li>
              <li>• Get bonus rewards when their groups successfully complete</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
