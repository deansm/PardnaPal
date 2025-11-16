import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LandingPage from "@/pages/LandingPage";
import Dashboard from "@/pages/Dashboard";
import Groups from "@/pages/Groups";
import Activity from "@/pages/Activity";
import GroupDetails from "@/pages/GroupDetails";
import CreateGroup from "@/pages/CreateGroup";
import Profile from "@/pages/Profile";
import Invitations from "@/pages/Invitations";
import Settings from "@/pages/Settings";
import Notifications from "@/pages/Notifications";
import Calculator from "@/pages/Calculator";
import SubmitPayment from "@/pages/SubmitPayment";
import TermsOfService from "@/pages/TermsOfService";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import Pricing from "@/pages/Pricing";
import AdminDashboard from "@/pages/AdminDashboard";
import NotFound from "@/pages/not-found";
import { BetaSignup } from "@/components/BetaSignup";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation('/');
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return null;
  }

  // Show beta signup modal if user is not a beta user - block access entirely
  const needsBetaAccess = !user?.isBetaUser;

  if (needsBetaAccess) {
    return <BetaSignup open={true} />;
  }

  return <Component {...rest} />;
}

function AdminProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  // Check admin access via API call
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      fetch('/api/admin/subscription-stats', {
        credentials: 'include',
      })
        .then(res => {
          if (res.status === 403) {
            setHasAccess(false);
            setLocation('/dashboard');
          } else if (res.ok) {
            setHasAccess(true);
          } else {
            setHasAccess(false);
            setLocation('/dashboard');
          }
        })
        .catch(() => {
          setHasAccess(false);
          setLocation('/dashboard');
        });
    } else if (!isLoading && !isAuthenticated) {
      setLocation('/');
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading || hasAccess === null) {
    return null;
  }

  if (!isAuthenticated || !hasAccess) {
    return null;
  }

  return <Component {...rest} />;
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('logged_out') === 'true') {
      queryClient.clear();
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <Switch>
      <Route path="/calculator" component={Calculator} />
      <Route path="/terms" component={TermsOfService} />
      <Route path="/privacy" component={PrivacyPolicy} />
      <Route path="/pricing" component={Pricing} />
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={LandingPage} />
      ) : (
        <Route path="/" component={Dashboard} />
      )}
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/groups">
        {() => <ProtectedRoute component={Groups} />}
      </Route>
      <Route path="/activity">
        {() => <ProtectedRoute component={Activity} />}
      </Route>
      <Route path="/group/:id">
        {(params) => <ProtectedRoute component={GroupDetails} params={params} />}
      </Route>
      <Route path="/create-group">
        {() => <ProtectedRoute component={CreateGroup} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={Profile} />}
      </Route>
      <Route path="/invitations">
        {() => <ProtectedRoute component={Invitations} />}
      </Route>
      <Route path="/settings">
        {() => <ProtectedRoute component={Settings} />}
      </Route>
      <Route path="/notifications">
        {() => <ProtectedRoute component={Notifications} />}
      </Route>
      <Route path="/submit-payment/:paymentId">
        {(params) => <ProtectedRoute component={SubmitPayment} params={params} />}
      </Route>
      <Route path="/admin">
        {() => <AdminProtectedRoute component={AdminDashboard} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;