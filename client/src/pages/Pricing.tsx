import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Check, Crown, Zap, Shield, X } from "lucide-react";
import type { SubscriptionPlan, UserSubscription } from "@shared/schema";

interface CurrentSubscriptionResponse {
  subscription: UserSubscription | null;
  plan: SubscriptionPlan;
  status: string;
}

export default function Pricing() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);

  const { data: plans, isLoading: plansLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ['/api/subscriptions/plans'],
  });

  const { data: currentSub, isLoading: subLoading } = useQuery<CurrentSubscriptionResponse>({
    queryKey: ['/api/subscriptions/current'],
  });

  const createSubscription = useMutation({
    mutationFn: async (planId: number) => {
      const res = await apiRequest('POST', '/api/subscriptions/create', { planId });
      return await res.json();
    },
    onSuccess: (data: any) => {
      if (data.requiresPayment) {
        toast({
          title: "Subscription Created",
          description: "Complete payment to activate your subscription.",
        });
      } else {
        toast({
          title: "Success",
          description: "Your subscription is now active!",
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/subscriptions/current'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  const upgradeSubscription = useMutation({
    mutationFn: async (newPlanId: number) => {
      const res = await apiRequest('POST', '/api/subscriptions/upgrade', { newPlanId });
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Your subscription has been upgraded!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/subscriptions/current'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upgrade subscription",
        variant: "destructive",
      });
    },
  });

  const cancelSubscription = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/subscriptions/cancel');
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Subscription Cancelled",
        description: "Your subscription will be cancelled at the end of the billing period.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/subscriptions/current'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = (planId: number, planName: string) => {
    if (currentSub?.subscription) {
      upgradeSubscription.mutate(planId);
    } else {
      createSubscription.mutate(planId);
    }
  };

  const getPlanIcon = (planName: string) => {
    if (planName === 'free') return <Zap className="h-6 w-6" />;
    if (planName === 'pro') return <Shield className="h-6 w-6" />;
    if (planName === 'enterprise') return <Crown className="h-6 w-6" />;
    return <Zap className="h-6 w-6" />;
  };

  const isCurrentPlan = (planId: number) => {
    return currentSub?.plan?.id === planId;
  };

  if (plansLoading || subLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading pricing...</div>
      </div>
    );
  }

  const sortedPlans = plans?.sort((a, b) => a.sortOrder - b.sortOrder) || [];

  return (
    <div className="container mx-auto px-4 py-12 max-w-7xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
        <p className="text-lg text-secondary-foreground max-w-2xl mx-auto">
          Start with our free plan or upgrade to unlock powerful features for your pardna groups
        </p>
      </div>

      {currentSub?.subscription && (
        <Card className="p-4 mb-8 bg-accent/20">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm text-secondary-foreground">Current Plan</p>
              <p className="text-xl font-bold capitalize">{currentSub.plan.name}</p>
            </div>
            {currentSub.subscription.cancelAtPeriodEnd && (
              <Badge variant="destructive">Cancelling at period end</Badge>
            )}
          </div>
        </Card>
      )}

      <div className="grid md:grid-cols-3 gap-8 mb-12">
        {sortedPlans.map((plan) => {
          const isCurrent = isCurrentPlan(plan.id);
          const isPopular = plan.name === 'pro';

          return (
            <Card
              key={plan.id}
              className={`relative p-6 ${
                isPopular ? 'border-primary shadow-lg' : ''
              }`}
              data-testid={`card-plan-${plan.name}`}
            >
              {isPopular && (
                <Badge
                  className="absolute -top-3 left-1/2 -translate-x-1/2"
                  data-testid="badge-popular"
                >
                  Most Popular
                </Badge>
              )}

              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                  {getPlanIcon(plan.name)}
                </div>
                <h3 className="text-2xl font-bold capitalize mb-2" data-testid={`text-plan-name-${plan.name}`}>
                  {plan.name}
                </h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold" data-testid={`text-price-${plan.name}`}>
                    ${plan.priceMonthly}
                  </span>
                  <span className="text-secondary-foreground">/month</span>
                </div>
                <p className="text-sm text-secondary-foreground">
                  {plan.description}
                </p>
              </div>

              <ul className="space-y-3 mb-6">
                {plan.maxGroups === null ? (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Unlimited groups</span>
                  </li>
                ) : (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Up to {plan.maxGroups} groups</span>
                  </li>
                )}

                {plan.maxMembersPerGroup === null ? (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Unlimited members per group</span>
                  </li>
                ) : (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Up to {plan.maxMembersPerGroup} members per group</span>
                  </li>
                )}

                {plan.prioritySupport && (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Priority support</span>
                  </li>
                )}

                {plan.bankerTools && (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Advanced banker tools</span>
                  </li>
                )}

                {plan.insuranceOptions && (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">Insurance fund options</span>
                  </li>
                )}

                {plan.whiteLabel && (
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">White-label customization</span>
                  </li>
                )}

                {parseFloat(plan.transactionFeePercent || "0") > 0 && (
                  <li className="flex items-start gap-2">
                    <X className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                    <span className="text-sm text-destructive">
                      {plan.transactionFeePercent}% transaction fee
                    </span>
                  </li>
                )}
              </ul>

              <Button
                className="w-full"
                variant={isCurrent ? "outline" : "default"}
                disabled={isCurrent || createSubscription.isPending || upgradeSubscription.isPending}
                onClick={() => handleSubscribe(plan.id, plan.name)}
                data-testid={`button-subscribe-${plan.name}`}
              >
                {isCurrent
                  ? "Current Plan"
                  : currentSub?.subscription
                  ? "Upgrade to this plan"
                  : "Get Started"}
              </Button>
            </Card>
          );
        })}
      </div>

      {currentSub?.subscription && !currentSub.subscription.cancelAtPeriodEnd && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => cancelSubscription.mutate()}
            disabled={cancelSubscription.isPending}
            data-testid="button-cancel-subscription"
          >
            Cancel Subscription
          </Button>
        </div>
      )}

      <div className="mt-12 text-center text-sm text-secondary-foreground">
        <p>All plans include access to core pardna management features.</p>
        <p className="mt-2">Cancel anytime. No hidden fees.</p>
      </div>
    </div>
  );
}
