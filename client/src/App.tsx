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
import NotFound from "@/pages/NotFound";

function ProtectedRoute({ component: Component, path }: { component: React.ComponentType, path: string }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      // Redirect to landing if not logged in
      // We don't redirect here because Landing IS the home page for unauth
      // But for protected routes, we might want to trigger login flow
      window.location.href = "/api/login";
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading || (isAuthenticated && isProfileLoading)) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) return null; // Will redirect via effect

  // If user has no profile, force them to onboarding (unless they are already there)
  if (isAuthenticated && !profile && path !== "/onboarding") {
    setLocation("/onboarding");
    return null;
  }

  // If user HAS profile and tries to go to onboarding, send to matches
  if (isAuthenticated && profile && path === "/onboarding") {
    setLocation("/matches");
    return null;
  }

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
      <Route path="/profile">
        <ProtectedRoute component={Profile} path="/profile" />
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
