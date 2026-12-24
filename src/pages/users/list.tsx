import { CanAccess, useCan, useDataProvider, useGetIdentity } from '@refinedev/core';
import { Download, Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { DataTable, RowAction, type Column } from '@/components/data-table';
import { FilterSelect, ListFilters } from '@/components/list-filters';
import { PageHeader } from '@/components/page-header';
import { RoleBadge } from '@/components/role-badge';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useResourceTable } from '@/hooks/use-resource-table';
import { downloadCsv, toCsv } from '@/lib/csv';
import { toHttpError } from '@/lib/http';
import { formatDate } from '@/lib/utils';
import { toast } from '@/stores';
import type { Identity, User } from '@/types';
import { fetchUsersForExport, USER_CSV_COLUMNS } from './export-users';
import { useDeleteUsers } from './use-delete-users';
import { useRoleOptions } from './use-role-options';
import { getUserBlocks } from './user-rules';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const COLUMNS: Column<User>[] = [
  {
    key: 'name',
    header: 'User',
    sortable: true,
    render: (user) => (
      <div className="flex items-center gap-3">
        <UserAvatar
          name={user.name}
          src={user.avatar_url}
          className="hidden size-9 shrink-0 sm:flex"
        />
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere">{user.name}</p>
          <p className="text-xs text-muted-foreground wrap-anywhere">{user.email}</p>
        </div>
      </div>
    ),
  },
  {
    key: 'role',
    header: 'Role',
    sortable: true,
    hideOnMobile: true,
    render: (user) => <RoleBadge role={user.role} />,
  },
  {
    key: 'status',
    header: 'Status',
    sortable: true,
    hideOnMobile: true,
    render: (user) => <StatusBadge status={user.status} />,
  },
  { key: 'company', header: 'Company', sortable: true, hideOnMobile: true },
  {
    key: 'created_at',
    header: 'Created',
    sortable: true,
    hideOnMobile: true,
    render: (user) => (user.created_at ? formatDate(user.created_at) : '—'),
  },
];

export default function UserList() {
  const table = useResourceTable<User>({ resource: 'users', filterFields: ['role', 'status'] });
  const { data: me } = useGetIdentity<Identity>();
  const { data: editAccess } = useCan({ resource: 'users', action: 'edit' });
  const { data: deleteAccess } = useCan({ resource: 'users', action: 'delete' });
  const { canViewRoles, roles, isAboveMe, isError: rolesFailed } = useRoleOptions();
  const getDataProvider = useDataProvider();
  const deleteUsers = useDeleteUsers();

  const [isExporting, setIsExporting] = useState(false);
  // Kept after closing, so the text does not change during the exit animation.
  const [usersToDelete, setUsersToDelete] = useState<User[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);

  const askToDelete = (users: User[]) => {
    setUsersToDelete(users);
    setIsConfirming(true);
  };

  const roleFilter = table.getFilter('role');
  const knownRoles =
    canViewRoles && !rolesFailed ? roles : table.rows.map((user) => user.role).toSorted();
  // The active filter is always an option, otherwise the select would look empty.
  const roleOptions = [...new Set(roleFilter ? [...knownRoles, roleFilter] : knownRoles)];

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      const { users, total } = await fetchUsersForExport(getDataProvider(), table.query);
      downloadCsv('users.csv', toCsv(users, USER_CSV_COLUMNS));
      if (users.length < total) {
        toast.warning(
          'The export is incomplete',
          `It contains ${users.length} of ${total} users. Use filters to export the rest.`,
        );
      }
    } catch (error) {
      const { message } = error instanceof Error ? toHttpError(error) : (error as Error);
      toast.error('Could not export users', message);
    }
    setIsExporting(false);
  };

  const addButton = (
    <CanAccess resource="users" action="create">
      <Button asChild>
        <Link to="/users/create">
          <Plus aria-hidden="true" />
          Add user
        </Link>
      </Button>
    </CanAccess>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage accounts and their roles"
        icon={Users}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isExporting || table.isLoading || table.total === 0}
              onClick={() => void exportCsv()}
            >
              <Download aria-hidden="true" />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
            {addButton}
          </>
        }
      />

      <ListFilters table={table} searchLabel="Search users">
        <FilterSelect
          label="Role"
          allLabel="All roles"
          value={roleFilter}
          onChange={(value) => table.setFilter('role', value)}
          options={roleOptions.map((role) => ({ value: role, label: role }))}
        />
        <FilterSelect
          label="Status"
          allLabel="All statuses"
          value={table.getFilter('status')}
          onChange={(value) => table.setFilter('status', value)}
          options={STATUS_OPTIONS}
        />
      </ListFilters>

      <DataTable
        table={table}
        columns={COLUMNS}
        label="Users"
        getRowLabel={(user) => user.name}
        empty={{
          title: 'No users yet',
          description: 'Accounts appear here once they are added.',
          action: addButton,
        }}
        getSelectionBlock={(user) => getUserBlocks(user, me, isAboveMe).delete}
        bulkActions={
          deleteAccess?.can
            ? (users) => (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => askToDelete(users)}
                >
                  <Trash2 aria-hidden="true" />
                  Delete selected
                </Button>
              )
            : undefined
        }
        rowActions={(user) => {
          const blocks = getUserBlocks(user, me, isAboveMe);
          return (
            <>
              <RowAction label={`View ${user.name}`} icon={Eye} to={`/users/show/${user.id}`} />
              {editAccess?.can && (
                <RowAction
                  label={`Edit ${user.name}`}
                  icon={Pencil}
                  to={`/users/edit/${user.id}`}
                  disabledReason={blocks.edit}
                />
              )}
              {deleteAccess?.can && (
                <RowAction
                  label={`Delete ${user.name}`}
                  icon={Trash2}
                  onClick={() => askToDelete([user])}
                  disabledReason={blocks.delete}
                  destructive
                />
              )}
            </>
          );
        }}
      />

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={usersToDelete.length > 1 ? `Delete ${usersToDelete.length} users` : 'Delete user'}
        description={`${
          usersToDelete.length === 1 ? usersToDelete[0].name : 'The selected users'
        } will lose access. This cannot be undone.`}
        type="danger"
        confirmText="Delete"
        onConfirm={async () => {
          await deleteUsers(usersToDelete);
        }}
      />
    </div>
  );
}
