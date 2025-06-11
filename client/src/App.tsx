import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Calendar from "@/pages/calendar";
import Visits from "@/pages/visits";
import Parishioners from "@/pages/parishioners";
import Memorial from "@/pages/memorial";
import Staff from "@/pages/staff";
import ParishionerLogin from "@/pages/parishioner-login";
import ParishionerDashboard from "@/pages/parishioner-dashboard";
import Sidebar from "@/components/layout/sidebar";

function AuthenticatedApp() {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto pt-16 lg:pt-6 lg:ml-64 lg:pl-6">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/calendar" component={Calendar} />
          <Route path="/visits" component={Visits} />
          <Route path="/parishioners" component={Parishioners} />
          <Route path="/memorial" component={Memorial} />
          <Route path="/staff" component={Staff} />
          <Route component={() => <div>Page not found</div>} />
        </Switch>
      </main>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/register" component={Register} />
        <Route path="/parishioner/login" component={ParishionerLogin} />
        <Route path="/parishioner/dashboard" component={ParishionerDashboard} />
        <Route component={Login} />
      </Switch>
    );
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
