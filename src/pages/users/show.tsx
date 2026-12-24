import { useCan, useGetIdentity, useOne, type HttpError } from '@refinedev/core';
import { Pencil, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { RoleBadge } from '@/components/role-badge';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatDate } from '@/lib/utils';
import type { Identity, User } from '@/types';
import { RecordFallback } from '@/components/record-fallback';
import { useDeleteUsers } from './use-delete-users';
import { useRoleOptions } from './use-role-options';
import { getUserBlocks } from './user-rules';

const LINK_CLASS =
  'rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium wrap-anywhere">{children || '—'}</dd>
    </div>
  );
}

export default function UserShow() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isConfirming, setIsConfirming] = useState(false);
  const deleteUsers = useDeleteUsers();
  const { data: me } = useGetIdentity<Identity>();
  const { isAboveMe } = useRoleOptions();
  const { data: editAccess } = useCan({ resource: 'users', action: 'edit' });
  const { data: deleteAccess } = useCan({ resource: 'users', action: 'delete' });
  const { result: user, query } = useOne<User, HttpError>({
    resource: 'users',
    id,
    errorNotification: false,
  });

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title="User details" backTo="/users" />
        <RecordFallback
          label="User"
          listPath="/users"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }

  const blocks = getUserBlocks(user, me, isAboveMe);

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.name}
        description={user.job_title ?? undefined}
        backTo="/users"
        actions={
          <>
            {editAccess?.can && !blocks.edit && (
              <Button asChild variant="outline">
                <Link to={`/users/edit/${user.id}`}>
                  <Pencil aria-hidden="true" />
                  Edit
                </Link>
              </Button>
            )}
            {deleteAccess?.can && !blocks.delete && (
              <Button type="button" variant="destructive" onClick={() => setIsConfirming(true)}>
                <Trash2 aria-hidden="true" />
                Delete
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <UserAvatar name={user.name} src={user.avatar_url} className="size-16" />
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Name">{user.name}</Detail>
              <Detail label="Role">
                <RoleBadge role={user.role} />
              </Detail>
              <Detail label="Status">
                <StatusBadge status={user.status} />
              </Detail>
              <Detail label="Created">{user.created_at && formatDate(user.created_at)}</Detail>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Email">
                {/* Encoded, so an address cannot add headers such as `?bcc=`. */}
                <a
                  href={`mailto:${encodeURIComponent(user.email).replace('%40', '@')}`}
                  className={LINK_CLASS}
                >
                  {user.email}
                </a>
              </Detail>
              <Detail label="Phone">
                {user.phone && (
                  <a href={`tel:${user.phone.replace(/[^+\d]/g, '')}`} className={LINK_CLASS}>
                    {user.phone}
                  </a>
                )}
              </Detail>
              <Detail label="Company">{user.company}</Detail>
              <Detail label="Job title">{user.job_title}</Detail>
              <Detail label="Address">{user.address}</Detail>
            </dl>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title="Delete user"
        description={`${user.name} will lose access. This cannot be undone.`}
        type="danger"
        confirmText="Delete"
        onConfirm={async () => {
          const { allDeleted } = await deleteUsers([user]);
          if (allDeleted) await navigate('/users');
        }}
      />
    </div>
  );
}
