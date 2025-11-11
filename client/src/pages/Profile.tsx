import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserProfile, MemberMetric } from "@shared/schema";
import { Edit, Star, TrendingUp, Calendar, DollarSign, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import TrustScoreDisplay from "@/components/TrustScoreDisplay";
import MemberVerification from "@/components/MemberVerification";
import BlacklistManagement from "@/components/BlacklistManagement";
import ReferenceSystem from "@/components/ReferenceSystem";

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile/me"],
  });

  const { data: metrics, isLoading: metricsLoading } = useQuery<MemberMetric[]>({
    queryKey: ["/api/users/me/metrics"],
    enabled: !!profile,
  });

  if (profileLoading) {
    return (
      <div className="container mx-auto p-3 sm:p-6 max-w-4xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/dashboard")}
          className="mb-4"
          data-testid="button-back-to-dashboard"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-6">
          <Skeleton className="h-16 w-16 sm:h-20 sm:w-20 rounded-full" />
          <div className="flex-1 space-y-2 w-full">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      </div>
    );
  }

  const displayName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : user?.email?.split("@")[0] || "User";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  const totalGroups = metrics?.length || 0;
  const avgTrustScore = profile?.trustScore ? parseFloat(profile.trustScore) : 0;
  const totalPaid = metrics?.reduce((sum, m) => sum + (parseFloat(m.totalContributed || "0")), 0) || 0;
  const onTimeRate = metrics?.length
    ? Math.round(
        (metrics.reduce((sum, m) => sum + (m.onTimePayments || 0), 0) /
          metrics.reduce((sum, m) => sum + (m.totalPayments || 0), 1)) *
          100
      )
    : 0;

  return (
    <div className="container mx-auto p-3 sm:p-6 max-w-4xl">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLocation("/dashboard")}
        className="mb-4"
        data-testid="button-back-to-dashboard"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-6">
        <Avatar className="h-16 w-16 sm:h-20 sm:w-20">
          <AvatarImage src={user?.profileImageUrl || undefined} alt={displayName} />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h1 className="text-xl sm:text-2xl font-bold">{displayName}</h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          {profile?.phone && (
            <p className="text-sm text-muted-foreground">{profile.phone}</p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsEditing(!isEditing)}
          data-testid="button-edit-profile"
        >
          <Edit className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <Card data-testid="card-trust-score">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Trust Score</CardTitle>
            <Star className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold" data-testid="text-trust-score">
              {avgTrustScore.toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">Overall score</p>
          </CardContent>
        </Card>

        <Card data-testid="card-groups">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Groups</CardTitle>
            <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold" data-testid="text-total-groups">
              {totalGroups}
            </div>
            <p className="text-xs text-muted-foreground">Active pardners</p>
          </CardContent>
        </Card>

        <Card data-testid="card-on-time">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">On-Time</CardTitle>
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold" data-testid="text-on-time-rate">
              {onTimeRate}%
            </div>
            <p className="text-xs text-muted-foreground">Payment rate</p>
          </CardContent>
        </Card>

        <Card data-testid="card-total-paid">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Paid</CardTitle>
            <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold" data-testid="text-total-paid">
              ${totalPaid.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">All groups</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4" data-testid="tabs-profile">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="trust" data-testid="tab-trust">Trust & Verification</TabsTrigger>
          <TabsTrigger value="references" data-testid="tab-references">References</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6" data-testid="content-overview">
          {metricsLoading ? (
            <Skeleton className="h-64" />
          ) : metrics && metrics.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Participation History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {metrics.map((metric) => (
                    <div
                      key={metric.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3 rounded-lg border"
                      data-testid={`metric-${metric.groupId}`}
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium">Group #{metric.groupId}</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {metric.totalPayments || 0} payments
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {metric.onTimePayments || 0} on-time
                          </Badge>
                          {metric.latePayments ? (
                            <Badge variant="destructive" className="text-xs">
                              {metric.latePayments} late
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-green-600 flex-shrink-0" />
                        <span className="text-sm font-semibold" data-testid={`contributed-${metric.groupId}`}>
                          ${parseFloat(metric.totalContributed || "0").toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground text-center">
                  No participation history yet. Join a pardner group to start building your trust score!
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="trust" className="space-y-6" data-testid="content-trust">
          {user && (
            <>
              <TrustScoreDisplay userId={user.id} />
              <MemberVerification userId={user.id} isOwnProfile={true} />
              <BlacklistManagement userId={user.id} isOwnProfile={true} />
            </>
          )}
        </TabsContent>

        <TabsContent value="references" className="space-y-6" data-testid="content-references">
          {user && (
            <ReferenceSystem 
              userId={user.id} 
              currentUserId={user.id}
              canGiveReference={false}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
