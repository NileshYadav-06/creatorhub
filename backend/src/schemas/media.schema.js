import { z } from 'zod';

export const uploadSchema = z.object({
  purpose: z.enum(['avatar', 'cover', 'post'], 'Say what the file is for: avatar, cover or post'),
});
