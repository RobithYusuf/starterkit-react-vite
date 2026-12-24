import { CanAccess, useCan, useDelete, type HttpError } from '@refinedev/core';
import { Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { DataTable, RowAction, type Column } from '@/components/data-table';
import { ListFilters } from '@/components/list-filters';
import { PageHeader } from '@/components/page-header';
import { RoleBadge } from '@/components/role-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SUPER_ADMIN_ROLE, WILDCARD_PERMISSION } from '@/config/permissions';
import { useResourceTable } from '@/hooks/use-resource-table';
import type { Role } from '@/types';

const COLUMNS: Column<Role>[] = [
  {
    key: 'name',
    header: 'Name',
    sortable: true,
    render: (role) => <RoleBadge role={role.name} />,
  },
  { key: 'description', header: 'Description', hideOnMobile: true },
  {
    key: 'permissions',
    header: 'Permissions',
    hideOnMobile: true,
    render: (role) =>
      role.permissions.includes(WILDCARD_PERMISSION) ? 'Full access' : role.permissions.length,
  },
  { key: 'users_count', header: 'Users', sortable: true },
  {
    key: 'is_system',
    header: 'Type',
    hideOnMobile: true,
    render: (role) => (
      <Badge variant={role.is_system ? 'secondary' : 'outline'}>
        {role.is_system ? 'Built-in' : 'Custom'}
      </Badge>
    ),
  },
];

export default function RoleList() {
  const table = useResourceTable<Role>({ resource: 'roles' });
  const { data: editAccess } = useCan({ resource: 'roles', action: 'edit' });
  const { data: deleteAccess } = useCan({ resource: 'roles', action: 'delete' });
  const { mutateAsync } = useDelete<Role, HttpError>();

  // Kept after closing, so the text does not change during the exit animation.
  const [roleToDelete, setRoleToDelete] = useState<Role>();
  const [isConfirming, setIsConfirming] = useState(false);

  const deleteRole = async () => {
    if (!roleToDelete) return;
    try {
      await mutateAsync({ resource: 'roles', id: roleToDelete.id });
    } catch {
      // Refine already shows the reason, for example that the role is in use.
    }
  };

  const addButton = (
    <CanAccess resource="roles" action="create">
      <Button asChild>
        <Link to="/roles/create">
          <Plus aria-hidden="true" />
          Add role
        </Link>
      </Button>
    </CanAccess>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles"
        description="Decide what each group of people can do"
        icon={Shield}
        actions={addButton}
      />

      <ListFilters table={table} searchLabel="Search roles" />

      <DataTable
        table={table}
        columns={COLUMNS}
        label="Roles"
        getRowLabel={(role) => role.name}
        empty={{ title: 'No roles yet', action: addButton }}
        rowActions={
          editAccess?.can || deleteAccess?.can
            ? (role) => (
                <>
                  {editAccess?.can && (
                    <RowAction
                      label={`Edit ${role.name}`}
                      icon={Pencil}
                      to={`/roles/edit/${role.id}`}
                      disabledReason={
                        role.name === SUPER_ADMIN_ROLE
                          ? 'The super admin role always has full access.'
                          : undefined
                      }
                    />
                  )}
                  {deleteAccess?.can && (
                    <RowAction
                      label={`Delete ${role.name}`}
                      icon={Trash2}
                      onClick={() => {
                        setRoleToDelete(role);
                        setIsConfirming(true);
                      }}
                      disabledReason={
                        role.is_system ? 'Built-in roles cannot be deleted.' : undefined
                      }
                      destructive
                    />
                  )}
                </>
              )
            : undefined
        }
      />

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title="Delete role"
        description={`The role "${roleToDelete?.name ?? ''}" will be removed. This cannot be undone.`}
        type="danger"
        confirmText="Delete"
        onConfirm={deleteRole}
      />
    </div>
  );
}
