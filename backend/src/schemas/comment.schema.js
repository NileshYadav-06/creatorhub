import { z } from 'zod';
import { longText, objectId, pageSchema } from './common.schema.js';

const text = longText(2000).refine((value) => value !== '', 'Write something first');

// parentId: the comment that this one answers
export const createCommentSchema = z.object({ text, parentId: objectId.nullish() });

export const updateCommentSchema = z.object({ text });

// Without parentId: the comments of the first level
export const listCommentsSchema = pageSchema.extend({ parentId: objectId.optional() });
