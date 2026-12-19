import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'This id is not valid');

// ?cursor=...&limit=20. The two forms of a cursor are explained in lib/page.js.
export const pageSchema = z.object({
  cursor: z
    .string()
    .regex(/^(\d{1,15}(\.\d{1,20})?_)?[0-9a-f]{24}$/, 'This cursor is not valid')
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// Text with several lines. Line breaks are fine, other control characters are not.
export function longText(maxLength) {
  return z
    .string('Enter a text')
    .trim()
    .transform((text) => text.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n'))
    .pipe(
      z
        .string()
        .max(maxLength, `Use at most ${maxLength} characters`)
        .regex(/^(\n|\P{Cc})*$/u, 'Use letters, numbers and normal signs'),
    );
}
