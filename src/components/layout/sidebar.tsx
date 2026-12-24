import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useCan } from '@refinedev/core';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { NAVIGATION, type NavItem } from '@/config/navigation';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils';
import { SiteLogo } from './site-logo';

const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring';

function CollapsedTooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

interface NavigationProps {
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

function NavigationItem({ item, isCollapsed, onNavigate }: NavigationProps & { item: NavItem }) {
  // Not `<CanAccess>`: that adds the record id from the URL to its cache key,
  // which makes the item blink when a detail page opens.
  const { data } = useCan({ resource: item.resource, action: 'list' });
  if (!data?.can) return null;

  // NavLink compares whole path segments and sets `aria-current="page"`.
  const link = (
    <NavLink
      to={item.href}
      onClick={onNavigate}
      className={cn(
        'flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors',
        'hover:bg-accent hover:text-accent-foreground',
        'aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground',
        'focus-visible:ring-offset-2 focus-visible:ring-offset-card',
        FOCUS_RING,
        isCollapsed && 'justify-center px-0',
      )}
    >
      <item.icon aria-hidden className="size-4 shrink-0" />
      <span className={isCollapsed ? 'sr-only' : 'truncate'}>{item.title}</span>
    </NavLink>
  );

  return (
    <li>{isCollapsed ? <CollapsedTooltip label={item.title}>{link}</CollapsedTooltip> : link}</li>
  );
}

export function Navigation({ isCollapsed = false, onNavigate }: NavigationProps) {
  return (
    <nav aria-label="Main" className={cn('flex-1 overflow-y-auto p-4', isCollapsed && 'px-3')}>
      {NAVIGATION.map((group) => (
        // Each item checks its own permission, so a group without links hides itself.
        <div key={group.title} className="mb-4 hidden has-[a]:block">
          <h2
            className={cn(
              'mb-2 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase',
              isCollapsed && 'sr-only',
            )}
          >
            {group.title}
          </h2>
          <ul className="space-y-1">
            {group.items.map((item) => (
              <NavigationItem
                key={item.href}
                item={item}
                isCollapsed={isCollapsed}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

interface DesktopSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export function DesktopSidebar({ isCollapsed, onToggle }: DesktopSidebarProps) {
  const toggle = (
    <Button
      variant="ghost"
      className={cn('w-full text-muted-foreground', isCollapsed ? 'px-0' : 'justify-start px-3')}
      aria-expanded={!isCollapsed}
      onClick={onToggle}
    >
      {isCollapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
      <span className={cn(isCollapsed && 'sr-only')}>
        {isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      </span>
    </Button>
  );

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-card transition-[width] lg:flex',
        isCollapsed ? 'w-16' : 'w-64',
      )}
    >
      <div className="flex h-16 shrink-0 items-center border-b px-4">
        <Link to="/" className={cn('min-w-0 rounded-lg', FOCUS_RING)}>
          <SiteLogo markOnly={isCollapsed} />
        </Link>
      </div>
      <Navigation isCollapsed={isCollapsed} />
      <div className="border-t p-3">
        {isCollapsed ? <CollapsedTooltip label="Expand sidebar">{toggle}</CollapsedTooltip> : toggle}
      </div>
    </aside>
  );
}

interface MobileSidebarProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Separate, because the portal only mounts it while the drawer is open. */
function Drawer({ onClose }: { onClose: () => void }) {
  const returnFocus = useReturnFocus();

  return (
    <>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        onCloseAutoFocus={returnFocus}
        className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r bg-card text-card-foreground shadow-lg outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"
      >
        <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
          <Link to="/" onClick={onClose} className={cn('min-w-0 rounded-lg', FOCUS_RING)}>
            <SiteLogo />
          </Link>
          <DialogPrimitive.Close asChild>
            <Button variant="ghost" size="icon" aria-label="Close navigation">
              <X aria-hidden />
            </Button>
          </DialogPrimitive.Close>
        </div>
        <Navigation onNavigate={onClose} />
      </DialogPrimitive.Content>
    </>
  );
}

export function MobileSidebar({ isOpen, onOpenChange }: MobileSidebarProps) {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <Drawer onClose={() => onOpenChange(false)} />
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
