import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Shield, ShieldAlert } from "lucide-react";
import { Link } from "wouter";

export function TwoFactorPromptBanner() {
  return (
    <Alert className="mb-4 border-amber-500 bg-amber-50 dark:bg-amber-950 dark:border-amber-900" data-testid="alert-2fa-prompt">
      <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
      <div className="flex items-center justify-between flex-1 gap-3">
        <AlertDescription className="text-sm text-amber-900 dark:text-amber-100 flex-1">
          <span className="font-semibold">Action required:</span> Two-factor authentication is essential for protecting your financial transactions. Enable it now to secure your account.
        </AlertDescription>
        <div className="flex items-center gap-2">
          <Link href="/settings?tab=security">
            <Button
              size="sm"
              variant="default"
              className="bg-amber-600 hover-elevate active-elevate-2 dark:bg-amber-700"
              data-testid="button-enable-2fa-now"
            >
              <Shield className="h-4 w-4 mr-2" />
              Enable 2FA
            </Button>
          </Link>
        </div>
      </div>
    </Alert>
  );
}
