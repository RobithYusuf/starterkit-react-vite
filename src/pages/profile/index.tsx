import { useGetIdentity } from '@refinedev/core';
import { CircleUser } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { isDemoAuth } from '@/config/env';
import type { Identity } from '@/types';
import { DemoDataCard } from './demo-data-card';
import { PasswordForm } from './password-form';
import { ProfileForm } from './profile-form';

function PersonalDetails() {
  const { data: identity, isLoading, isFetching, refetch } = useGetIdentity<Identity | null>();

  if (identity) return <ProfileForm identity={identity} />;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-4 sm:pt-6" aria-busy="true">
          <span className="sr-only">Loading your profile</span>
          <Skeleton className="size-24" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent role="alert" className="space-y-3 pt-4 sm:pt-6">
        <p className="font-medium">Your profile could not be loaded.</p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Manage your personal details and password."
        icon={CircleUser}
      />
      <PersonalDetails />
      <PasswordForm />
      {isDemoAuth && <DemoDataCard />}
    </div>
  );
}
