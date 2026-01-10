import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Shield, User, Trash2, Search, X } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { axiosInstance } from '@/providers/data-provider';

interface UserData {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  image: string;
  role: string;
  phone: string;
  birthDate: string;
}

export function UserList() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [current, setCurrent] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const toast = useToast();

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const skip = (current - 1) * pageSize;
      let url = `/users?limit=${pageSize}&skip=${skip}`;
      
      if (search) {
        url = `/users/search?q=${search}&limit=${pageSize}&skip=${skip}`;
      }

      const { data } = await axiosInstance.get(url);
      
      // Add random role to each user for demo
      const roles = ['user', 'admin', 'super-admin'];
      const usersWithRoles = (data.users || []).map((user: UserData, index: number) => ({
        ...user,
        role: roles[index % 3],
      }));
      
      setUsers(usersWithRoles);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Error', 'Failed to fetch users');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [current, search]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await axiosInstance.delete(`/users/${deleteId}`);
      toast.success('User deleted', 'User has been deleted successfully');
      fetchUsers();
    } catch (error) {
      toast.error('Delete failed', 'Failed to delete user');
    } finally {
      setDeleteId(null);
    }
  };

  const pageCount = Math.ceil(total / pageSize);

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'super-admin': return 'bg-purple-500 hover:bg-purple-600 text-white';
      case 'admin': return 'bg-red-500 hover:bg-red-600 text-white';
      default: return 'bg-blue-500 hover:bg-blue-600 text-white';
    }
  };

  const isAdminRole = (role: string) => ['super-admin', 'admin'].includes(role);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Users</h1>
          <p className="text-muted-foreground text-sm">Data from DummyJSON API</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/users/create">
            <Plus className="mr-2 h-4 w-4" />
            Add User
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search users..." 
                className="pl-9" 
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrent(1);
                }}
              />
            </div>
            {search && (
              <Button type="button" variant="ghost" onClick={() => setSearch('')}>
                <X className="h-4 w-4 mr-1" /> Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">No users found</TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {user.image ? (
                          <img src={user.image} alt={user.firstName} className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            {isAdminRole(user.role) ? (
                              <Shield className="h-5 w-5 text-primary" />
                            ) : (
                              <User className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                        )}
                        <span className="font-medium">{user.firstName} {user.lastName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.phone}</TableCell>
                    <TableCell>
                      <Badge className={getRoleBadgeClass(user.role)}>
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`/users/show/${user.id}`}><Eye className="h-4 w-4" /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`/users/edit/${user.id}`}><Pencil className="h-4 w-4" /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(user.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {pageCount > 1 && (
        <Pagination
          current={current}
          pageCount={pageCount}
          total={total}
          pageSize={pageSize}
          onPageChange={setCurrent}
        />
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete User"
        description="Are you sure you want to delete this user? This action cannot be undone."
        type="danger"
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
      />
    </div>
  );
}
