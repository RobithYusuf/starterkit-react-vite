import type { HttpError } from '@refinedev/core';
import { SearchX, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { StateMessage } from '@/components/data-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface RecordFallbackProps {
  /** For example "User". */
  label: string;
  listPath: string;
  error: HttpError | null;
  onRetry: () => void;
}

/** What a detail or edit page shows while it has no record. */
export function RecordFallback({ label, listPath, error, onRetry }: RecordFallbackProps) {
  if (!error) {
    return (
      <Card role="status">
        <span className="sr-only">Loading...</span>
        <CardContent className="space-y-4 pt-4 sm:pt-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-2/3" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      {error.statusCode === 404 ? (
        <StateMessage
          role="alert"
          icon={SearchX}
          title={`${label} not found`}
          description="It may have been deleted, or the link is wrong."
          action={
            <Button asChild variant="outline">
              <Link to={listPath}>Back to the list</Link>
            </Button>
          }
        />
      ) : (
        <StateMessage
          role="alert"
          icon={TriangleAlert}
          title={`Could not load this ${label.toLowerCase()}`}
          description={error.message}
          action={
            <Button type="button" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      )}
    </Card>
  );
}
