import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { useMyProfile } from "@/hooks/use-profiles";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

// Pages
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import Feed from "@/pages/Feed";
import Matches from "@/pages/Matches";
import Chat from "@/pages/Chat";
import Profile from "@/pages/Profile";
import Matching from "@/pages/Matching";
import Messages from "@/pages/Messages";
import NotFound from "@/pages/NotFound";

function ProtectedRoute({ component: Component, path }: { component: React.ComponentType, path: string }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [isAuthenticated, isLoading]);

  useEffect(() => {
    if (isAuthenticated && !isProfileLoading) {
      if (!profile && path !== "/onboarding") {
        setLocation("/onboarding");
      } else if (profile && path === "/onboarding") {
        setLocation("/matches");
      }
    }
  }, [isAuthenticated, isProfileLoading, profile, path, setLocation]);

  if (isLoading || (isAuthenticated && isProfileLoading)) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  // Prevent flash of content during redirect
  if (isAuthenticated && !profile && path !== "/onboarding") return null;
  if (isAuthenticated && profile && path === "/onboarding") return null;

  return <Component />;
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Switch>
      {/* Public Route */}
      <Route path="/">
        {isAuthenticated ? <ProtectedRoute component={Feed} path="/feed" /> : <Landing />}
      </Route>

      {/* Protected Routes */}
      <Route path="/onboarding">
        <ProtectedRoute component={Onboarding} path="/onboarding" />
      </Route>
      <Route path="/feed">
        <ProtectedRoute component={Feed} path="/feed" />
      </Route>
      <Route path="/matches">
        <ProtectedRoute component={Matches} path="/matches" />
      </Route>
      <Route path="/messages">
        {/* Messages list - for now reusing matches page logic or could build separate list */}
        <ProtectedRoute component={Matches} path="/matches" /> 
      </Route>
      <Route path="/messages/:id">
        <ProtectedRoute component={Chat} path="/messages/:id" />
      </Route>
      <Route path="/matching">
        <Matching />
      </Route>
      <Route path="/messages/:matchId">
        <Messages />
      </Route>
      <Route path="/profile">
        <Profile />
      </Route>

      {/* 404 */}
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
