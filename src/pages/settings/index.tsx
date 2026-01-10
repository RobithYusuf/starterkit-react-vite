import { useState } from 'react';
import { Save, Settings, Globe, Mail, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export function SettingsPage() {
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);

  /**
   * ============================================================
   * HARDCODED DATA - Replace with API call when backend is ready
   * ============================================================
   * Example: Load settings from API on mount
   * useEffect(() => {
   *   const fetchSettings = async () => {
   *     const { data } = await axiosInstance.get('/settings');
   *     setGeneral(data.general);
   *     setNotifications(data.notifications);
   *   };
   *   fetchSettings();
   * }, []);
   * ============================================================
   */
  const [general, setGeneral] = useState({
    site_name: 'Admin Panel',
    site_description: 'Admin Panel Starterkit',
    contact_email: 'admin@example.com',
    contact_phone: '+1 234 567 8900',
  });

  const [notifications, setNotifications] = useState({
    email_notifications: true,
    push_notifications: false,
  });

  const handleGeneralChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGeneral({ ...general, [e.target.name]: e.target.value });
  };

  const handleSaveGeneral = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    toast.success('Settings saved', 'General settings have been updated');
    setIsLoading(false);
  };

  const handleSaveNotifications = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    toast.success('Settings saved', 'Notification settings have been updated');
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Settings className="h-7 w-7 sm:h-8 sm:w-8" />
          Settings
        </h1>
        <p className="text-muted-foreground text-sm">Manage your application settings</p>
      </div>

      <div className="grid gap-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              General Settings
            </CardTitle>
            <CardDescription>Basic information about your application</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="site_name">Site Name</Label>
                <Input
                  id="site_name"
                  name="site_name"
                  value={general.site_name}
                  onChange={handleGeneralChange}
                  placeholder="My Application"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="site_description">Site Description</Label>
                <Input
                  id="site_description"
                  name="site_description"
                  value={general.site_description}
                  onChange={handleGeneralChange}
                  placeholder="A brief description"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contact_email">Contact Email</Label>
                <Input
                  id="contact_email"
                  name="contact_email"
                  type="email"
                  value={general.contact_email}
                  onChange={handleGeneralChange}
                  placeholder="contact@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_phone">Contact Phone</Label>
                <Input
                  id="contact_phone"
                  name="contact_phone"
                  value={general.contact_phone}
                  onChange={handleGeneralChange}
                  placeholder="+1 234 567 8900"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveGeneral} disabled={isLoading}>
                <Save className="mr-2 h-4 w-4" />
                {isLoading ? 'Saving...' : 'Save General Settings'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Email Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Settings
            </CardTitle>
            <CardDescription>Configure email server settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smtp_host">SMTP Host</Label>
                <Input
                  id="smtp_host"
                  placeholder="smtp.example.com"
                  defaultValue=""
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp_port">SMTP Port</Label>
                <Input
                  id="smtp_port"
                  placeholder="587"
                  defaultValue=""
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smtp_user">SMTP Username</Label>
                <Input
                  id="smtp_user"
                  placeholder="user@example.com"
                  defaultValue=""
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp_pass">SMTP Password</Label>
                <Input
                  id="smtp_pass"
                  type="password"
                  placeholder="********"
                  defaultValue=""
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" disabled={isLoading}>
                <Save className="mr-2 h-4 w-4" />
                Save Email Settings
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Settings
            </CardTitle>
            <CardDescription>Configure how you receive notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-muted-foreground">Receive notifications via email</p>
              </div>
              <input
                type="checkbox"
                checked={notifications.email_notifications}
                onChange={(e) => setNotifications({ ...notifications, email_notifications: e.target.checked })}
                className="h-5 w-5"
              />
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-sm text-muted-foreground">Receive browser push notifications</p>
              </div>
              <input
                type="checkbox"
                checked={notifications.push_notifications}
                onChange={(e) => setNotifications({ ...notifications, push_notifications: e.target.checked })}
                className="h-5 w-5"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveNotifications} disabled={isLoading}>
                <Save className="mr-2 h-4 w-4" />
                {isLoading ? 'Saving...' : 'Save Notification Settings'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
