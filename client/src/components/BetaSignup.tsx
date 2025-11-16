import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertCircle, Sparkles, CheckCircle, LogOut } from "lucide-react";

const betaCodeSchema = z.object({
  code: z.string().min(1, "Beta code is required").toUpperCase(),
});

type BetaCodeFormValues = z.infer<typeof betaCodeSchema>;

interface BetaSignupProps {
  open: boolean;
}

export function BetaSignup({ open }: BetaSignupProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const form = useForm<BetaCodeFormValues>({
    resolver: zodResolver(betaCodeSchema),
    defaultValues: {
      code: "",
    },
  });

  const redeemCodeMutation = useMutation({
    mutationFn: async (data: BetaCodeFormValues) => {
      const response = await apiRequest("POST", "/api/beta/validate-code", data);
      return response.json();
    },
    onSuccess: (data) => {
      setSuccess(true);
      setError(null);
      toast({
        title: "Welcome to Pardna Beta!",
        description: `You can now create up to ${data.groupLimit || 3} pardna groups.`,
      });
      // Invalidate auth queries to refresh user status
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      }, 1500);
    },
    onError: (error: any) => {
      setError(error.message || "Failed to redeem beta code. Please try again.");
    },
  });

  const onSubmit = (data: BetaCodeFormValues) => {
    setError(null);
    redeemCodeMutation.mutate(data);
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/signout", {
        method: "POST",
        credentials: "include",
      });
      window.location.href = "/";
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        handleSignOut();
      }
    }} modal>
      <DialogContent 
        className="sm:max-w-[500px]" 
        data-testid="dialog-beta-signup"
      >
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <DialogTitle className="text-2xl" data-testid="text-beta-title">
              Welcome to Pardna Beta
            </DialogTitle>
          </div>
          <DialogDescription data-testid="text-beta-description">
            Enter your beta invite code to get started. Beta access gives you early access to Pardna with the ability to create up to 3 pardna groups.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel data-testid="label-beta-code">Beta Invite Code</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="BETA-XXXXXXXX"
                      className="font-mono uppercase"
                      data-testid="input-beta-code"
                      disabled={redeemCodeMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {success && (
              <Alert className="border-green-500 bg-green-50 dark:bg-green-950" data-testid="alert-beta-success">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700 dark:text-green-400">
                  Success! Redirecting you to the app...
                </AlertDescription>
              </Alert>
            )}

            {error && !success && (
              <Alert variant="destructive" data-testid="alert-beta-error">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Button
                type="submit"
                className="w-full"
                disabled={redeemCodeMutation.isPending || success}
                data-testid="button-redeem-code"
              >
                {redeemCodeMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {success ? "Success!" : "Redeem Beta Code"}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleSignOut}
                disabled={redeemCodeMutation.isPending || success}
                data-testid="button-sign-out"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
              
              <p className="text-sm text-muted-foreground text-center mt-2">
                Don't have a code?{" "}
                <a
                  href="mailto:support@pardna.com?subject=Beta Access Request"
                  className={`text-primary hover:underline ${redeemCodeMutation.isPending || success ? "pointer-events-none opacity-50" : ""}`}
                  data-testid="link-request-code"
                >
                  Request beta access
                </a>
              </p>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
