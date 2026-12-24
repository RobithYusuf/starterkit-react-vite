import { useCreate, type HttpError } from '@refinedev/core';
import { useNavigate } from 'react-router';
import { PageHeader } from '@/components/page-header';
import type { User, UserInput } from '@/types';
import { useRefreshRelated } from '@/hooks/use-refresh-related';
import { UserForm } from './user-form';

export default function UserCreate() {
  const navigate = useNavigate();
  const refreshRoles = useRefreshRelated('roles');
  const { mutateAsync } = useCreate<User, HttpError, UserInput>({ resource: 'users' });

  return (
    <div className="space-y-6">
      <PageHeader title="Add user" description="Create an account" backTo="/users" />
      <UserForm
        onSubmit={async (values) => {
          await mutateAsync({ values });
          refreshRoles();
        }}
        onSaved={() => void navigate('/users')}
      />
    </div>
  );
}
