import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MailSettings } from '@/types';
import { KEEP_EDITS } from '@/lib/form-reset';
import { SettingsForm, type SettingsTabProps } from './settings-form';
import { useSaveSettings } from './use-save-settings';

const PORT_MESSAGE = 'Enter a port from 1 to 65535.';

const schema = z.object({
  host: z.string().trim().min(1, 'Enter the address of the mail server.'),
  port: z.int(PORT_MESSAGE).min(1, PORT_MESSAGE).max(65535, PORT_MESSAGE),
  username: z.string().trim(),
  encryption: z.enum(['none', 'tls', 'ssl']),
  from_address: z.email('Enter a valid email address.'),
  password: z.string(),
});

const ENCRYPTION_LABELS: Record<MailSettings['encryption'], string> = {
  tls: 'STARTTLS (usually port 587)',
  ssl: 'SSL/TLS (usually port 465)',
  none: 'None',
};

export function EmailTab({ settings, canUpdate }: SettingsTabProps<MailSettings>) {
  const { host, port, username, encryption, from_address, has_password } = settings;
  const form = useForm({
    resolver: zodResolver(schema),
    values: {
      host: host ?? '',
      port,
      username: username ?? '',
      encryption,
      from_address: from_address ?? '',
      password: '',
    },
    resetOptions: KEEP_EDITS,
  });
  const { errors, isDirty } = form.formState;
  const { save, isSaving } = useSaveSettings('mail', form);

  return (
    <SettingsForm
      title="Email"
      description="The SMTP server that sends the emails of this application."
      canUpdate={canUpdate}
      isDirty={isDirty}
      isSaving={isSaving}
      formError={errors.root?.server?.message}
      onSubmit={form.handleSubmit(({ password, ...mail }) =>
        // An empty password means "keep the saved one", so it is left out.
        save(password ? { ...mail, password } : mail, () =>
          form.resetField('password', { defaultValue: '' }),
        ),
      )}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Host" error={errors.host?.message} required>
          {(field) => <Input placeholder="smtp.example.com" {...field} {...form.register('host')} />}
        </FormField>
        <FormField label="Port" error={errors.port?.message} required>
          {(field) => (
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={65535}
              {...field}
              {...form.register('port', { valueAsNumber: true })}
            />
          )}
        </FormField>
        <FormField label="Username" error={errors.username?.message}>
          {(field) => <Input autoComplete="off" {...field} {...form.register('username')} />}
        </FormField>
        <FormField
          label="Password"
          hint={
            has_password
              ? 'A password is saved. Leave this empty to keep it.'
              : 'No password is saved yet.'
          }
          error={errors.password?.message}
        >
          {(field) => (
            <PasswordInput autoComplete="new-password" {...field} {...form.register('password')} />
          )}
        </FormField>
        <FormField label="Encryption" error={errors.encryption?.message}>
          {(field) => (
            <Controller
              control={form.control}
              name="encryption"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <Select value={value} onValueChange={onChange}>
                  <SelectTrigger {...field} ref={ref} onBlur={onBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ENCRYPTION_LABELS).map(([option, label]) => (
                      <SelectItem key={option} value={option}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="From address" error={errors.from_address?.message} required>
          {(field) => <Input type="email" {...field} {...form.register('from_address')} />}
        </FormField>
      </div>
    </SettingsForm>
  );
}
