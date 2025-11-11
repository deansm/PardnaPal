import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface TrustScoreBreakdown {
  score: number;
  punctualityScore: number;
  participationScore: number;
  completionScore: number;
  referenceBonus: number;
  blacklistPenalty: number;
  metrics: {
    totalPayments: number;
    onTimePayments: number;
    latePayments: number;
    groupsCompleted: number;
    groupsJoined: number;
    totalReferences: number;
    positiveReferences: number;
  };
}

interface TrustScoreDisplayProps {
  userId: string;
  compact?: boolean;
  className?: string;
}

export default function TrustScoreDisplay({ userId, compact = false, className = "" }: TrustScoreDisplayProps) {
  const { data: trustData, isLoading } = useQuery<TrustScoreBreakdown>({
    queryKey: ["/api/users", userId, "trust-score"],
    queryFn: async () => {
      const response = await fetch(`/api/users/${userId}/trust-score`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch trust score');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <Card className={className} data-testid="card-trust-score-loading">
        <CardHeader className="pb-3">
          <div className="h-6 w-32 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="h-24 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  if (!trustData) {
    return null;
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-[hsl(145,100%,35%)]";
    if (score >= 60) return "text-[hsl(180,100%,35%)]";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-500";
    return "text-destructive";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "Poor";
  };

  const scoreColor = getScoreColor(trustData.score);
  const scoreLabel = getScoreLabel(trustData.score);

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`} data-testid="trust-score-compact">
        <Shield className={`h-4 w-4 ${scoreColor}`} data-testid="icon-shield-compact" />
        <span className={`font-semibold ${scoreColor}`} data-testid="text-score-compact">
          {trustData.score}
        </span>
        <span className="text-xs text-muted-foreground" data-testid="text-label-compact">
          {scoreLabel}
        </span>
      </div>
    );
  }

  const punctualityPercent = trustData.metrics.totalPayments > 0
    ? (trustData.metrics.onTimePayments / trustData.metrics.totalPayments) * 100
    : 0;

  const completionRate = trustData.metrics.groupsJoined > 0
    ? (trustData.metrics.groupsCompleted / trustData.metrics.groupsJoined) * 100
    : 0;

  return (
    <Card className={className} data-testid="card-trust-score">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg" data-testid="title-trust-score">Trust Score</CardTitle>
          <CardDescription data-testid="description-trust-score">
            Based on payment history and participation
          </CardDescription>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className={`text-4xl font-bold ${scoreColor}`} data-testid="text-score-value">
            {trustData.score}
          </div>
          <Badge variant="secondary" className="text-xs" data-testid="badge-score-label">
            {scoreLabel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground" data-testid="text-overall-label">Overall Score</span>
            <span className="font-medium" data-testid="text-overall-value">{trustData.score}/100</span>
          </div>
          <Progress value={trustData.score} className="h-2" data-testid="progress-overall" />
        </div>

        {/* Breakdown */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold" data-testid="title-breakdown">Score Breakdown</h4>
          
          {/* Punctuality */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                <span data-testid="text-punctuality-label">Payment Punctuality</span>
              </div>
              <span className="font-medium" data-testid="text-punctuality-value">
                {punctualityPercent.toFixed(0)}%
              </span>
            </div>
            <Progress value={punctualityPercent} className="h-1.5" data-testid="progress-punctuality" />
            <p className="text-xs text-muted-foreground" data-testid="text-punctuality-detail">
              {trustData.metrics.onTimePayments} on-time / {trustData.metrics.totalPayments} total payments
            </p>
          </div>

          {/* Completion Rate */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span data-testid="text-completion-label">Group Completion</span>
              </div>
              <span className="font-medium" data-testid="text-completion-value">
                {completionRate.toFixed(0)}%
              </span>
            </div>
            <Progress value={completionRate} className="h-1.5" data-testid="progress-completion" />
            <p className="text-xs text-muted-foreground" data-testid="text-completion-detail">
              {trustData.metrics.groupsCompleted} completed / {trustData.metrics.groupsJoined} joined
            </p>
          </div>

          {/* References */}
          {trustData.metrics.totalReferences > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[hsl(180,100%,35%)]" />
                  <span data-testid="text-references-label">References</span>
                </div>
                <span className="font-medium" data-testid="text-references-value">
                  +{trustData.referenceBonus} points
                </span>
              </div>
              <p className="text-xs text-muted-foreground" data-testid="text-references-detail">
                {trustData.metrics.positiveReferences} positive / {trustData.metrics.totalReferences} total
              </p>
            </div>
          )}

          {/* Blacklist Penalty */}
          {trustData.blacklistPenalty < 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <span className="text-destructive" data-testid="text-penalty-label">Blacklist Penalty</span>
                </div>
                <span className="font-medium text-destructive" data-testid="text-penalty-value">
                  {trustData.blacklistPenalty} points
                </span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
