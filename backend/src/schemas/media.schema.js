import { z } from 'zod';

export const uploadSchema = z.object({
  purpose: z.enum(['avatar', 'cover'], 'Say what the picture is for: avatar or cover'),
});
