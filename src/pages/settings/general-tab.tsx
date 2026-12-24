import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { GeneralSettings } from '@/types';
import { KEEP_EDITS } from '@/lib/form-reset';
import { SettingsForm, type SettingsTabProps } from './settings-form';
import { useSaveSettings } from './use-save-settings';

const schema = z.object({
  site_name: z.string().trim().min(1, 'Enter a site name.').max(60, 'Use at most 60 characters.'),
  site_description: z.string().trim().max(200, 'Use at most 200 characters.'),
  contact_email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  contact_phone: z.string().trim().max(30, 'Use at most 30 characters.'),
});

export function GeneralTab({ settings, canUpdate }: SettingsTabProps<GeneralSettings>) {
  const { site_name, site_description, contact_email, contact_phone } = settings;
  const form = useForm({
    resolver: zodResolver(schema),
    values: {
      site_name,
      site_description: site_description ?? '',
      contact_email: contact_email ?? '',
      contact_phone: contact_phone ?? '',
    },
    resetOptions: KEEP_EDITS,
  });
  const { errors, isDirty } = form.formState;
  const { save, isSaving } = useSaveSettings('general', form);

  return (
    <SettingsForm
      title="General"
      description="The name and contact details of this application."
      canUpdate={canUpdate}
      isDirty={isDirty}
      isSaving={isSaving}
      formError={errors.root?.server?.message}
      onSubmit={form.handleSubmit((values) => save(values))}
    >
      <FormField
        label="Site name"
        hint="Shown in the sidebar, on the login page and in the browser tab."
        error={errors.site_name?.message}
        required
      >
        {(field) => <Input {...field} {...form.register('site_name')} />}
      </FormField>
      <FormField label="Description" error={errors.site_description?.message}>
        {(field) => <Textarea rows={3} {...field} {...form.register('site_description')} />}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Contact email" error={errors.contact_email?.message}>
          {(field) => <Input type="email" {...field} {...form.register('contact_email')} />}
        </FormField>
        <FormField label="Contact phone" error={errors.contact_phone?.message}>
          {(field) => <Input type="tel" {...field} {...form.register('contact_phone')} />}
        </FormField>
      </div>
    </SettingsForm>
  );
}
