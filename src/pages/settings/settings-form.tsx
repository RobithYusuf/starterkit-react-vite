import { Save } from 'lucide-react';
import type { ReactNode, SubmitEventHandler } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Props shared by the form of every settings tab. */
export interface SettingsTabProps<TSettings> {
  settings: TSettings;
  canUpdate: boolean;
}

interface SettingsFormProps {
  title: string;
  description: string;
  canUpdate: boolean;
  isDirty: boolean;
  isSaving: boolean;
  /** A server message that belongs to no single field. */
  formError: string | undefined;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  children: ReactNode;
}

export function SettingsForm({
  title,
  description,
  canUpdate,
  isDirty,
  isSaving,
  formError,
  onSubmit,
  children,
}: SettingsFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}
          {/* A disabled fieldset disables every control inside it. */}
          <fieldset disabled={!canUpdate} className="min-w-0 space-y-5">
            <legend className="sr-only">{title}</legend>
            {children}
          </fieldset>
          {canUpdate ? (
            <div className="flex justify-end">
              <Button type="submit" disabled={!isDirty || isSaving}>
                <Save aria-hidden="true" />
                {isSaving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              You can view these settings, but you do not have permission to change them.
            </p>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
