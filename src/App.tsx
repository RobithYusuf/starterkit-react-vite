import { Authenticated, Refine, useCan, useIsAuthenticated } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { lazy, type ReactNode } from 'react';
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  useLocation,
  useSearchParams,
} from 'react-router';

import { ErrorBoundary } from '@/components/error-boundary';
import { Layout } from '@/components/layout';
import { SiteBranding } from '@/components/site-branding';
import { FullPageLoader } from '@/components/full-page-loader';
import { PageSkeleton } from '@/components/page-skeleton';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { UnsavedChangesDialog } from '@/components/unsaved-changes-dialog';
import { RESOURCES } from '@/config/resources';
import { queryClient } from '@/lib/query-client';
import { safeInternalPath } from '@/lib/safe-url';
import { ForbiddenPage, NotFoundPage, SessionErrorPage } from '@/pages/errors';
import { LoginPage } from '@/pages/login';
import { accessControlProvider } from '@/providers/access-control-provider';
import { authProvider } from '@/providers/auth';
import { dataProvider } from '@/providers/data';
import { notificationProvider } from '@/providers/notification-provider';

// Pages behind the login load on demand, so the first visit stays small.
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const ProfilePage = lazy(() => import('@/pages/profile'));
const RoleCreate = lazy(() => import('@/pages/roles/create'));
const RoleEdit = lazy(() => import('@/pages/roles/edit'));
const RoleList = lazy(() => import('@/pages/roles/list'));
const SettingsPage = lazy(() => import('@/pages/settings'));
const UserCreate = lazy(() => import('@/pages/users/create'));
const UserEdit = lazy(() => import('@/pages/users/edit'));
const UserList = lazy(() => import('@/pages/users/list'));
const UserShow = lazy(() => import('@/pages/users/show'));

/**
 * Not `to`: Refine follows that parameter itself. It decodes the value twice, which
 * breaks addresses with a `%` and could hide an external address from our check.
 */
const loginPath = (next: string | null) =>
  next ? `/login?next=${encodeURIComponent(next)}` : '/login';

/** Remembers the requested page, so signing in returns to it. */
function RedirectToLogin() {
  const { pathname, search } = useLocation();
  const target = `${pathname}${search}`;
  return <Navigate to={loginPath(target === '/' ? null : target)} replace />;
}

/**
 * Refine's `Authenticated` unmounts its children whenever the session is checked
 * again, for example after a reconnect, and unsaved form input would be lost.
 * This one keeps the app mounted until the session is known to be over.
 */
function RequireAuth({ children }: { children: ReactNode }) {
  const { data, error, isFetching, refetch } = useIsAuthenticated();
  if (data?.authenticated) return children;
  if (isFetching) return <FullPageLoader />;
  if (!data) return <SessionErrorPage error={error} onRetry={() => void refetch()} />;
  return <RedirectToLogin />;
}

/** Opens the requested page after signing in, but never one outside of the app. */
function LoginRoute() {
  const [params] = useSearchParams();
  const next = safeInternalPath(params.get('next'));
  // Everything else is dropped, above all the `to` that Refine would follow unchecked.
  if ([...params.keys()].some((key) => key !== 'next')) {
    return <Navigate to={loginPath(next)} replace />;
  }
  return (
    <Authenticated key="login" fallback={<LoginPage />} loading={<FullPageLoader />}>
      <Navigate to={next ?? '/'} replace />
    </Authenticated>
  );
}

interface GuardProps {
  resource: string;
  action: 'list' | 'show' | 'create' | 'edit';
  children: ReactNode;
}

/** Refine's `CanAccess` stays blank when the permissions cannot be loaded. This one says so. */
function Guard({ resource, action, children }: GuardProps) {
  const { data, error, refetch } = useCan({ resource, action });
  if (data) return data.can ? children : <ForbiddenPage />;
  if (error) return <SessionErrorPage error={error} onRetry={() => void refetch()} />;
  return <PageSkeleton />;
}

/** Everything the pages need, around whichever page is open. */
function AppShell() {
  return (
    <ErrorBoundary>
      <TooltipProvider>
        <Refine
          dataProvider={dataProvider}
          authProvider={authProvider}
          accessControlProvider={accessControlProvider}
          notificationProvider={notificationProvider}
          routerProvider={routerProvider}
          resources={RESOURCES}
          options={{
            disableTelemetry: true,
            reactQuery: { clientConfig: queryClient },
          }}
        >
          <SiteBranding>
            <Outlet />
            <UnsavedChangesDialog />
            <Toaster />
          </SiteBranding>
        </Refine>
      </TooltipProvider>
    </ErrorBoundary>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppShell />}>
      <Route path="/login" element={<LoginRoute />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Guard resource="dashboard" action="list"><DashboardPage /></Guard>} />
        <Route path="users" element={<Outlet />}>
          <Route index element={<Guard resource="users" action="list"><UserList /></Guard>} />
          <Route path="create" element={<Guard resource="users" action="create"><UserCreate /></Guard>} />
          <Route path="edit/:id" element={<Guard resource="users" action="edit"><UserEdit /></Guard>} />
          <Route path="show/:id" element={<Guard resource="users" action="show"><UserShow /></Guard>} />
        </Route>
        <Route path="roles" element={<Outlet />}>
          <Route index element={<Guard resource="roles" action="list"><RoleList /></Guard>} />
          <Route path="create" element={<Guard resource="roles" action="create"><RoleCreate /></Guard>} />
          <Route path="edit/:id" element={<Guard resource="roles" action="edit"><RoleEdit /></Guard>} />
        </Route>
        <Route path="settings" element={<Guard resource="settings" action="list"><SettingsPage /></Guard>} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>,
  ),
);

export default function App() {
  return <RouterProvider router={router} />;
}
