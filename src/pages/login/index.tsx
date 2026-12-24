import { zodResolver } from '@hookform/resolvers/zod';
import { useKeys, useLogin, useNotification, type AuthActionResponse } from '@refinedev/core';
import { useMutationState } from '@tanstack/react-query';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SiteLogo } from '@/components/layout/site-logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { isDemoAuth } from '@/config/env';
import { DemoAccounts } from './demo-accounts';

const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

/**
 * The last failed attempt, read from the mutation cache instead of local state.
 * After every attempt Refine checks the session again, and `<Authenticated>`
 * unmounts this page meanwhile, so local state would lose the message.
 */
function useFailedLogin(): { email: string; message: string } | null {
  const { keys } = useKeys();
  const last = useMutationState({
    filters: { mutationKey: keys().auth().action('login').get() },
    select: ({ state }) => state,
  }).at(-1);

  const response = last?.data as AuthActionResponse | undefined;
  const hasFailed = last?.status === 'error' || response?.success === false;
  if (!last || !hasFailed) return null;
  return {
    email: (last.variables as LoginValues).email,
    message: (last.error ?? response?.error)?.message || 'Please try again.',
  };
}

export function LoginPage() {
  const { mutate: login, isPending } = useLogin<LoginValues>();
  const { close } = useNotification();
  const failure = useFailedLogin();
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: failure?.email ?? '', password: '' },
  });

  const hasFailed = failure !== null;
  useEffect(() => {
    if (hasFailed) setFocus('password');
  }, [hasFailed, setFocus]);

  // Refine reports a failed login with a toast. The alert below already says it.
  const closeToast = () => close?.('login-error');
  const onSubmit = handleSubmit((values) =>
    login(values, { onSuccess: closeToast, onError: closeToast }),
  );

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-md">
        <SiteLogo className="mb-6 justify-center text-xl" />
        <Card>
          <CardContent className="p-6 sm:p-6">
            <h1 className="text-xl font-semibold">Sign in</h1>
            <p className="mt-1 mb-6 text-sm text-muted-foreground">
              Use your account to open the admin panel.
            </p>

            {failure && (
              <div
                role="alert"
                className="mb-4 flex gap-3 rounded-md border border-destructive p-3 text-sm text-destructive"
              >
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-medium">Sign in failed</p>
                  <p>{failure.message}</p>
                </div>
              </div>
            )}

            <form noValidate onSubmit={onSubmit} className="space-y-4">
              <FormField label="Email" error={errors.email?.message} required>
                {(field) => (
                  <Input type="email" autoComplete="username" {...field} {...register('email')} />
                )}
              </FormField>
              <FormField label="Password" error={errors.password?.message} required>
                {(field) => (
                  <PasswordInput
                    autoComplete="current-password"
                    {...field}
                    {...register('password')}
                  />
                )}
              </FormField>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <LoaderCircle aria-hidden className="animate-spin" />}
                {isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            {isDemoAuth && <DemoAccounts onSelect={(credentials) => reset(credentials)} />}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
