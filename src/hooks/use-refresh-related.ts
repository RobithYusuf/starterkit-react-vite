import { useInvalidate } from '@refinedev/core';
import { useQueryClient } from '@tanstack/react-query';
import { refreshSession } from '@/providers/auth';

/**
 * Users and roles show parts of each other (`users_count`, the role name), and
 * a change to either can affect what the signed-in user may do.
 */
export function useRefreshRelated(related: 'users' | 'roles'): () => void {
  const invalidate = useInvalidate();
  const queryClient = useQueryClient();

  return () => {
    void invalidate({ resource: related, invalidates: ['resourceAll'] });
    refreshSession();
    void queryClient.invalidateQueries({ queryKey: ['auth', 'identity'] });
    void queryClient.invalidateQueries({ queryKey: ['access'] });
  };
}
