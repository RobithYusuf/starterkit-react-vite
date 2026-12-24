import { Suspense, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { CommandPalette } from '@/components/command-palette';
import { ErrorBoundary } from '@/components/error-boundary';
import { PageSkeleton } from '@/components/page-skeleton';
import { useSidebar } from '@/hooks/use-sidebar';
import { Header } from './header';
import { DesktopSidebar, MobileSidebar } from './sidebar';

export function Layout() {
  const { pathname } = useLocation();
  const { isDrawerOpen, setDrawerOpen, isCollapsed, toggleCollapsed } = useSidebar();
  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const changePalette = (open: boolean) => {
    // The shortcut also works inside the drawer, and two modals must not stack.
    if (open) setDrawerOpen(false);
    setPaletteOpen(open);
  };

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        onClick={(event) => {
          // Moves the focus without leaving `#main` in the address.
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>
      <DesktopSidebar isCollapsed={isCollapsed} onToggle={toggleCollapsed} />
      <MobileSidebar isOpen={isDrawerOpen} onOpenChange={setDrawerOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenNavigation={() => setDrawerOpen(true)}
          onOpenSearch={() => changePalette(true)}
        />
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          className="min-w-0 flex-1 p-3 outline-none sm:p-4 md:p-6"
        >
          {/* The key resets a caught error on navigation. It also gives every page a
              new Suspense boundary, because a transition keeps showing the old page
              instead of the skeleton in a boundary that is already mounted. */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <CommandPalette open={isPaletteOpen} onOpenChange={changePalette} />
    </div>
  );
}
