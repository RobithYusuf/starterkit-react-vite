import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Shield, User, Mail, Calendar, Phone, MapPin, Building } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { axiosInstance } from '@/providers/data-provider';

interface UserData {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  image: string;
  birthDate: string;
  age: number;
  address: {
    address: string;
    city: string;
    state: string;
    country: string;
  };
  company: {
    name: string;
    title: string;
    department: string;
  };
}

export function UserShow() {
  const { uuid } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data } = await axiosInstance.get(`/users/${uuid}`);
        setUser(data);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, [uuid]);

  if (isLoading) {
    return <div className="flex items-center justify-center py-20">Loading...</div>;
  }

  if (!user) {
    return <div className="flex items-center justify-center py-20">User not found</div>;
  }

  const roles = ['user', 'admin', 'super-admin'];
  const role = roles[user.id % 3];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/users')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-4 flex-1">
          {user.image && (
            <img src={user.image} alt={user.firstName} className="h-16 w-16 rounded-full object-cover" />
          )}
          <div>
            <h1 className="text-3xl font-bold">{user.firstName} {user.lastName}</h1>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Badge variant={role === 'admin' ? 'default' : 'secondary'} className="text-base px-4 py-1">
          {role === 'admin' || role === 'super-admin' ? <Shield className="h-4 w-4 mr-2" /> : <User className="h-4 w-4 mr-2" />}
          {role.toUpperCase()}
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>User Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <dt className="text-sm text-muted-foreground">Full Name</dt>
                <dd className="font-medium">{user.firstName} {user.lastName}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <dt className="text-sm text-muted-foreground">Email</dt>
                <dd className="font-medium">{user.email}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <dt className="text-sm text-muted-foreground">Phone</dt>
                <dd className="font-medium">{user.phone}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <dt className="text-sm text-muted-foreground">Birth Date</dt>
                <dd className="font-medium">{user.birthDate} ({user.age} years old)</dd>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Address & Company</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <dt className="text-sm text-muted-foreground">Address</dt>
                <dd className="font-medium">
                  {user.address?.address}<br />
                  {user.address?.city}, {user.address?.state}<br />
                  {user.address?.country}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-4 border-t">
              <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <dt className="text-sm text-muted-foreground">Company</dt>
                <dd className="font-medium">
                  {user.company?.name}<br />
                  <span className="text-sm text-muted-foreground">{user.company?.title} - {user.company?.department}</span>
                </dd>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
