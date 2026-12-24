import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdatePassword } from '@refinedev/core';
import { KeyRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { PasswordInput } from '@/components/ui/password-input';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { applyServerErrors } from '@/lib/server-errors';

const schema = z
  .object({
    current_password: z.string().min(1, 'Enter your current password.'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .max(72, 'Use at most 72 characters.'),
    password_confirmation: z.string().min(1, 'Repeat the new password.'),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
    // Report a mismatch together with the other errors, not after they are fixed.
    when: ({ value }) => Boolean((value as PasswordValues).password_confirmation),
  });

interface PasswordValues {
  current_password: string;
  password: string;
  password_confirmation: string;
}

const EMPTY: PasswordValues = { current_password: '', password: '', password_confirmation: '' };

const FIELDS = ['current_password', 'password', 'password_confirmation'] as const;

export function PasswordForm() {
  const { mutate, isPending } = useUpdatePassword<PasswordValues>();
  const form = useForm<PasswordValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const { errors, isDirty } = form.formState;
  useUnsavedChanges(isDirty);

  // The hook merges the query string into the request. Sending all three fields
  // every time makes sure that a crafted link cannot fill in one of them.
  const onSubmit = form.handleSubmit((values) =>
    mutate(values, {
      // A refused password also arrives here, as `success: false`.
      onSuccess: ({ success, error }) => {
        if (success) form.reset(EMPTY);
        else applyServerErrors(error ?? {}, FIELDS, form.setError);
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Use a long password that you do not use anywhere else.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <FormField
            label="Current password"
            error={errors.current_password?.message}
            required
          >
            {(field) => (
              <PasswordInput
                autoComplete="current-password"
                {...field}
                {...form.register('current_password')}
              />
            )}
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="New password"
              hint="8 to 72 characters."
              error={errors.password?.message}
              required
            >
              {(field) => (
                <PasswordInput
                  autoComplete="new-password"
                  {...field}
                  {...form.register('password')}
                />
              )}
            </FormField>
            <FormField
              label="Confirm new password"
              error={errors.password_confirmation?.message}
              required
            >
              {(field) => (
                <PasswordInput
                  autoComplete="new-password"
                  {...field}
                  {...form.register('password_confirmation')}
                />
              )}
            </FormField>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isPending}>
              <KeyRound aria-hidden="true" />
              {isPending ? 'Changing...' : 'Change password'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
