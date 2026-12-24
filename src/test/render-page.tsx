import { Refine } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { configure, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { UnsavedChangesDialog } from '@/components/unsaved-changes-dialog';
import { RESOURCES } from '@/config/resources';
import { accessControlProvider } from '@/providers/access-control-provider';
import { demoAuthProvider } from '@/providers/auth/demo';
import { setDemoSession } from '@/providers/auth/demo-session';
import { demoDataProvider } from '@/providers/data/demo';
import { notificationProvider } from '@/providers/notification-provider';
import { useToastStore } from '@/stores';

/** Ids of the accounts in the demo database. */
export const SUPER_ADMIN = 1;
export const ADMIN = 2;
export const EDITOR = 3;

configure({ asyncUtilTimeout: 10_000 });

interface Options {
  /** Page elements by route path. */
  pages: Record<string, ReactNode>;
  url: string;
  signedInAs?: number;
}

/** Test helper: the real app stack around the given pages, with demo data. */
export function renderPage({ pages, url, signedInAs = SUPER_ADMIN }: Options) {
  setDemoSession(signedInAs);
  useToastStore.setState({ toasts: [] });
  const router = createMemoryRouter(
    [
      {
        element: (
          <TooltipProvider>
            <Refine
              dataProvider={demoDataProvider}
              authProvider={demoAuthProvider}
              accessControlProvider={accessControlProvider}
              notificationProvider={notificationProvider}
              routerProvider={routerProvider}
              resources={RESOURCES}
              options={{
                disableTelemetry: true,
                reactQuery: {
                  // Same `staleTime` as the app, so a missing invalidation shows up.
                  clientConfig: new QueryClient({
                    defaultOptions: { queries: { retry: false, staleTime: 5_000 } },
                  }),
                },
              }}
            >
              <Outlet />
              <UnsavedChangesDialog />
              <Toaster />
            </Refine>
          </TooltipProvider>
        ),
        children: Object.entries(pages).map(([path, element]) => ({ path, element })),
      },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return { router, user: userEvent.setup() };
}
