import { useQuery } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign, 
  Users, 
  TrendingUp, 
  CreditCard, 
  UserPlus,
  Activity,
  Target,
  CheckCircle,
  Star,
  MessageSquare,
  ThumbsUp,
  AlertCircle
} from "lucide-react";

interface SubscriptionStats {
  totalRevenue: string;
  activeSubscriptions: number;
  freeUsers: number;
  proUsers: number;
  enterpriseUsers: number;
  totalFees: string;
  monthlyRecurringRevenue: string;
}

interface PlatformAnalytics {
  totalUsers: number;
  newUsers30d: number;
  activeUsers30d: number;
  retentionRate: string;
  activeGroups: number;
  completedGroups: number;
  totalGroups: number;
  groupCompletionRate: string;
  totalPayments: number;
  completedPayments: number;
  pendingPayments: number;
  latePayments: number;
  paymentCompletionRate: string;
  onTimePaymentRate: string;
}

interface RatingAnalytics {
  averageRating: string;
  totalRatings: number;
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  recentReviews: Array<{
    id: number;
    rating: number;
    review: string | null;
    createdAt: string;
  }>;
}

interface SatisfactionAnalytics {
  totalResponses: number;
  averageNPS: string;
  npsScore: string;
  averageSatisfaction: string;
  recommendationRate: string;
  topFeatureRequests: Array<{ feature: string; count: number }>;
  commonPainPoints: Array<{ painPoint: string; count: number }>;
}

