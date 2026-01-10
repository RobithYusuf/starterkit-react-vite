import { Link, useLocation } from 'react-router-dom';
import { useLogout, useGetIdentity } from '@refinedev/core';
import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useSiteSettings } from '@/contexts/site-settings';
import { useSidebar } from '@/contexts/sidebar-context';

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  superAdminOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { title: 'Dashboard', href: '/', icon: LayoutDashboard },
    ],
  },
  {
    title: 'System',
    items: [
      { title: 'Users', href: '/users', icon: Users },
      { title: 'Roles', href: '/roles', icon: Shield },
      { title: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const location = useLocation();
  const { mutate: logout } = useLogout();
  const { data: identity } = useGetIdentity<{ name: string; email: string; role?: string }>();
  const { settings, getImageUrl } = useSiteSettings();
  const { isOpen, isAnimating, close } = useSidebar();

  const isSuperAdmin = identity?.role === 'super-admin';

  const handleLinkClick = () => {
    if (window.innerWidth < 1024) {
      close();
    }
  };

  return (
    <>
      {/* Backdrop for mobile */}
      <div 
        className={cn(
          'fixed inset-0 z-40 bg-black/50 lg:hidden',
          isAnimating && 'transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={close}
      />

      {/* Sidebar */}
      <aside 
        className={cn(
          'fixed left-0 top-0 z-50 h-screen w-64 border-r bg-card lg:translate-x-0 lg:z-40',
          isAnimating && 'transition-transform duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center gap-2 border-b px-4">
            {settings.site_logo ? (
              <>
                <img 
                  src={getImageUrl(settings.site_logo)} 
                  alt={settings.site_name}
                  className="h-8 max-w-[100px] object-contain"
                />
                {settings.site_logo_style === 'icon_name' && (
                  <span className="text-lg font-bold truncate">
                    {settings.site_name}
                  </span>
                )}
              </>
            ) : (
              <>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold flex-shrink-0">
                  {settings.site_name.charAt(0)}
                </div>
                <span className="text-lg font-bold truncate">
                  {settings.site_name}
                </span>
              </>
            )}
            <span className="ml-auto rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary flex-shrink-0 capitalize">
              {identity?.role?.replace('-', ' ') || 'Admin'}
            </span>
            {/* Close button for mobile */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden"
              onClick={close}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            {navGroups.map((group) => {
              const visibleItems = group.items.filter(
                (item) => !item.superAdminOnly || isSuperAdmin
              );
              if (visibleItems.length === 0) return null;

              return (
                <div key={group.title} className="mb-4">
                  <h4 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.title}
                  </h4>
                  <div className="space-y-1">
                    {visibleItems.map((item) => {
                      const isActive = location.pathname === item.href || 
                        (item.href !== '/' && location.pathname.startsWith(item.href));
                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          onClick={handleLinkClick}
                          className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                          )}
                        >
                          <item.icon className="h-4 w-4" />
                          {item.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* User Menu */}
          <div className="border-t p-4">
            <div className="flex items-center gap-3 rounded-lg bg-accent/50 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground font-medium flex-shrink-0">
                {identity?.name?.charAt(0) || 'A'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">{identity?.name || 'Admin'}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {identity?.email || 'admin@example.com'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-shrink-0"
                onClick={() => logout()}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
