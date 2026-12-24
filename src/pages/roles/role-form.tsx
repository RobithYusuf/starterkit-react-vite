import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { PermissionMatrix } from '@/components/permission-matrix';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { applyServerErrors } from '@/lib/server-errors';
import type { Role, RoleInput } from '@/types';
import {
  createRoleSchema,
  normalizeRoleName,
  type RoleFormInput,
  type RoleFormOutput,
} from './role-schema';

const FIELDS = ['name', 'description', 'permissions'] as const satisfies (keyof RoleFormInput)[];

interface RoleFormProps {
  /** Leave out to create a role. */
  role?: Role;
  /** The signed-in user has this role. */
  isOwnRole?: boolean;
  /** Must reject with the `HttpError` when saving fails. */
  onSubmit: (input: RoleInput) => Promise<void>;
  /** Opens the next page. Skipped if the user already left while saving. */
  onSaved: () => void;
}

export function RoleForm({ role, isOwnRole = false, onSubmit, onSaved }: RoleFormProps) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<RoleFormInput, unknown, RoleFormOutput>({
    resolver: zodResolver(createRoleSchema(role?.name)),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissions: role?.permissions ?? [],
    },
  });
  const leave = useUnsavedChanges(isDirty);

  const typedName = useWatch({ control, name: 'name' });
  const savedName = typedName === role?.name ? typedName : normalizeRoleName(typedName);

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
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

      <Card>
        <CardHeader>
          <CardTitle>Role</CardTitle>
        </CardHeader>
        <CardContent className="max-w-xl space-y-4">
          <div className="space-y-2">
            <FormField
              label="Name"
              error={errors.name?.message}
              hint={
                role?.is_system
                  ? 'Built-in roles cannot be renamed.'
                  : 'Lowercase letters, digits and hyphens. Other text is converted.'
              }
              required
            >
              {(field) => (
                <Input
                  autoComplete="off"
                  readOnly={role?.is_system}
                  {...field}
                  {...register('name')}
                />
              )}
            </FormField>
            {savedName && savedName !== typedName && (
              <p role="status" className="text-sm">
                Will be saved as <code className="rounded bg-muted px-1.5 py-0.5">{savedName}</code>
              </p>
            )}
          </div>
          <FormField label="Description" error={errors.description?.message}>
            {(field) => <Input autoComplete="off" {...field} {...register('description')} />}
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permissions</CardTitle>
          {isOwnRole && (
            <CardDescription>
              This is your own role. You also lose every permission that you remove here.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <Controller
            control={control}
            name="permissions"
            render={({ field: { value, onChange } }) => (
              <PermissionMatrix value={value} onChange={onChange} />
            )}
          />
          {errors.permissions && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {errors.permissions.message}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline">
          <Link to="/roles">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : role ? 'Save changes' : 'Create role'}
        </Button>
      </div>
    </form>
  );
}
