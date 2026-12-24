import { useGetIdentity, useOne, useUpdate, type HttpError } from '@refinedev/core';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { StateMessage } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Card } from '@/components/ui/card';
import { SUPER_ADMIN_ROLE } from '@/config/permissions';
import { RecordFallback } from '@/components/record-fallback';
import { useRefreshRelated } from '@/hooks/use-refresh-related';
import type { Identity, Role, RoleInput } from '@/types';
import { RoleForm } from './role-form';

export default function RoleEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const refreshUsers = useRefreshRelated('users');
  const { data: me } = useGetIdentity<Identity>();
  const [openedAt] = useState(Date.now);
  const { result: role, query } = useOne<Role, HttpError>({
    resource: 'roles',
    id,
    // The form copies its values once, so it must not start from a cached record.
    // `isFetchedAfterMount` would not do: it is also true after a failed request.
    queryOptions: { staleTime: 0 },
    errorNotification: false,
  });
  const { mutateAsync } = useUpdate<Role, HttpError, RoleInput>({ resource: 'roles', id });
  const isReady = role && query.dataUpdatedAt >= openedAt;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit role"
        description={isReady ? role.name : undefined}
        backTo="/roles"
      />
      {!isReady ? (
        <RecordFallback
          label="Role"
          listPath="/roles"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : role.name === SUPER_ADMIN_ROLE ? (
        <Card>
          <StateMessage
            role="alert"
            icon={Lock}
            title="This role cannot be edited"
            description="The super admin role always has full access."
          />
        </Card>
      ) : (
        <RoleForm
          key={role.id}
          role={role}
          isOwnRole={role.name === me?.role}
          onSubmit={async (values) => {
            await mutateAsync({ values });
            refreshUsers();
          }}
          onSaved={() => void navigate('/roles')}
        />
      )}
    </div>
  );
}
