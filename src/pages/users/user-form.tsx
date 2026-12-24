import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { User, UserInput } from '@/types';
import { applyServerErrors } from '@/lib/server-errors';
import { useRoleOptions } from './use-role-options';
import { createUserSchema, type UserFormInput, type UserFormOutput } from './user-schema';

const FIELDS = [
  'name',
  'email',
  'phone',
  'role',
  'status',
  'company',
  'job_title',
  'address',
  'avatar_url',
  'password',
  'password_confirmation',
] as const satisfies (keyof UserFormInput)[];

/** The built-in role with the fewest permissions. */
const DEFAULT_ROLE = 'user';

interface UserFormProps {
  /** Leave out to create a user. */
  user?: User;
  /** Explains why the status is locked. */
  deactivateBlock?: string;
  /** Explains why the role is locked. */
  roleBlock?: string;
  /** Must reject with the `HttpError` when saving fails. */
  onSubmit: (input: UserInput) => Promise<void>;
  /** Opens the next page. Skipped if the user already left while saving. */
  onSaved: () => void;
}

export function UserForm({
  user,
  deactivateBlock,
  roleBlock,
  onSubmit,
  onSaved,
}: UserFormProps) {
  const isCreate = !user;
  const [isUploading, setIsUploading] = useState(false);
  const { canViewRoles, assignableRoles, isLoading: rolesLoading, isError } = useRoleOptions();
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UserFormInput, unknown, UserFormOutput>({
    resolver: zodResolver(createUserSchema({ passwordRequired: isCreate })),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role: user?.role ?? DEFAULT_ROLE,
      status: user?.status ?? 'active',
      company: user?.company ?? '',
      job_title: user?.job_title ?? '',
      address: user?.address ?? '',
      avatar_url: user?.avatar_url ?? '',
      password: '',
      password_confirmation: '',
    },
  });
  const leave = useUnsavedChanges(isDirty);

  const canChangeRole = canViewRoles && !rolesLoading && !isError && !roleBlock;
  const currentRole = user?.role ?? DEFAULT_ROLE;
  const roleOptions = [...new Set([currentRole, ...(canChangeRole ? assignableRoles : [])])];
  const roleHint = rolesLoading
    ? 'Loading roles...'
    : !canViewRoles
      ? 'You need permission to view roles to change this.'
      : isError
        ? 'The roles could not be loaded, so the role stays as it is.'
        : roleBlock;

  const submit = handleSubmit(async ({ password, password_confirmation, role, ...values }) => {
    try {
      await onSubmit({
        ...values,
        ...((isCreate || canChangeRole) && { role }),
        ...(password && { password, password_confirmation }),
      });
    } catch (error) {
      // The toast comes from Refine, only the field errors are left to show.
      applyServerErrors(error, FIELDS, setError);
      return;
    }
    leave(onSaved);
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
      {errors.root?.server && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.server.message}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField label="Name" error={errors.name?.message} required>
              {(field) => <Input autoComplete="off" {...field} {...register('name')} />}
            </FormField>
            <FormField label="Email" error={errors.email?.message} required>
              {(field) => (
                <Input type="email" autoComplete="off" {...field} {...register('email')} />
              )}
            </FormField>
            <FormField label="Role" error={errors.role?.message} hint={roleHint} required>
              {(field) => (
                <Controller
                  control={control}
                  name="role"
                  render={({ field: { ref, value, onChange, onBlur } }) => (
                    <Select value={value} onValueChange={onChange} disabled={!canChangeRole}>
                      <SelectTrigger ref={ref} onBlur={onBlur} {...field}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roleOptions.map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
            <FormField
              label="Status"
              error={errors.status?.message}
              hint={deactivateBlock ?? 'Inactive users cannot sign in.'}
              required
            >
              {(field) => (
                <Controller
                  control={control}
                  name="status"
                  render={({ field: { ref, value, onChange, onBlur } }) => (
                    <Select
                      value={value}
                      onValueChange={onChange}
                      disabled={Boolean(deactivateBlock)}
                    >
                      <SelectTrigger ref={ref} onBlur={onBlur} {...field}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField label="Avatar" error={errors.avatar_url?.message}>
              {(field) => (
                <Controller
                  control={control}
                  name="avatar_url"
                  render={({ field: { value, onChange } }) => (
                    <ImageUpload
                      value={value}
                      onChange={onChange}
                      onUploadingChange={setIsUploading}
                      folder="users"
                      {...field}
                    />
                  )}
                />
              )}
            </FormField>
            <FormField label="Phone" error={errors.phone?.message}>
              {(field) => <Input type="tel" autoComplete="off" {...field} {...register('phone')} />}
            </FormField>
            <FormField label="Company" error={errors.company?.message}>
              {(field) => <Input autoComplete="off" {...field} {...register('company')} />}
            </FormField>
            <FormField label="Job title" error={errors.job_title?.message}>
              {(field) => <Input autoComplete="off" {...field} {...register('job_title')} />}
            </FormField>
            <FormField label="Address" error={errors.address?.message}>
              {(field) => (
                <Textarea rows={3} autoComplete="off" {...field} {...register('address')} />
              )}
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{isCreate ? 'Password' : 'Change password'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              label="Password"
              error={errors.password?.message}
              hint={
                isCreate ? '8 to 72 characters.' : 'Leave empty to keep the current password.'
              }
              required={isCreate}
            >
              {(field) => (
                <PasswordInput autoComplete="new-password" {...field} {...register('password')} />
              )}
            </FormField>
            <FormField
              label="Confirm password"
              error={errors.password_confirmation?.message}
              required={isCreate}
            >
              {(field) => (
                <PasswordInput
                  autoComplete="new-password"
                  {...field}
                  {...register('password_confirmation')}
                />
              )}
            </FormField>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline">
          <Link to="/users">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting || isUploading}>
          {isSubmitting ? 'Saving...' : isCreate ? 'Create user' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
