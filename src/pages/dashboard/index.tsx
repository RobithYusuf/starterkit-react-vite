import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Shield,
  Package,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { axiosInstance } from '@/providers/data-provider';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  href?: string;
}

function StatCard({ title, value, icon: Icon, description, href }: StatCardProps) {
  const content = (
    <Card className={href ? 'hover:bg-muted/50 transition-colors cursor-pointer' : ''}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 p-4 sm:p-6 sm:pb-2">
        <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground truncate pr-2">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="text-xl sm:text-2xl font-bold truncate">{value}</div>
        {description && (
          <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );

  return href ? <Link to={href}>{content}</Link> : content;
}

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  image: string;
}

export function DashboardPage() {
  const [stats, setStats] = useState({
    users: 0,
    products: 0,
    posts: 0,
  });
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch stats from DummyJSON
        const [usersRes, productsRes, postsRes] = await Promise.all([
          axiosInstance.get('/users?limit=5'),
          axiosInstance.get('/products?limit=1'),
          axiosInstance.get('/posts?limit=1'),
        ]);

        setStats({
          users: usersRes.data.total || 0,
          products: productsRes.data.total || 0,
          posts: postsRes.data.total || 0,
        });

        setRecentUsers(usersRes.data.users || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Welcome back! Data from DummyJSON public API.</p>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Users"
          value={stats.users}
          icon={Users}
          description="From DummyJSON API"
          href="/users"
        />
        <StatCard
          title="Products"
          value={stats.products}
          icon={Package}
          description="Sample products"
        />
        <StatCard
          title="Posts"
          value={stats.posts}
          icon={FileText}
          description="Sample posts"
        />
        <StatCard
          title="Roles"
          value={3}
          icon={Shield}
          description="super-admin, admin, user"
          href="/roles"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Users</CardTitle>
            <Link to="/users" className="text-sm text-primary hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentUsers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No users found</p>
            ) : (
              <div className="space-y-4">
                {recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-3 border-b pb-3 last:border-0 last:pb-0">
                    <img
                      src={user.image}
                      alt={user.firstName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{user.firstName} {user.lastName}</p>
                      <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground text-sm">
              This starterkit uses <a href="https://dummyjson.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">DummyJSON</a> as a public API for demo purposes.
            </p>
            <div className="text-sm space-y-1">
              <p><strong>Available endpoints:</strong></p>
              <ul className="list-disc list-inside text-muted-foreground">
                <li>/users - 100 sample users</li>
                <li>/products - 100 sample products</li>
                <li>/posts - 150 sample posts</li>
              </ul>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Replace with your own Laravel backend API when ready.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
