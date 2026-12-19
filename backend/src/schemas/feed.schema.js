import { z } from 'zod';
import { pageSchema } from './common.schema.js';

const sort = z.enum(['latest', 'popular']);

export const latestFirstSchema = pageSchema.extend({ sort: sort.default('latest') });
export const popularFirstSchema = pageSchema.extend({ sort: sort.default('popular') });
