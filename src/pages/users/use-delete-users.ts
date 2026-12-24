import { useDelete, useInvalidate, type HttpError } from '@refinedev/core';
import { toast } from '@/stores';
import type { User } from '@/types';
import { useRefreshRelated } from '@/hooks/use-refresh-related';

/** Deletes one or more users and reports the result in a single toast. */
export function useDeleteUsers(): (users: User[]) => Promise<{ allDeleted: boolean }> {
  const { mutateAsync } = useDelete<User>();
  const invalidate = useInvalidate();
  const refreshRoles = useRefreshRelated('roles');

  return async (users) => {
    // `useDeleteMany` reports a total failure when only one of many fails.
    const results = await Promise.allSettled(
      users.map(({ id }) =>
        mutateAsync({
          resource: 'users',
          id,
          successNotification: false,
          errorNotification: false,
          invalidates: [],
        }),
      ),
    );
    void invalidate({ resource: 'users', invalidates: ['list', 'many'] });
    refreshRoles();

    const failures = results.filter((result) => result.status === 'rejected');
    const deleted = results.length - failures.length;
    if (failures.length === 0) {
      toast.success(deleted === 1 ? `${users[0].name} was deleted` : `${deleted} users were deleted`);
    } else {
      const { message } = failures[0].reason as HttpError;
      toast.error(
        users.length === 1
          ? `Could not delete ${users[0].name}`
          : `Could not delete ${failures.length} of ${users.length} users`,
        message,
      );
    }
    return { allDeleted: failures.length === 0 };
  };
}
