import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/ui/form-field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { resolveImageUrl } from '@/lib/safe-url';
import { cn } from '@/lib/utils';
import { ACCENTS, type Accent, type GeneralSettings } from '@/types';
import { KEEP_EDITS } from '@/lib/form-reset';
import { SettingsForm, type SettingsTabProps } from './settings-form';
import { useSaveSettings } from './use-save-settings';

const schema = z.object({
  site_logo: z.string(),
  site_logo_style: z.enum(['icon_name', 'icon_only']),
  accent: z.enum(ACCENTS),
});

const LOGO_STYLES: { value: GeneralSettings['site_logo_style']; label: string }[] = [
  { value: 'icon_name', label: 'Logo and site name' },
  { value: 'icon_only', label: 'Logo only' },
];

/** The same colors as `--primary` in src/index.css, per accent and theme. */
const SWATCHES: Record<Accent, { label: string; className: string }> = {
  sky: { label: 'Sky', className: 'bg-sky-700 dark:bg-sky-400' },
  violet: { label: 'Violet', className: 'bg-violet-700 dark:bg-violet-400' },
  emerald: { label: 'Emerald', className: 'bg-emerald-700 dark:bg-emerald-400' },
  rose: { label: 'Rose', className: 'bg-rose-700 dark:bg-rose-400' },
  amber: { label: 'Amber', className: 'bg-amber-700 dark:bg-amber-400' },
};

const OPTION_CLASS =
  'flex cursor-pointer items-center gap-2 rounded-md border p-3 has-[[data-state=checked]]:border-primary has-[:disabled]:cursor-not-allowed';

function LogoPreview({ url }: { url: string }) {
  if (!url) return <p className="text-sm text-muted-foreground">No logo</p>;
  return <img src={url} alt="Current logo" className="size-32 rounded-lg border object-cover" />;
}

export function AppearanceTab({ settings, canUpdate }: SettingsTabProps<GeneralSettings>) {
  const id = useId();
  const [isUploading, setIsUploading] = useState(false);
  const { site_logo, site_logo_style, accent } = settings;
  const form = useForm({
    resolver: zodResolver(schema),
    values: { site_logo: site_logo ?? '', site_logo_style, accent },
    resetOptions: KEEP_EDITS,
  });
  const { errors, isDirty } = form.formState;
  const { save, isSaving } = useSaveSettings('general', form);

  return (
    <SettingsForm
      title="Appearance"
      description="The logo and brand color everyone sees, also on the login page."
      canUpdate={canUpdate}
      isDirty={isDirty && !isUploading}
      isSaving={isSaving}
      formError={errors.root?.server?.message}
      onSubmit={form.handleSubmit((values) => save(values))}
    >
      <FormField
        label="Logo"
        hint="Without a logo, the first letter of the site name is used."
        error={errors.site_logo?.message}
      >
        {(field) =>
          canUpdate ? (
            <Controller
              control={form.control}
              name="site_logo"
              render={({ field: { value, onChange } }) => (
                <ImageUpload
                  {...field}
                  value={value}
                  onChange={onChange}
                  onUploadingChange={setIsUploading}
                  folder="settings"
                />
              )}
            />
          ) : (
            <LogoPreview url={resolveImageUrl(site_logo)} />
          )
        }
      </FormField>

      <div className="space-y-2">
        <p id={`${id}-style`} className="text-sm font-medium">
          Logo style
        </p>
        <Controller
          control={form.control}
          name="site_logo_style"
          render={({ field }) => (
            <RadioGroup
              aria-labelledby={`${id}-style`}
              value={field.value}
              onValueChange={field.onChange}
              className="grid gap-2 sm:grid-cols-2"
            >
              {LOGO_STYLES.map(({ value, label }) => (
                <Label key={value} htmlFor={`${id}-${value}`} className={OPTION_CLASS}>
                  <RadioGroupItem id={`${id}-${value}`} value={value} />
                  {label}
                </Label>
              ))}
            </RadioGroup>
          )}
        />
      </div>

      <div className="space-y-2">
        <p id={`${id}-accent`} className="text-sm font-medium">
          Accent color
        </p>
        <Controller
          control={form.control}
          name="accent"
          render={({ field }) => (
            <RadioGroup
              aria-labelledby={`${id}-accent`}
              value={field.value}
              onValueChange={field.onChange}
              className="grid grid-cols-2 gap-2 sm:grid-cols-5"
            >
              {ACCENTS.map((value) => (
                <Label key={value} htmlFor={`${id}-${value}`} className={OPTION_CLASS}>
                  <RadioGroupItem id={`${id}-${value}`} value={value} />
                  <span
                    aria-hidden="true"
                    className={cn('size-4 shrink-0 rounded-full', SWATCHES[value].className)}
                  />
                  {SWATCHES[value].label}
                </Label>
              ))}
            </RadioGroup>
          )}
        />
      </div>
    </SettingsForm>
  );
}
