import { useGetIdentity, useOne, useUpdate, type HttpError } from '@refinedev/core';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { StateMessage } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Card } from '@/components/ui/card';
import type { Identity, User, UserInput } from '@/types';
import { RecordFallback } from '@/components/record-fallback';
import { useRefreshRelated } from '@/hooks/use-refresh-related';
import { useRoleOptions } from './use-role-options';
import { UserForm } from './user-form';
import { getUserBlocks } from './user-rules';

export default function UserEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const refreshRoles = useRefreshRelated('roles');
  const { data: me } = useGetIdentity<Identity>();
  const { isAboveMe } = useRoleOptions();
  const [openedAt] = useState(Date.now);
  const { result: user, query } = useOne<User, HttpError>({
    resource: 'users',
    id,
    // The form copies its values once, so it must not start from a cached record.
    // `isFetchedAfterMount` would not do: it is also true after a failed request.
    queryOptions: { staleTime: 0 },
    errorNotification: false,
  });
  const { mutateAsync } = useUpdate<User, HttpError, UserInput>({ resource: 'users', id });

  const isReady = user && me && query.dataUpdatedAt >= openedAt;
  const blocks = isReady ? getUserBlocks(user, me, isAboveMe) : {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit user"
        description={isReady ? user.name : undefined}
        backTo="/users"
      />
      {!isReady ? (
        <RecordFallback
          label="User"
          listPath="/users"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : blocks.edit ? (
        <Card>
          <StateMessage
            role="alert"
            icon={Lock}
            title="You cannot edit this user"
            description={blocks.edit}
          />
        </Card>
      ) : (
        <UserForm
          key={user.id}
          user={user}
          deactivateBlock={blocks.deactivate}
          roleBlock={blocks.changeRole}
          onSubmit={async (values) => {
            await mutateAsync({ values });
            refreshRoles();
          }}
          onSaved={() => void navigate('/users')}
        />
      )}
    </div>
  );
}
