import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { StatsCard } from "@/components/shared/stats-card";
import { AnimatedStatsCard } from "@/components/shared/animated-stats-card";
import { Button } from "@/components/ui/button";
import { EnhancedButton } from "@/components/ui/enhanced-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { getAuthState } from "@/lib/auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useOnboarding } from "@/hooks/use-onboarding";
import { HelpMenu } from "@/components/onboarding/help-menu";
import { OnboardingTutorial } from "@/components/onboarding/onboarding-tutorial";
import { useAuth } from "@/contexts/AuthContext";
import { PERMISSIONS } from "@shared/permissions";
import { 
  FadeIn, 
  HoverScale, 
  StaggerContainer, 
  StaggerItem, 
  CountUp, 
  Bounce, 
  Pulse 
} from "@/components/ui/microinteractions";
import { 
  Heart, 
  Building2, 
  Clock, 
  CheckCircle, 
  RefreshCw, 
  Plus,
  TrendingUp,
  TrendingDown
} from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = getAuthState();
  const { showTutorial, closeTutorial } = useOnboarding();
  const { hasPermission } = useAuth();

  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const handleRefresh = () => {
    refetch();
    toast({
      title: "Dashboard Refreshed",
      description: "Data has been updated",
    });
  };

  const lifeInsuranceStats = stats?.lifeInsurance || {};
  const hospicaseStats = stats?.hospicase || {};

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className={`${isMobile ? "" : "ml-80"} p-6`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome back, {user?.name}</p>
          </div>
          <div className="flex gap-2">
            <HelpMenu userRole={user?.role || "viewer"} />
            <Button onClick={handleRefresh} variant="outline">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary Statistics */}
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StaggerItem>
            <AnimatedStatsCard
              title="Total Life Insurance Policies"
              value={lifeInsuranceStats.total || 0}
              icon={Heart}
              iconColor="text-blue-600"
              trend={{ value: "+12%", isPositive: true }}
            />
          </StaggerItem>
          <StaggerItem>
            <AnimatedStatsCard
              title="Total Hospicase Claims"
              value={hospicaseStats.total || 0}
              icon={Building2}
              iconColor="text-green-600"
              trend={{ value: "-3%", isPositive: false }}
            />
          </StaggerItem>
          <StaggerItem>
            <AnimatedStatsCard
              title="Pending Claims"
              value={hospicaseStats.pending || 0}
              icon={Clock}
              iconColor="text-yellow-600"
              subtitle="Requires attention"
            />
          </StaggerItem>
          <StaggerItem>
            <AnimatedStatsCard
              title="Settled Claims"
              value={hospicaseStats.settled || 0}
              icon={CheckCircle}
              iconColor="text-green-600"
              trend={{ value: "+8%", isPositive: true }}
            />
          </StaggerItem>
        </StaggerContainer>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HoverScale>
            <Card className="stats-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-blue-600" />
                  Life Insurance Module
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Manage life insurance policies, track claims, and monitor policy status.
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      <CountUp value={lifeInsuranceStats.active || 0} />
                    </div>
                    <div className="text-sm text-gray-600">Active Policies</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">
                      <CountUp value={lifeInsuranceStats.pending || 0} />
                    </div>
                    <div className="text-sm text-gray-600">Pending</div>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <EnhancedButton asChild className="flex-1">
                    <a href="/life-insurance">
                      <Heart className="w-4 h-4 mr-2" />
                      View Policies
                    </a>
                  </EnhancedButton>
                  {user?.role === "admin" && (
                    <EnhancedButton variant="outline" asChild>
                      <a href="/life-insurance?action=add">
                        <Plus className="w-4 h-4 mr-2" />
                        Add New
                      </a>
                    </EnhancedButton>
                  )}
              </div>
            </CardContent>
          </Card>
          </HoverScale>

          <HoverScale>
            <Card className="stats-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-green-600" />
                  Hospicase Module
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Track hospital claims, manage settlements, and monitor claim status.
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      <CountUp value={hospicaseStats.settled || 0} />
                    </div>
                    <div className="text-sm text-gray-600">Settled</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">
                      <CountUp value={hospicaseStats.pending || 0} />
                    </div>
                    <div className="text-sm text-gray-600">Pending</div>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <HoverScale>
                    <Button asChild className="flex-1">
                      <a href="/hospicase">
                        <Building2 className="w-4 h-4 mr-2" />
                        View Claims
                      </a>
                    </Button>
                  </HoverScale>
                  {user?.role === "admin" && (
                    <HoverScale>
                      <Button variant="outline" asChild>
                        <a href="/hospicase?action=add">
                          <Plus className="w-4 h-4 mr-2" />
                          Add New
                        </a>
                      </Button>
                    </HoverScale>
                  )}
              </div>
            </CardContent>
          </Card>
          </HoverScale>
        </div>
      </div>
      
      <OnboardingTutorial
        isOpen={showTutorial}
        onClose={closeTutorial}
        userRole={user?.role || "viewer"}
      />
    </div>
  );
}
