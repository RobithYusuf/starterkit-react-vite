import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { NotificationSettings } from '@/types';
import { KEEP_EDITS } from '@/lib/form-reset';
import { SettingsForm, type SettingsTabProps } from './settings-form';
import { useSaveSettings } from './use-save-settings';

const OPTIONS: { name: keyof NotificationSettings; label: string; description: string }[] = [
  {
    name: 'new_user',
    label: 'New users',
    description: 'Send an email when a user account is created.',
  },
  {
    name: 'security_alerts',
    label: 'Security alerts',
    description: 'Send an email about failed sign-ins and password changes.',
  },
  {
    name: 'weekly_report',
    label: 'Weekly report',
    description: 'Send a summary of the past week every Monday.',
  },
];

export function NotificationsTab({ settings, canUpdate }: SettingsTabProps<NotificationSettings>) {
  const id = useId();
  const { new_user, security_alerts, weekly_report } = settings;
  const form = useForm<NotificationSettings>({
    values: { new_user, security_alerts, weekly_report },
    resetOptions: KEEP_EDITS,
  });
  const { errors, isDirty } = form.formState;
  const { save, isSaving } = useSaveSettings('notifications', form);

  return (
    <SettingsForm
      title="Notifications"
      description="The emails that administrators receive."
      canUpdate={canUpdate}
      isDirty={isDirty}
      isSaving={isSaving}
      formError={errors.root?.server?.message}
      onSubmit={form.handleSubmit((values) => save(values))}
    >
      {OPTIONS.map(({ name, label, description }) => (
        <div key={name} className="flex items-center justify-between gap-4 rounded-lg border p-4">
          <div className="space-y-1">
            <Label htmlFor={`${id}-${name}`}>{label}</Label>
            <p id={`${id}-${name}-description`} className="text-sm text-muted-foreground">
              {description}
            </p>
          </div>
          <Controller
            control={form.control}
            name={name}
            render={({ field }) => (
              <Switch
                id={`${id}-${name}`}
                aria-describedby={`${id}-${name}-description`}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>
      ))}
    </SettingsForm>
  );
}
