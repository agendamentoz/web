import { useUserRole } from "@/hooks/useUserRole.ts";
import { Building2, Calendar, GraduationCap, Home, UserCheck, KeySquare } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

export function DashboardSidebar () {
  const { isAdmin } = useUserRole();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const navigationItems = [
    {
      group: "schedule",
      items: [{ icon: Calendar, label: "calendar", href: "/dashboard/calendar" }],
    }
  ];
  if (isAdmin) {
    navigationItems.push({
      group: "registrations",
      items: [
        { icon: Building2, label: "rooms", href: "/dashboard/rooms" },
        { icon: UserCheck, label: "supervisors", href: "/dashboard/supervisors" },
        { icon: GraduationCap, label: "trainees", href: "/dashboard/trainees" },
      ],
    });
    navigationItems.push({
      group: "administration",
      items: [
        { icon: KeySquare, label: "passwordReset", href: "/dashboard/password-reset" },
      ],
    });
  }

  const { t } = useTranslation();

  return (
    <Sidebar className="border-r shadow-md">
      <SidebarContent>
        {/* Home Section */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/dashboard"
                    onClick={handleLinkClick}
                    className={({ isActive }) => (isActive ? "bg-muted text-primary font-medium" : "hover:bg-muted/50")}
                  >
                    <Home className="h-4 w-4" />
                    <span>{t("navigation.home")}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Dynamic Navigation Groups */}
        {navigationItems.map((group) => (
          <SidebarGroup key={group.group}>
            <SidebarGroupLabel>{t(`navigation.${group.group}`)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.href}
                        onClick={handleLinkClick}
                        className={({ isActive }) =>
                          isActive ? "bg-muted text-primary font-medium" : "hover:bg-muted/50"
                        }
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{t(`navigation.${item.label}`)}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