export default function AdminDashboard() {
  const { data: subscriptionStats, isLoading: loadingSubscriptions } = useQuery<SubscriptionStats>({
    queryKey: ['/api/admin/subscription-stats'],
  });

  const { data: platformStats, isLoading: loadingPlatform } = useQuery<PlatformAnalytics>({
    queryKey: ['/api/admin/platform-analytics'],
  });

  const { data: ratingStats, isLoading: loadingRatings } = useQuery<RatingAnalytics>({
    queryKey: ['/api/admin/rating-analytics'],
  });

  const { data: satisfactionStats, isLoading: loadingSatisfaction } = useQuery<SatisfactionAnalytics>({
    queryKey: ['/api/admin/satisfaction-analytics'],
  });

  const isLoading = loadingSubscriptions || loadingPlatform || loadingRatings || loadingSatisfaction;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  // Check if app rating target is met (4.5+)
  const ratingTargetMet = parseFloat(ratingStats?.averageRating || '0') >= 4.5;
  
  // Check if payment completion target is met (95%+)
  const paymentTargetMet = parseFloat(platformStats?.paymentCompletionRate || '0') >= 95;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-admin-title">
            Admin Analytics Dashboard
          </h1>
          <p className="text-secondary-foreground">
            Comprehensive platform metrics, revenue tracking, and user insights
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="revenue" data-testid="tab-revenue">Revenue</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">Users & Retention</TabsTrigger>
            <TabsTrigger value="groups" data-testid="tab-groups">Groups & Payments</TabsTrigger>
            <TabsTrigger value="satisfaction" data-testid="tab-satisfaction">Satisfaction</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="p-6" data-testid="card-total-users">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Total Users</p>
                    <p className="text-2xl font-bold">{platformStats?.totalUsers || 0}</p>
                    <p className="text-xs text-secondary-foreground mt-1">
                      +{platformStats?.newUsers30d || 0} last 30 days
                    </p>
                  </div>
                  <div className="p-3 rounded-full bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-active-groups">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Active Groups</p>
                    <p className="text-2xl font-bold">{platformStats?.activeGroups || 0}</p>
                    <p className="text-xs text-secondary-foreground mt-1">
                      {platformStats?.completedGroups || 0} completed
                    </p>
                  </div>
                  <div className="p-3 rounded-full bg-accent/10">
                    <Activity className="h-5 w-5 text-accent" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-app-rating">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">App Rating</p>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{ratingStats?.averageRating || '0'}</p>
                      <Star className={`h-5 w-5 ${ratingTargetMet ? 'text-green-600' : 'text-yellow-600'}`} fill="currentColor" />
                    </div>
                    <p className="text-xs text-secondary-foreground mt-1">
                      {ratingStats?.totalRatings || 0} ratings
                    </p>
                  </div>
                  <div className="p-3 rounded-full bg-yellow-500/10">
                    <Star className="h-5 w-5 text-yellow-600" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-payment-completion">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Payment Completion</p>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{platformStats?.paymentCompletionRate || '0'}%</p>
                      {paymentTargetMet && <CheckCircle className="h-5 w-5 text-green-600" />}
                    </div>
                    <p className="text-xs text-secondary-foreground mt-1">
                      {platformStats?.onTimePaymentRate || '0'}% on-time
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${paymentTargetMet ? 'bg-green-500/10' : 'bg-yellow-500/10'}`}>
                    <Target className={`h-5 w-5 ${paymentTargetMet ? 'text-green-600' : 'text-yellow-600'}`} />
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle>Performance Targets</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Star className={`h-4 w-4 ${ratingTargetMet ? 'text-green-600' : 'text-yellow-600'}`} />
                      <span className="text-sm">App Rating (Target: 4.5+)</span>
                    </div>
                    <Badge variant={ratingTargetMet ? "default" : "secondary"} data-testid="badge-rating-target">
                      {ratingStats?.averageRating || '0'} / 5.0
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className={`h-4 w-4 ${paymentTargetMet ? 'text-green-600' : 'text-yellow-600'}`} />
                      <span className="text-sm">Payment Completion (Target: 95%+)</span>
                    </div>
                    <Badge variant={paymentTargetMet ? "default" : "secondary"} data-testid="badge-payment-target">
                      {platformStats?.paymentCompletionRate || '0'}%
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" />
                      <span className="text-sm">Group Completion Rate</span>
                    </div>
                    <Badge variant="outline" data-testid="badge-group-completion">
                      {platformStats?.groupCompletionRate || '0'}%
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-primary" />
                      <span className="text-sm">User Retention (30-day)</span>
                    </div>
                    <Badge variant="outline" data-testid="badge-retention">
                      {platformStats?.retentionRate || '0'}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle>User Satisfaction (NPS)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Net Promoter Score</span>
                    <Badge className="bg-primary/10 text-primary border-primary/20" data-testid="badge-nps">
                      {satisfactionStats?.npsScore || '0'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Average NPS Rating</span>
                    <span className="font-medium">{satisfactionStats?.averageNPS || '0'} / 10</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Would Recommend</span>
                    <span className="font-medium">{satisfactionStats?.recommendationRate || '0'}%</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Survey Responses</span>
                    <span className="font-medium">{satisfactionStats?.totalResponses || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="p-6" data-testid="card-mrr">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">MRR</p>
                    <p className="text-2xl font-bold">${subscriptionStats?.monthlyRecurringRevenue || '0'}</p>
                  </div>
                  <div className="p-3 rounded-full bg-primary/10">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-arr">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">ARR</p>
                    <p className="text-2xl font-bold">${subscriptionStats?.totalRevenue || '0'}</p>
                  </div>
                  <div className="p-3 rounded-full bg-accent/10">
                    <TrendingUp className="h-5 w-5 text-accent" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-transaction-fees">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Transaction Fees</p>
                    <p className="text-2xl font-bold">${subscriptionStats?.totalFees || '0'}</p>
                  </div>
                  <div className="p-3 rounded-full bg-destructive/10">
                    <CreditCard className="h-5 w-5 text-destructive" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-active-subs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Active Subscriptions</p>
                    <p className="text-2xl font-bold">{subscriptionStats?.activeSubscriptions || 0}</p>
                  </div>
                  <div className="p-3 rounded-full bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-6">
              <CardHeader className="pb-3">
                <CardTitle>User Distribution by Plan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Free</Badge>
                    <span className="text-sm text-secondary-foreground">Basic features</span>
                  </div>
                  <span className="font-medium" data-testid="text-free-users">
                    {subscriptionStats?.freeUsers || 0} users
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary/10 text-primary border-primary/20">Pro</Badge>
                    <span className="text-sm text-secondary-foreground">$4.99/month</span>
                  </div>
                  <span className="font-medium" data-testid="text-pro-users">
                    {subscriptionStats?.proUsers || 0} users
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-destructive/10 text-destructive border-destructive/20">Enterprise</Badge>
                    <span className="text-sm text-secondary-foreground">$19.99/month</span>
                  </div>
                  <span className="font-medium" data-testid="text-enterprise-users">
                    {subscriptionStats?.enterpriseUsers || 0} users
                  </span>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Total Users</span>
                    <span className="font-semibold" data-testid="text-total-users">
                      {(subscriptionStats?.freeUsers || 0) + (subscriptionStats?.proUsers || 0) + (subscriptionStats?.enterpriseUsers || 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users & Retention Tab */}
          <TabsContent value="users" className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="p-6" data-testid="card-new-users">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">New Users (30d)</p>
                    <p className="text-2xl font-bold">{platformStats?.newUsers30d || 0}</p>
                  </div>
                  <div className="p-3 rounded-full bg-green-500/10">
                    <UserPlus className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-active-users">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Active Users (30d)</p>
                    <p className="text-2xl font-bold">{platformStats?.activeUsers30d || 0}</p>
                  </div>
                  <div className="p-3 rounded-full bg-primary/10">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-retention-rate">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-secondary-foreground mb-2">Retention Rate</p>
                    <p className="text-2xl font-bold">{platformStats?.retentionRate || '0'}%</p>
                    <p className="text-xs text-secondary-foreground mt-1">30-day cohort</p>
                  </div>
                  <div className="p-3 rounded-full bg-accent/10">
                    <TrendingUp className="h-5 w-5 text-accent" />
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Groups & Payments Tab */}
          <TabsContent value="groups" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle>Group Analytics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Groups</span>
                    <Badge className="bg-primary/10 text-primary border-primary/20" data-testid="badge-active-groups">
                      {platformStats?.activeGroups || 0}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Completed Groups</span>
                    <Badge variant="outline" data-testid="badge-completed-groups">
                      {platformStats?.completedGroups || 0}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Groups</span>
                    <span className="font-medium">{platformStats?.totalGroups || 0}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Completion Rate</span>
                    <span className="font-semibold">{platformStats?.groupCompletionRate || '0'}%</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle>Payment Analytics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Completed Payments</span>
                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20" data-testid="badge-completed-payments">
                      {platformStats?.completedPayments || 0}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Pending Payments</span>
                    <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                      {platformStats?.pendingPayments || 0}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Late Payments</span>
                    <Badge className="bg-red-500/10 text-red-600 border-red-500/20">
                      {platformStats?.latePayments || 0}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Completion Rate</span>
                    <span className="font-semibold">{platformStats?.paymentCompletionRate || '0'}%</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">On-Time Rate</span>
                    <span className="font-semibold">{platformStats?.onTimePaymentRate || '0'}%</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Satisfaction Tab */}
          <TabsContent value="satisfaction" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-yellow-600" fill="currentColor" />
                    App Ratings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2">{ratingStats?.averageRating || '0'}</div>
                    <div className="flex items-center justify-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                          key={star} 
                          className={`h-5 w-5 ${
                            star <= Math.round(parseFloat(ratingStats?.averageRating || '0'))
                              ? 'text-yellow-600'
                              : 'text-muted'
                          }`}
                          fill={star <= Math.round(parseFloat(ratingStats?.averageRating || '0')) ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-secondary-foreground">
                      Based on {ratingStats?.totalRatings || 0} ratings
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = ratingStats?.ratingDistribution[stars as 5 | 4 | 3 | 2 | 1] || 0;
                      const total = ratingStats?.totalRatings || 1;
                      const percentage = (count / total) * 100;
                      
                      return (
                        <div key={stars} className="flex items-center gap-2">
                          <span className="text-sm w-8">{stars}★</span>
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-yellow-600" 
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-secondary-foreground w-12 text-right">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    User Feedback
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {satisfactionStats && satisfactionStats.topFeatureRequests && satisfactionStats.topFeatureRequests.length > 0 ? (
                    <>
                      <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                          <ThumbsUp className="h-4 w-4 text-green-600" />
                          Top Feature Requests
                        </h4>
                        <div className="space-y-2">
                          {satisfactionStats.topFeatureRequests.slice(0, 3).map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span>{item.feature}</span>
                              <Badge variant="outline">{item.count}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          Common Pain Points
                        </h4>
                        <div className="space-y-2">
                          {satisfactionStats.commonPainPoints.slice(0, 3).map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span>{item.painPoint}</span>
                              <Badge variant="outline">{item.count}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-secondary-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-2 text-muted" />
                      <p className="text-sm">No survey responses yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {ratingStats && ratingStats.recentReviews && ratingStats.recentReviews.length > 0 && (
              <Card className="p-6">
                <CardHeader className="pb-3">
                  <CardTitle>Recent Reviews</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ratingStats.recentReviews.slice(0, 5).map((review) => (
                    <div key={review.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center gap-2 mb-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star 
                            key={star}
                            className={`h-4 w-4 ${star <= review.rating ? 'text-yellow-600' : 'text-muted'}`}
                            fill={star <= review.rating ? 'currentColor' : 'none'}
                          />
                        ))}
                        <span className="text-xs text-secondary-foreground">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {review.review && (
                        <p className="text-sm">{review.review}</p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <div className="text-center text-sm text-secondary-foreground">
          <p>All analytics data is updated in real-time</p>
        </div>
      </div>
    </div>
  );
}
