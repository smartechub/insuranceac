import { Link, useLocation } from "wouter";
import { 
  Home, 
  Heart, 
  Building2, 
  FileText, 
  LogOut, 
  Shield,
  User,
  Cloud
} from "lucide-react";
import { getAuthState, clearAuthState } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [location] = useLocation();
  const queryClient = useQueryClient();
  const { user } = getAuthState();

  const handleLogout = () => {
    clearAuthState();
    queryClient.clear();
    window.location.href = "/login";
  };

  const navItems = [
    {
      path: "/",
      icon: Home,
      label: "Dashboard",
    },
    {
      path: "/life-insurance",
      icon: Heart,
      label: "Life Insurance",
      roles: ["admin", "viewer"],
    },
    {
      path: "/hospicase",
      icon: Building2,
      label: "Hospicase Claims",
      roles: ["admin", "viewer"],
    },
    {
      path: "/users",
      icon: User,
      label: "User Management",
      roles: ["admin"],
    },
    {
      path: "/audit-logs",
      icon: FileText,
      label: "Audit Logs",
      roles: ["admin", "auditor"],
    },
    {
      path: "/external-api",
      icon: Cloud,
      label: "External APIs",
      roles: ["admin"],
    },
  ];

  const filteredNavItems = navItems.filter(
    item => !item.roles || item.roles.includes(user?.role || "")
  );

  return (
    <nav className={`sidebar fixed top-0 left-0 h-full w-80 z-50 ${isOpen ? "show" : ""}`}>
      <div className="p-6">
        {/* User Info */}
        <div className="user-info text-white mb-6">
          <div className="flex items-center gap-3 mb-3">
            <User className="w-8 h-8" />
            <div>
              <div className="font-semibold">{user?.name}</div>
              <div className="text-sm opacity-75">{user?.email}</div>
            </div>
          </div>
          <Badge 
            variant="secondary" 
            className={`role-badge ${
              user?.role === "admin" ? "bg-yellow-500 text-black" :
              user?.role === "auditor" ? "bg-blue-500 text-white" :
              "bg-gray-500 text-white"
            }`}
          >
            {user?.role?.toUpperCase()}
          </Badge>
        </div>

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <Shield className="w-6 h-6 text-white" />
          <h2 className="text-xl font-bold text-white">Insurance Tracker</h2>
        </div>

        {/* Navigation */}
        <ul className="space-y-2">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <li key={item.path}>
                <Link href={item.path}>
                  <div 
                    className={`sidebar-nav-link ${isActive ? "active" : ""}`}
                    onClick={onClose}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Logout Button */}
        <div className="mt-8">
          <Button
            variant="ghost"
            className="w-full justify-start text-white/80 hover:text-white hover:bg-white/10"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5 mr-3" />
            Logout
          </Button>
        </div>
      </div>
    </nav>
  );
}
