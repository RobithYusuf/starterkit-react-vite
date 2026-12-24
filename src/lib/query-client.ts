import { QueryClient, type Query } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // By default requests wait silently while the browser says it is offline. An
      // error with a retry button is clearer, and demo mode needs no network at all.
      networkMode: 'always',
      refetchOnReconnect: true,
      staleTime: 5_000,
      retry: (failureCount, error) => {
        const status = (error as { statusCode?: number }).statusCode;
        // Client errors will not fix themselves, only retry the rest once.
        return !(status && status >= 400 && status < 500) && failureCount < 1;
      },
    },
    mutations: { networkMode: 'always' },
  },
});

// A cached "signed out" must not send someone back to the login page right after
// they signed in, so every mounted guard checks again.
queryClient.setQueryDefaults(['auth'], { staleTime: 0 });

const CHECK_KEY = ['auth', 'check'];

/** Everything that depends on who is signed in, except for the session check itself. */
const isPrivate = ({ queryKey }: Query) =>
  !(queryKey[0] === 'auth' && queryKey[1] === 'check') && !queryKey.includes('public');

/**
 * Drops everything the previous user loaded, so the next person signing in on
 * this browser never sees it.
 */
export function clearPrivateCache(): void {
  queryClient.removeQueries({ predicate: isPrivate });
}

/** The same while pages are open: they load again for the new user. */
export function reloadPrivateCache(): void {
  void queryClient.resetQueries({ predicate: isPrivate });
}

/**
 * Tells the open page that the session is over. `RequireAuth` then shows the login
 * page and remembers the address, which a sign-out through Refine would lose.
 */
export function markSignedOut(): void {
  queryClient.setQueryData(CHECK_KEY, { authenticated: false });
}
