import { useCreate, type HttpError } from '@refinedev/core';
import { useNavigate } from 'react-router';
import { PageHeader } from '@/components/page-header';
import type { Role, RoleInput } from '@/types';
import { RoleForm } from './role-form';

export default function RoleCreate() {
  const navigate = useNavigate();
  const { mutateAsync } = useCreate<Role, HttpError, RoleInput>({ resource: 'roles' });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add role"
        description="Decide what people with this role can do"
        backTo="/roles"
      />
      <RoleForm
        onSubmit={async (values) => {
          await mutateAsync({ values });
        }}
        onSaved={() => void navigate('/roles')}
      />
    </div>
  );
}
