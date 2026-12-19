import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'This id is not valid');

// ?cursor=...&limit=20
export const pageSchema = z.object({
  cursor: objectId.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
