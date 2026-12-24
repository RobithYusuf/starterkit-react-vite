import { z } from 'zod';

/** Empty text means "not set", which the API stores as `null`. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);

// Shared with the profile page. Different limits would let one form save a value
// that the other one refuses.
export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name.')
  .max(255, 'Use at most 255 characters.');

export const phoneSchema = optionalText(50).refine(
  (value) => value === null || /^[+\d(][\d\s().\-/x]*$/i.test(value),
  'Enter a valid phone number.',
);

/** One schema for both forms. The password may stay empty while editing. */
export const createUserSchema = ({ passwordRequired }: { passwordRequired: boolean }) =>
  z
    .object({
      name: nameSchema,
      email: z
        .string()
        .trim()
        .min(1, 'Enter an email address.')
        .max(255, 'Use at most 255 characters.')
        .pipe(z.email('Enter a valid email address.')),
      phone: phoneSchema,
      role: z.string().min(1, 'Choose a role.'),
      status: z.enum(['active', 'inactive']),
      company: optionalText(255),
      job_title: optionalText(255),
      address: optionalText(500),
      // Uploads can be `data:` URLs in demo mode, so there is no length limit.
      avatar_url: z.string().transform((value) => value || null),
      password: z
        .string()
        .max(72, 'Use at most 72 characters.')
        .refine(
          (value) => value.length >= 8 || (value === '' && !passwordRequired),
          'Use at least 8 characters.',
        ),
      password_confirmation: z.string(),
    })
    .refine((values) => values.password === values.password_confirmation, {
      path: ['password_confirmation'],
      message: 'The passwords do not match.',
      // Report it together with the other errors, not only once those are fixed.
      when: () => true,
    });

type UserSchema = ReturnType<typeof createUserSchema>;
export type UserFormInput = z.input<UserSchema>;
export type UserFormOutput = z.output<UserSchema>;
