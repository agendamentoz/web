import { Logo } from "@/components/shared/Logo.tsx";
import { LogOut } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from "@/hooks/useTranslation";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { LanguageSwitch } from "@/components/shared/LanguageSwitch";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { getService } from "@/services";
import { Organization, OrganizationService } from "@/types/organization";
import { useEffect, useState } from "react";

const DashboardLayout = () => {
  const { t } = useTranslation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const organizationService = getService('organization') as OrganizationService;
  const [organization, setOrganization] = useState<Organization | null>(null);

  useEffect(() => {
    console.log("[DashboardLayout] useEffect triggered. orgId:", user?.organizationId, "service:", organizationService);
    if (!user?.organizationId) {
      console.log("[DashboardLayout] no orgId, clearing organization");
      setOrganization(null);
      return;
    }
    organizationService.getById(user.organizationId)
      .then((org) => {
        console.log("[DashboardLayout] fetched organization:", org);
        setOrganization(org);
      })
      .catch((err) => {
        console.error("[DashboardLayout] fetch org error:", err);
        setOrganization(null);
      });
  }, [user?.organizationId, organizationService]);

  const handleLogout = () => {
    logout();
  };

  const handleAccountClick = () => {
    navigate("/dashboard/account");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <DashboardSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="border-b">
            <div className="flex h-16 items-center px-4 gap-4">
              <SidebarTrigger />
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center space-x-2">
                  <div className="hidden md:block">
                    <Logo height="30px" imgUrl={organization?.imgUrl} />
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <LanguageSwitch />
                  <ThemeToggle />
                  <span
                  className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={handleAccountClick}
                  >
                  {(user?.nickname || user?.name?.split(" ")[0])?.slice(0, 20)}
                  </span>
                  <Button variant="outline" size="sm" onClick={handleLogout} className="flex items-center gap-2">
                    <LogOut className="h-4 w-4" />
                    {t("navigation.logout")}
                  </Button>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 space-y-4 p-3 pt-4 md:p-8 md:pt-6 bg-muted">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;