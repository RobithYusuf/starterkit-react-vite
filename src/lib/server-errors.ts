import type { HttpError } from '@refinedev/core';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

/**
 * Puts validation errors from the server next to their fields. Errors for
 * fields that are not in the form end up in `errors.root.server`.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
): void {
  const { errors } = error as Partial<HttpError>;
  const other: string[] = [];
  let shouldFocus = true;

  for (const [name, value] of Object.entries(errors ?? {})) {
    if (typeof value === 'boolean') continue;
    const message = Array.isArray(value)
      ? value.join(' ')
      : typeof value === 'string'
        ? value
        : value.message;
    const field = fields.find((item) => item === name);
    if (field) {
      setError(field, { type: 'server', message }, { shouldFocus });
      shouldFocus = false;
    } else {
      other.push(message);
    }
  }
  if (other.length > 0) setError('root.server', { type: 'server', message: other.join(' ') });
}
