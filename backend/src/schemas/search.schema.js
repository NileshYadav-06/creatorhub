import { z } from 'zod';
import { pageSchema } from './common.schema.js';

const q = z.string().trim().min(2, 'Enter at least 2 characters').max(80, 'Use at most 80 characters');

export const searchSchema = pageSchema.extend({
  q,
  type: z.enum(['users', 'communities', 'posts']),
  sort: z.enum(['popular', 'latest']).default('popular'),
});

export const suggestionsSchema = z.object({ q });

export const trendingSchema = z.object({
  type: z.enum(['posts', 'communities']).default('posts'),
  window: z.enum(['day', 'week']).default('day'),
});
