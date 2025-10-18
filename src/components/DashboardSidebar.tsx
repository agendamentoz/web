import {
  Database,
  Home,
  Zap,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const navigationItems = [
  {
    group: 'registrations',
    items: [
      { icon: Database, label: 'residences', href: '/dashboard/residence' },
      { icon: Database, label: 'rooms', href: '/dashboard/rooms' },
      { icon: Database, label: 'trainees', href: '/dashboard/trainees' },
      { icon: Database, label: 'supervisors', href: '/dashboard/supervisors' },
    ]
  },
  {
    group: 'financial',
    items: [
      { icon: Zap, label: 'calendar', href: '/dashboard/calendar' },
    ]
  }
];

export function DashboardSidebar() {
  const { t } = useTranslation();

  return (
    <Sidebar>
      <SidebarContent>
        {/* Home Section */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink 
                    to="/dashboard" 
                    className={({ isActive }) =>
                      isActive 
                        ? 'bg-muted text-primary font-medium' 
                        : 'hover:bg-muted/50'
                    }
                  >
                    <Home className="h-4 w-4" />
                    <span>{t('navigation.home')}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Dynamic Navigation Groups */}
        {navigationItems.map((group) => (
          <SidebarGroup key={group.group}>
            <SidebarGroupLabel>
              {t(`navigation.${group.group}`)}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton asChild>
                      <NavLink 
                        to={item.href}
                        className={({ isActive }) =>
                          isActive 
                            ? 'bg-muted text-primary font-medium' 
                            : 'hover:bg-muted/50'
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