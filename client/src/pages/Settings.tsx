import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { User, Mail, Save, Shield, Bell, MessageSquare, Gift } from "lucide-react";
import type { User as UserType } from "@shared/schema";
import MemberVerification from "@/components/MemberVerification";
import { SMSPreferences } from "@/components/SMSPreferences";
import { TwoFactorSettings } from "@/components/TwoFactorSettings";
import { DataPrivacySettings } from "@/components/DataPrivacySettings";
import { ConsentManagement } from "@/components/ConsentManagement";
import { LocationSettings } from "@/components/LocationSettings";
import RateAppDialog from "@/components/RateAppDialog";
import SatisfactionSurveyDialog from "@/components/SatisfactionSurveyDialog";
import { ReferralDashboard } from "@/components/ReferralDashboard";
import { useLocation } from "wouter";

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
  });

  const { data: profile } = useQuery<UserType>({
    queryKey: ["/api/profile/me"],
    enabled: !!user,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { firstName?: string; lastName?: string }) => {
      return await apiRequest("PATCH", "/api/profile/me", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: "Your profile has been updated.",
      });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!formData.firstName.trim()) {
      toast({
        title: "Validation Error",
        description: "First name is required.",
        variant: "destructive",
      });
      return;
    }

    updateProfileMutation.mutate({
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
    });
  };

  const handleCancel = () => {
    setFormData({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      email: profile?.email || "",
    });
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold font-accent" data-testid="text-settings-title">
              Settings
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage your account settings and preferences
            </p>
          </div>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="profile" data-testid="tab-profile">
                <User className="h-4 w-4 mr-2" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="growth" data-testid="tab-growth">
                <Gift className="h-4 w-4 mr-2" />
                Growth
              </TabsTrigger>
              <TabsTrigger value="notifications" data-testid="tab-notifications">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="privacy" data-testid="tab-privacy">
                <Shield className="h-4 w-4 mr-2" />
                Privacy
              </TabsTrigger>
              <TabsTrigger value="security" data-testid="tab-security">
                <Shield className="h-4 w-4 mr-2" />
                Security
              </TabsTrigger>
              <TabsTrigger value="feedback" data-testid="tab-feedback">
                <MessageSquare className="h-4 w-4 mr-2" />
                Feedback
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Profile Information
                  </CardTitle>
                  <CardDescription>
                    Update your personal information that appears across the platform
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          value={isEditing ? formData.firstName : profile?.firstName || ""}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          disabled={!isEditing}
                          placeholder="Enter your first name"
                          data-testid="input-first-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          value={isEditing ? formData.lastName : profile?.lastName || ""}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          disabled={!isEditing}
                          placeholder="Enter your last name"
                          data-testid="input-last-name"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <Input
                          id="email"
                          type="email"
                          value={profile?.email || ""}
                          disabled
                          className="flex-1"
                          data-testid="input-email"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Email cannot be changed as it's linked to your authentication
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex gap-2 justify-end">
                    {!isEditing ? (
                      <Button
                        onClick={() => {
                          setFormData({
                            firstName: profile?.firstName || "",
                            lastName: profile?.lastName || "",
                            email: profile?.email || "",
                          });
                          setIsEditing(true);
                        }}
                        variant="outline"
                        data-testid="button-edit"
                      >
                        Edit Profile
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={handleCancel}
                          variant="outline"
                          data-testid="button-cancel"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSave}
                          disabled={updateProfileMutation.isPending}
                          className="gap-2"
                          data-testid="button-save"
                        >
                          <Save className="h-4 w-4" />
                          {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Account Information</CardTitle>
                  <CardDescription>
                    Your account details and authentication information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between py-2">
                    <span className="text-sm text-muted-foreground">User ID:</span>
                    <span className="text-sm font-mono" data-testid="text-user-id">{profile?.id}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-sm text-muted-foreground">Account Created:</span>
                    <span className="text-sm" data-testid="text-created-at">
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="growth" className="space-y-6">
              <ReferralDashboard />
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6">
              <SMSPreferences />
              
              <Card>
                <CardHeader>
                  <CardTitle>Email Notifications</CardTitle>
                  <CardDescription>
                    Manage your email notification preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Email notifications are currently enabled for critical events. More granular controls coming soon.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="privacy" className="space-y-6">
              <ConsentManagement />
              
              <DataPrivacySettings />

              <LocationSettings />
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Trust & Verification
                  </CardTitle>
                  <CardDescription>
                    Manage your identity verification and trust features
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border rounded-lg p-4 bg-muted/30">
                    <p className="text-sm mb-3">
                      Build trust within the pardna community by verifying your identity and viewing your trust metrics.
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => setLocation("/profile")}
                      className="w-full sm:w-auto gap-2"
                      data-testid="button-view-trust-profile"
                    >
                      <Shield className="h-4 w-4" />
                      View Full Trust Profile
                    </Button>
                  </div>
                  
                  <Separator />
                  
                  {user && (
                    <MemberVerification userId={user.id} isOwnProfile={true} />
                  )}
                </CardContent>
              </Card>

              <TwoFactorSettings />
            </TabsContent>

            <TabsContent value="feedback" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Share Your Feedback
                  </CardTitle>
                  <CardDescription>
                    Help us improve Pardna by sharing your experience and suggestions
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium mb-1">Rate the App</h4>
                        <p className="text-sm text-muted-foreground mb-3">
                          Share your experience with Pardna and help us build a better platform
                        </p>
                        <RateAppDialog />
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium mb-1">Take a Quick Survey</h4>
                        <p className="text-sm text-muted-foreground mb-3">
                          Tell us what you think and what we could do better
                        </p>
                        <SatisfactionSurveyDialog />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="bg-muted/30 p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Why Your Feedback Matters</h4>
                    <ul className="text-sm text-muted-foreground space-y-2">
                      <li className="flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>Helps us prioritize features and improvements</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>Improves the experience for the entire pardna community</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>Your voice helps shape the future of Pardna</span>
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}