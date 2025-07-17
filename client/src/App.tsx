import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getAuthState } from "./lib/auth";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import LifeInsurance from "@/pages/life-insurance";
import Hospicase from "@/pages/hospicase";
import Users from "@/pages/users";
import AuditLogs from "@/pages/audit-logs";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = getAuthState();
  
  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }
  
  return <>{children}</>;
}

function Router() {
  const { isAuthenticated } = getAuthState();
  
  return (
    <Switch>
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/" /> : <Login />}
      </Route>
      
      <Route path="/">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      
      <Route path="/life-insurance">
        <ProtectedRoute>
          <LifeInsurance />
        </ProtectedRoute>
      </Route>
      
      <Route path="/hospicase">
        <ProtectedRoute>
          <Hospicase />
        </ProtectedRoute>
      </Route>
      
      <Route path="/users">
        <ProtectedRoute>
          <Users />
        </ProtectedRoute>
      </Route>
      
      <Route path="/audit-logs">
        <ProtectedRoute>
          <AuditLogs />
        </ProtectedRoute>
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
        <div style={{ padding: "20px", backgroundColor: "#f0f0f0", minHeight: "100vh" }}>
          <h1>Insurance Tracker System</h1>
          <p>Application is loading...</p>
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
