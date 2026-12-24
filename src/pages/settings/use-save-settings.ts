import { useUpdate, type BaseRecord, type HttpError } from '@refinedev/core';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { applyServerErrors } from '@/lib/server-errors';
import type { GeneralSettings, MailSettingsInput, NotificationSettings } from '@/types';
import { MARK_SAVED } from '@/lib/form-reset';

/** What each settings group accepts. Tabs that share a group send only their own fields. */
interface SettingsPayloads {
  general: Partial<GeneralSettings>;
  mail: MailSettingsInput;
  notifications: NotificationSettings;
}

export type SettingsGroupId = keyof SettingsPayloads;

export function useSaveSettings<Id extends SettingsGroupId, TValues extends FieldValues>(
  id: Id,
  form: UseFormReturn<TValues>,
) {
  const { mutate, mutation } = useUpdate<BaseRecord, HttpError, SettingsPayloads[Id]>({
    resource: 'settings',
    id,
    // Also reloads `public`, which feeds the header, the sidebar and the accent color.
    invalidates: ['resourceAll'],
    successNotification: { type: 'success', message: 'Settings saved' },
  });
  useUnsavedChanges(form.formState.isDirty);

  const save = (payload: SettingsPayloads[Id], onSaved?: () => void) => {
    const submitted = form.getValues();
    mutate(
      { values: payload },
      {
        onSuccess: () => {
          form.reset(submitted, MARK_SAVED);
          onSaved?.();
        },
        onError: (error) =>
          applyServerErrors(error, Object.keys(submitted) as Path<TValues>[], form.setError),
      },
    );
  };

  return { save, isSaving: mutation.isPending };
}
