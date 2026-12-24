import { zodResolver } from '@hookform/resolvers/zod';
import { useInvalidateAuthStore, useUpdate, type HttpError } from '@refinedev/core';
import { Save } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { KEEP_EDITS, MARK_SAVED } from '@/lib/form-reset';
import { applyServerErrors } from '@/lib/server-errors';
import { nameSchema, phoneSchema } from '@/pages/users/user-schema';
import { refreshSession } from '@/providers/auth';
import type { Identity, User, UserInput } from '@/types';

const schema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  avatar_url: z.string(),
});

export function ProfileForm({ identity }: { identity: Identity }) {
  const invalidateAuth = useInvalidateAuthStore();
  const [isUploading, setIsUploading] = useState(false);
  const { mutate, mutation } = useUpdate<User, HttpError, UserInput>({
    resource: 'users',
    id: identity.id,
    successNotification: { type: 'success', message: 'Profile saved' },
  });
  const form = useForm({
    resolver: zodResolver(schema),
    values: {
      name: identity.name,
      phone: identity.phone ?? '',
      avatar_url: identity.avatar_url ?? '',
    },
    resetOptions: KEEP_EDITS,
  });
  const { errors, isDirty } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(({ name, phone, avatar_url }) => {
    const submitted = form.getValues();
    mutate(
      { values: { name, phone, avatar_url: avatar_url || null } },
      {
        onSuccess: () => {
          form.reset(submitted, MARK_SAVED);
          // The header shows the identity, which has its own cache.
          refreshSession();
          void invalidateAuth();
        },
        onError: (error) =>
          applyServerErrors(error, ['name', 'phone', 'avatar_url'], form.setError),
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Personal details</CardTitle>
          <CardDescription>
            Only an administrator can change your email address and role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {errors.root?.server && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.server.message}
            </p>
          )}
          <FormField label="Photo" error={errors.avatar_url?.message}>
            {(field) => (
              <Controller
                control={form.control}
                name="avatar_url"
                render={({ field: { value, onChange } }) => (
                  <ImageUpload
                    {...field}
                    value={value}
                    onChange={onChange}
                    onUploadingChange={setIsUploading}
                    folder="users"
                  />
                )}
              />
            )}
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Name" error={errors.name?.message} required>
              {(field) => <Input autoComplete="name" {...field} {...form.register('name')} />}
            </FormField>
            <FormField label="Phone" error={errors.phone?.message}>
              {(field) => (
                <Input type="tel" autoComplete="tel" {...field} {...form.register('phone')} />
              )}
            </FormField>
            <FormField label="Email">
              {(field) => <Input {...field} value={identity.email} readOnly className="bg-muted" />}
            </FormField>
            <FormField label="Role">
              {(field) => <Input {...field} value={identity.role} readOnly className="bg-muted" />}
            </FormField>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={!isDirty || isUploading || mutation.isPending}>
              <Save aria-hidden="true" />
              {mutation.isPending ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
