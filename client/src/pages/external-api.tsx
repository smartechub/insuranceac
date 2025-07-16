import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { ApiIntegration } from "@/components/external-api/api-integration";
import { useIsMobile } from "@/hooks/use-mobile";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { FadeIn } from "@/components/ui/microinteractions";

export default function ExternalApi() {
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className={`${isMobile ? "" : "ml-80"} p-6`}>
        <FadeIn>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">External API Integration</h1>
              <p className="text-gray-600 mt-1">Connect and sync with external insurance APIs</p>
            </div>
            <div className="flex items-center gap-2">
              <NotificationCenter />
            </div>
          </div>

          <ApiIntegration />
        </FadeIn>
      </div>
    </div>
  );
}