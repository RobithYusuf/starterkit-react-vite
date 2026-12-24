import { z } from 'zod';

/** `Content Éditor!` becomes `content-editor`. */
export function normalizeRoleName(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * An unchanged `currentName` is kept as it is. A backend may hold names in
 * another style, and editing the description must not rename the role.
 */
export const createRoleSchema = (currentName?: string) =>
  z.object({
    name: z
      .string()
      .transform((value) => (value === currentName ? value : normalizeRoleName(value)))
      .pipe(
        z
          .string()
          .min(1, 'Enter a name with at least one letter or digit.')
          .max(50, 'Use at most 50 characters.'),
      ),
    description: z
      .string()
      .trim()
      .max(255, 'Use at most 255 characters.')
      .transform((value) => value || null),
    permissions: z.array(z.string()),
  });

type RoleSchema = ReturnType<typeof createRoleSchema>;
export type RoleFormInput = z.input<RoleSchema>;
export type RoleFormOutput = z.output<RoleSchema>;
