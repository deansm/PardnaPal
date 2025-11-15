import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, TrendingUp, AlertCircle } from "lucide-react";

interface PlanLimitsResponse {
  plan: {
    planName: string;
    maxGroups: number | null;
    maxMembersPerGroup: number | null;
    prioritySupport: boolean;
    bankerTools: boolean;
    insuranceOptions: boolean;
    whiteLabel: boolean;
    transactionFeePercent: string;
  };
  usage: {
    groupsCreated: number;
  };
}

interface UpgradePromptProps {
  type: 'group-limit' | 'member-limit' | 'feature-locked';
  feature?: string;
  currentValue?: number;
  limitValue?: number;
}

export function UpgradePrompt({ type, feature, currentValue, limitValue }: UpgradePromptProps) {
  const [, navigate] = useLocation();

  const { data: limits } = useQuery<PlanLimitsResponse>({
    queryKey: ['/api/user/plan-limits'],
  });

  const getMessage = () => {
    switch (type) {
      case 'group-limit':
        return {
          title: 'Group Limit Reached',
          description: `You've reached the maximum of ${limitValue} groups on the ${limits?.plan.planName} plan. Upgrade to create unlimited groups.`,
          icon: AlertCircle,
        };
      case 'member-limit':
        return {
          title: 'Member Limit Reached',
          description: `Your plan allows up to ${limitValue} members per group. Upgrade to add unlimited members.`,
          icon: AlertCircle,
        };
      case 'feature-locked':
        return {
          title: `${feature} Requires Upgrade`,
          description: `This feature is available on Pro and Enterprise plans. Upgrade to unlock ${feature}.`,
          icon: Crown,
        };
      default:
        return {
          title: 'Upgrade Required',
          description: 'Upgrade your plan to unlock this feature.',
          icon: TrendingUp,
        };
    }
  };

  const message = getMessage();
  const IconComponent = message.icon;

  return (
    <Card className="p-6 border-primary/50 bg-primary/5" data-testid="card-upgrade-prompt">
      <div className="flex items-start gap-4">
        <div className="shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <IconComponent className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-semibold" data-testid="text-upgrade-title">
              {message.title}
            </h3>
            <Badge variant="outline" className="bg-primary/10">
              {limits?.plan.planName || 'Free'} Plan
            </Badge>
          </div>
          <p className="text-sm text-secondary-foreground mb-4" data-testid="text-upgrade-description">
            {message.description}
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <Button
              onClick={() => navigate('/pricing')}
              data-testid="button-view-plans"
            >
              <Crown className="h-4 w-4 mr-2" />
              View Plans
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/pricing')}
              data-testid="button-upgrade-now"
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      </div>

      {type === 'group-limit' && limits && (
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">Current usage:</span>
            <span className="font-medium">
              {limits.usage.groupsCreated} / {limits.plan.maxGroups || '∞'} groups
            </span>
          </div>
        </div>
      )}

      {type === 'member-limit' && currentValue !== undefined && limitValue !== undefined && (
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">Group members:</span>
            <span className="font-medium">
              {currentValue} / {limitValue} members
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}

export function PlanLimitsBanner() {
  const [, navigate] = useLocation();

  const { data: limits } = useQuery<PlanLimitsResponse>({
    queryKey: ['/api/user/plan-limits'],
  });

  if (!limits) return null;

  const { plan, usage } = limits;
  const isNearLimit = plan.maxGroups && usage.groupsCreated >= plan.maxGroups * 0.8;
  const isAtLimit = plan.maxGroups && usage.groupsCreated >= plan.maxGroups;

  if (!isNearLimit || plan.planName !== 'free') return null;

  return (
    <div
      className={`p-4 mb-6 rounded-md ${
        isAtLimit ? 'bg-destructive/10 border border-destructive/50' : 'bg-accent/20 border border-accent'
      }`}
      data-testid="banner-plan-limits"
    >
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          {isAtLimit ? (
            <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
          ) : (
            <TrendingUp className="h-5 w-5 text-accent-foreground shrink-0" />
          )}
          <div>
            <p className="font-medium">
              {isAtLimit ? 'Group limit reached' : `You're using ${usage.groupsCreated} of ${plan.maxGroups} groups`}
            </p>
            <p className="text-sm text-secondary-foreground">
              {isAtLimit
                ? 'Upgrade to Pro for unlimited groups and no transaction fees'
                : 'Upgrade to unlock unlimited groups'}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => navigate('/pricing')}
          data-testid="button-upgrade-banner"
        >
          <Crown className="h-4 w-4 mr-2" />
          Upgrade
        </Button>
      </div>
    </div>
  );
}
