import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Placeholder shape. Announce the loading state on the container instead. */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}
