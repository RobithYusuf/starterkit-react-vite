import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { resetDemoDb } from '@/lib/demo-db';
import { authProvider } from '@/providers/auth';

export function DemoDataCard() {
  const [isOpen, setIsOpen] = useState(false);

  const handleReset = async () => {
    await authProvider.logout({});
    resetDemoDb();
    // A full reload also drops everything that is still cached in memory.
    window.location.assign('/login');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Demo data</CardTitle>
        <CardDescription>
          Users, roles and settings are stored in this browser only. Resetting brings back the
          original sample data.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          <RotateCcw aria-hidden="true" />
          Reset demo data
        </Button>
        <ConfirmDialog
          open={isOpen}
          onOpenChange={setIsOpen}
          title="Reset demo data?"
          description="All your changes to users, roles and settings are deleted and you are signed out. This cannot be undone."
          confirmText="Reset and sign out"
          onConfirm={handleReset}
        />
      </CardContent>
    </Card>
  );
}
