import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar, Shield, AlertTriangle, FileText, Lock, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const formSchema = z.object({
  dateOfBirth: z.string().refine((date) => {
    const birthDate = new Date(date);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age >= 18;
  }, "You must be 18 years or older to use Pardna"),
  acceptTerms: z.boolean().refine((val) => val === true, "You must accept the Terms of Service"),
  acceptPrivacy: z.boolean().refine((val) => val === true, "You must accept the Privacy Policy"),
});

export default function ComplianceOnboarding({ onComplete }: { onComplete: () => void }) {
  const [currentTab, setCurrentTab] = useState("welcome");
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      dateOfBirth: "",
      acceptTerms: false,
      acceptPrivacy: false,
    },
  });

  const handleCancel = async () => {
    if (confirm("Are you sure you want to cancel? You'll need to complete this setup to use Pardna's financial features. You'll be logged out.")) {
      try {
        // Call logout endpoint which will redirect
        window.location.replace("/api/logout");
      } catch (error) {
        console.error("Error during logout:", error);
        // Fallback: just redirect to homepage
        window.location.replace("/");
      }
    }
  };

  const submitCompliance = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      try {
        console.log("Starting compliance submission...");
        
        // Submit age verification
        const ageResponse = await apiRequest("POST", "/api/compliance/verify-age", { 
          dateOfBirth: values.dateOfBirth 
        });
        console.log("Age verification response:", ageResponse);

        // Accept terms of service
        const termsResponse = await apiRequest("POST", "/api/compliance/accept-terms");
        console.log("Terms acceptance response:", termsResponse);

        // Accept privacy policy
        const privacyResponse = await apiRequest("POST", "/api/compliance/accept-privacy");
        console.log("Privacy acceptance response:", privacyResponse);

        return { success: true };
      } catch (error) {
        console.error("Compliance submission error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Compliance submission successful, calling onComplete");
      queryClient.invalidateQueries({ queryKey: ["/api/compliance/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Welcome to Pardna!",
        description: "Your compliance verification is complete.",
      });
      // Call onComplete after a short delay to ensure state updates
      setTimeout(() => {
        onComplete();
      }, 100);
    },
    onError: (error: any) => {
      console.error("Compliance submission failed:", error);
      toast({
        title: "Verification Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    console.log("Submitting compliance with values:", values);
    
    // Ensure all fields are filled
    if (!values.dateOfBirth || !values.acceptTerms || !values.acceptPrivacy) {
      toast({
        title: "Incomplete Form",
        description: "Please complete all required fields",
        variant: "destructive",
      });
      return;
    }
    
    submitCompliance.mutate(values);
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <CardTitle>Complete Your Account Setup</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCancel}
              data-testid="button-cancel-onboarding"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>
            We need to verify a few details to ensure Pardna is safe and compliant for everyone.
          </CardDescription>
        </CardHeader>

        <Tabs value={currentTab} onValueChange={setCurrentTab}>
          <TabsList className="grid w-full grid-cols-4 mx-6 max-w-[calc(100%-3rem)]">
            <TabsTrigger value="welcome" data-testid="tab-welcome">Welcome</TabsTrigger>
            <TabsTrigger value="age" data-testid="tab-age">Age</TabsTrigger>
            <TabsTrigger value="terms" data-testid="tab-terms">Terms</TabsTrigger>
            <TabsTrigger value="privacy" data-testid="tab-privacy">Privacy</TabsTrigger>
          </TabsList>

          <CardContent className="pt-6">
            <TabsContent value="welcome" className="space-y-4">
              <div className="space-y-4">
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Important Financial Disclaimer:</strong> Pardna groups are based on trust and 
                    mutual accountability. Funds are not FDIC insured, and we cannot guarantee the performance 
                    of group members. Please only participate with amounts you can afford to commit.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <h3 className="font-semibold">What we need from you:</h3>
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <Calendar className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Age Verification</p>
                        <p className="text-sm text-muted-foreground">
                          You must be 18 or older to participate in financial groups
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Terms of Service</p>
                        <p className="text-sm text-muted-foreground">
                          Our rules for using the platform safely and responsibly
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Lock className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Privacy Policy</p>
                        <p className="text-sm text-muted-foreground">
                          How we protect and use your personal information
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={() => setCurrentTab("age")} 
                  className="w-full"
                  data-testid="button-get-started"
                >
                  Get Started
                </Button>
              </div>
            </TabsContent>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <TabsContent value="age" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="dateOfBirth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date of Birth</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                            max={new Date().toISOString().split('T')[0]}
                            data-testid="input-date-of-birth"
                          />
                        </FormControl>
                        <FormDescription>
                          You must be 18 years or older to use Pardna. Your date of birth helps us verify your age.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Alert>
                    <AlertDescription>
                      We take age verification seriously to comply with financial regulations and protect minors 
                      from financial commitments they cannot legally make.
                    </AlertDescription>
                  </Alert>

                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => setCurrentTab("welcome")}
                      data-testid="button-back-age"
                    >
                      Back
                    </Button>
                    <Button 
                      type="button"
                      onClick={() => {
                        const dateValue = form.getValues("dateOfBirth");
                        if (dateValue) {
                          form.trigger("dateOfBirth").then((isValid) => {
                            if (isValid) {
                              setCurrentTab("terms");
                            }
                          });
                        } else {
                          form.setError("dateOfBirth", {
                            message: "Please enter your date of birth"
                          });
                        }
                      }}
                      className="flex-1"
                      data-testid="button-continue-age"
                    >
                      Continue
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="terms" className="space-y-4">
                  <ScrollArea className="h-[300px] rounded-lg border p-4">
                    <div className="space-y-4 text-sm">
                      <h3 className="font-semibold text-base">Terms of Service Summary</h3>
                      <p>By using Pardna, you agree to:</p>
                      <ul className="list-disc pl-5 space-y-2">
                        <li>Be at least 18 years of age</li>
                        <li>Provide accurate information</li>
                        <li>Honor your financial commitments to groups</li>
                        <li>Not use the service for illegal activities</li>
                        <li>Understand that funds are not FDIC insured</li>
                        <li>Accept that Pardna does not guarantee member performance</li>
                      </ul>
                      <p className="text-muted-foreground">
                        <a 
                          href="/terms" 
                          target="_blank" 
                          className="underline hover:text-foreground"
                          data-testid="link-full-terms"
                        >
                          Read full Terms of Service
                        </a>
                      </p>
                    </div>
                  </ScrollArea>

                  <FormField
                    control={form.control}
                    name="acceptTerms"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-accept-terms"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            I have read and accept the Terms of Service
                          </FormLabel>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => setCurrentTab("age")}
                      data-testid="button-back-terms"
                    >
                      Back
                    </Button>
                    <Button 
                      type="button"
                      onClick={() => {
                        form.trigger("acceptTerms").then((isValid) => {
                          if (isValid) {
                            setCurrentTab("privacy");
                          }
                        });
                      }}
                      className="flex-1"
                      disabled={!form.watch("acceptTerms")}
                      data-testid="button-continue-terms"
                    >
                      Continue
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="privacy" className="space-y-4">
                  <ScrollArea className="h-[300px] rounded-lg border p-4">
                    <div className="space-y-4 text-sm">
                      <h3 className="font-semibold text-base">Privacy Policy Summary</h3>
                      <p>We collect and use your information to:</p>
                      <ul className="list-disc pl-5 space-y-2">
                        <li>Provide and maintain the pardner group service</li>
                        <li>Process financial transactions within groups</li>
                        <li>Calculate and display trust scores</li>
                        <li>Send notifications about group activities</li>
                        <li>Verify identity and prevent fraud</li>
                        <li>Comply with legal obligations</li>
                      </ul>
                      <p>Your rights include:</p>
                      <ul className="list-disc pl-5 space-y-2">
                        <li>Access and export your data</li>
                        <li>Request deletion of your account</li>
                        <li>Control consent preferences</li>
                        <li>Data portability</li>
                      </ul>
                      <p className="text-muted-foreground">
                        <a 
                          href="/privacy" 
                          target="_blank" 
                          className="underline hover:text-foreground"
                          data-testid="link-full-privacy"
                        >
                          Read full Privacy Policy
                        </a>
                      </p>
                    </div>
                  </ScrollArea>

                  <FormField
                    control={form.control}
                    name="acceptPrivacy"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-accept-privacy"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            I have read and accept the Privacy Policy
                          </FormLabel>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => setCurrentTab("terms")}
                      data-testid="button-back-privacy"
                    >
                      Back
                    </Button>
                    <Button 
                      type="submit"
                      className="flex-1"
                      disabled={!form.watch("acceptPrivacy") || submitCompliance.isPending}
                      data-testid="button-complete-onboarding"
                    >
                      {submitCompliance.isPending ? "Verifying..." : "Complete Setup"}
                    </Button>
                  </div>
                </TabsContent>
              </form>
            </Form>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}