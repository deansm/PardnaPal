import { Switch, Route } from "wouter";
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
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/useAuth";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      <Route path="/calculator" component={Calculator} />
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={LandingPage} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/groups" component={Groups} />
          <Route path="/activity" component={Activity} />
          <Route path="/group/:id" component={GroupDetails} />
          <Route path="/create-group" component={CreateGroup} />
          <Route path="/profile" component={Profile} />
          <Route path="/invitations" component={Invitations} />
          <Route path="/settings" component={Settings} />
          <Route path="/notifications" component={Notifications} />
        </>
      )}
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