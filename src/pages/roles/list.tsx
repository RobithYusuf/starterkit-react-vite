import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Shield, Users } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface Role {
  id: number;
  name: string;
  guard_name: string;
  users_count: number;
}

/**
 * ============================================================
 * HARDCODED DATA - Replace with API call when backend is ready
 * ============================================================
 * Example API call:
 * const { data } = await axiosInstance.get('/roles');
 * setRoles(data.data || []);
 * ============================================================
 */
const DEMO_ROLES: Role[] = [
  { id: 1, name: 'super-admin', guard_name: 'web', users_count: 1 },
  { id: 2, name: 'admin', guard_name: 'web', users_count: 5 },
  { id: 3, name: 'user', guard_name: 'web', users_count: 94 },
];

const DEFAULT_ROLES = ['super-admin', 'admin', 'user'];

export function RoleList() {
  const [roles, setRoles] = useState<Role[]>(DEMO_ROLES);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteName, setDeleteName] = useState<string>('');
  const toast = useToast();

  const handleDeleteClick = (id: number, name: string) => {
    if (DEFAULT_ROLES.includes(name)) {
      toast.error('Cannot delete', `Role "${name}" is a default role and cannot be deleted`);
      return;
    }
    setDeleteId(id);
    setDeleteName(name);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setRoles(roles.filter(r => r.id !== deleteId));
    toast.success('Role deleted', 'Role has been deleted successfully');
    setDeleteId(null);
    setDeleteName('');
  };

  const getRoleBadgeColor = (name: string) => {
    switch (name) {
      case 'super-admin': return 'bg-purple-500 hover:bg-purple-600';
      case 'admin': return 'bg-red-500 hover:bg-red-600';
      case 'user': return 'bg-blue-500 hover:bg-blue-600';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Shield className="h-7 w-7 sm:h-8 sm:w-8" />
            Roles
          </h1>
          <p className="text-muted-foreground text-sm">Manage user roles (demo data)</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/roles/create">
            <Plus className="mr-2 h-4 w-4" />
            Add Role
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role Name</TableHead>
                <TableHead>Guard</TableHead>
                <TableHead className="text-center">Users</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell>
                    <Badge className={getRoleBadgeColor(role.name)}>
                      {role.name}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{role.guard_name}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{role.users_count}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {DEFAULT_ROLES.includes(role.name) ? (
                      <Badge variant="outline">Default</Badge>
                    ) : (
                      <Badge variant="secondary">Custom</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {!DEFAULT_ROLES.includes(role.name) && (
                        <>
                          <Button variant="ghost" size="icon" asChild>
                            <Link to={`/roles/edit/${role.id}`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDeleteClick(role.id, role.name)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                      {DEFAULT_ROLES.includes(role.name) && (
                        <span className="text-xs text-muted-foreground px-2">Protected</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete Role"
        description={`Are you sure you want to delete role "${deleteName}"? Users with this role will lose their assigned role.`}
        type="danger"
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
      />
    </div>
  );
}
