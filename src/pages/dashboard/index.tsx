import { CanAccess, useCan, useGetIdentity, useList, type HttpError } from '@refinedev/core';
import type { QueryObserverResult } from '@tanstack/react-query';
import { ArrowRight, Shield, ShieldPlus, UserPlus, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Identity, Role, User } from '@/types';

/** The parts of a list query that the cards need. */
type ListQuery = Pick<QueryObserverResult<unknown, HttpError>, 'isPending' | 'isError' | 'refetch'>;

interface StatCardProps {
  title: string;
  value: number | undefined;
  icon: LucideIcon;
  href: string;
  query: ListQuery;
}

function StatCard({ title, value, icon: Icon, href, query }: StatCardProps) {
  return (
    <Link
      to={href}
      className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Card className="h-full transition-colors hover:bg-accent">
        <CardContent className="flex items-center justify-between gap-4 p-4 sm:p-6">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            {query.isPending ? (
              <Skeleton className="mt-1 h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold tabular-nums">
                {query.isError ? 'Unavailable' : value?.toLocaleString('en')}
              </p>
            )}
          </div>
          <Icon aria-hidden className="size-6 shrink-0 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}

interface ListCardProps {
  title: string;
  href: string;
  linkLabel: string;
  query: ListQuery;
  isEmpty: boolean;
  children: ReactNode;
}

function ListCard({ title, href, linkLabel, query, isEmpty, children }: ListCardProps) {
  let content = children;
  if (query.isPending) {
    content = (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading {title.toLowerCase()}</span>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  } else if (query.isError) {
    content = (
      <div role="alert" className="flex flex-col items-start gap-3 text-sm">
        <p>This list could not be loaded.</p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  } else if (isEmpty) {
    content = <p className="text-sm text-muted-foreground">Nothing here yet.</p>;
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <Button asChild variant="link" size="sm" className="px-0">
          <Link to={href}>
            {linkLabel}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}

function RecentUsers({ users }: { users: User[] }) {
  return (
    <ul className="divide-y">
      {users.map((user) => (
        <li key={user.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <UserAvatar name={user.name} src={user.avatar_url} className="size-9" />
          <div className="min-w-0 flex-1">
            <Link
              to={`/users/show/${user.id}`}
              className="block truncate text-sm font-medium underline-offset-4 hover:underline"
            >
              {user.name}
            </Link>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{user.role}</span>
        </li>
      ))}
    </ul>
  );
}

function UsersByRole({ roles }: { roles: Role[] }) {
  const total = roles.reduce((sum, role) => sum + role.users_count, 0);

  return (
    <ul className="space-y-4">
      {roles
        .toSorted((a, b) => b.users_count - a.users_count)
        .map((role) => {
          const share = total === 0 ? 0 : Math.round((role.users_count / total) * 100);
          return (
            <li key={role.id}>
              <div className="mb-1 flex justify-between gap-4 text-sm">
                <span className="truncate font-medium">{role.name}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {role.users_count} {role.users_count === 1 ? 'user' : 'users'} ({share}%)
                </span>
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
              </div>
            </li>
          );
        })}
    </ul>
  );
}

/** Needs no extra permission, so the page is useful for every role. */
function AccountCard({ identity }: { identity: Identity }) {
  const details = [
    { label: 'Email', value: identity.email },
    { label: 'Role', value: identity.role },
    { label: 'Company', value: identity.company },
    { label: 'Job title', value: identity.job_title },
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle>
          <h2>Your account</h2>
        </CardTitle>
        <Button asChild variant="link" size="sm" className="px-0">
          <Link to="/profile">
            Edit profile
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {details.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value || 'Not set'}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function QuickActions() {
  return (
    <>
      <CanAccess resource="users" action="create">
        <Button asChild>
          <Link to="/users/create">
            <UserPlus aria-hidden />
            Create user
          </Link>
        </Button>
      </CanAccess>
      <CanAccess resource="roles" action="create">
        <Button asChild variant="outline">
          <Link to="/roles/create">
            <ShieldPlus aria-hidden />
            Create role
          </Link>
        </Button>
      </CanAccess>
    </>
  );
}

export default function DashboardPage() {
  const { data: identity } = useGetIdentity<Identity | null>();
  const { data: usersAccess } = useCan({ resource: 'users', action: 'list' });
  const { data: rolesAccess } = useCan({ resource: 'roles', action: 'list' });
  const canViewUsers = Boolean(usersAccess?.can);
  const canViewRoles = Boolean(rolesAccess?.can);

  // The cards show errors themselves, so the toasts are switched off.
  const users = useList<User>({
    resource: 'users',
    pagination: { currentPage: 1, pageSize: 5 },
    sorters: [{ field: 'created_at', order: 'desc' }],
    queryOptions: { enabled: canViewUsers },
    errorNotification: false,
  });
  const roles = useList<Role>({
    resource: 'roles',
    pagination: { currentPage: 1, pageSize: 100 },
    queryOptions: { enabled: canViewRoles },
    errorNotification: false,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={identity ? `Welcome back, ${identity.name}` : 'Welcome back'}
        description="Here is what is happening in your workspace."
        actions={<QuickActions />}
      />

      {(canViewUsers || canViewRoles) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {canViewUsers && (
            <StatCard
              title="Total users"
              value={users.result.total}
              icon={Users}
              href="/users"
              query={users.query}
            />
          )}
          {canViewRoles && (
            <StatCard
              title="Total roles"
              value={roles.result.total}
              icon={Shield}
              href="/roles"
              query={roles.query}
            />
          )}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {canViewUsers && (
          <ListCard
            title="Recent users"
            href="/users"
            linkLabel="All users"
            query={users.query}
            isEmpty={users.result.data.length === 0}
          >
            <RecentUsers users={users.result.data} />
          </ListCard>
        )}
        {canViewRoles && (
          <ListCard
            title="Users by role"
            href="/roles"
            linkLabel="All roles"
            query={roles.query}
            isEmpty={roles.result.data.length === 0}
          >
            <UsersByRole roles={roles.result.data} />
          </ListCard>
        )}
        {identity && <AccountCard identity={identity} />}
      </div>
    </div>
  );
}
