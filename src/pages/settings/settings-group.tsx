import { useCan, useOne } from '@refinedev/core';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { SettingsMap } from '@/types';
import type { SettingsGroupId } from './use-save-settings';

interface SettingsGroupProps<Id extends SettingsGroupId> {
  id: Id;
  children: (settings: SettingsMap[Id], canUpdate: boolean) => ReactNode;
}

/** Loads one settings group and only renders the form once there is data to edit. */
export function SettingsGroup<Id extends SettingsGroupId>({ id, children }: SettingsGroupProps<Id>) {
  const { result, query } = useOne<SettingsMap[Id]>({
    resource: 'settings',
    id,
    errorNotification: false,
  });
  const access = useCan({ resource: 'settings', action: 'edit' });

  if (query.isError && !result) {
    return (
      <Card>
        <CardContent role="alert" className="space-y-3 pt-4 sm:pt-6">
          <p className="font-medium">These settings could not be loaded.</p>
          <p className="text-sm text-muted-foreground">{query.error.message}</p>
          <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!result || access.isLoading) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-4 sm:pt-6" aria-busy="true">
          <span className="sr-only">Loading settings</span>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }

  return children(result, access.data?.can ?? false);
}
