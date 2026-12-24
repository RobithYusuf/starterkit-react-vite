import { useId, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/** Spread these on the control. */
export interface FormFieldControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  'aria-required': true | undefined;
}

interface FormFieldProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: (field: FormFieldControlProps) => ReactNode;
}

/**
 * Id of the label that `FormField` renders for a control. `<label for>` only
 * names native controls, others need `aria-labelledby={fieldLabelId(id)}`.
 */
export function fieldLabelId(controlId: string): string {
  return `${controlId}-label`;
}

export function FormField({ label, error, hint, required, className, children }: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');

  return (
    <div className={cn('space-y-2', className)}>
      <Label
        id={fieldLabelId(id)}
        htmlFor={id}
        className="inline-block"
        onClick={() => {
          // Browsers do not forward label clicks to rich text editors.
          const control = document.getElementById(id);
          if (control?.isContentEditable) control.focus();
        }}
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
        'aria-required': required || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
