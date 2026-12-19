import { z } from 'zod';
import { longText, objectId } from './common.schema.js';

const text = longText(5000);

const altText = z
  .string()
  .trim()
  .max(300, 'Use at most 300 characters')
  .regex(/^\P{Cc}*$/u, 'Use one line of normal text')
  .default('');

const size = z.number().int().min(1).max(20_000);

// "#Street_Photo" and "street_photo" are the same tag
const tags = z
  .array(
    z
      .string()
      .trim()
      .toLowerCase()
      .transform((tag) => tag.replace(/^#/, ''))
      .pipe(z.string().regex(/^[\p{L}\p{N}_]{2,30}$/u, 'Use 2 to 30 letters, numbers or _ for each tag')),
  )
  .transform((list) => [...new Set(list)])
  .pipe(z.array(z.string()).max(5, 'Use at most 5 tags'));

export const createPostSchema = z.object({
  text: text.default(''),
  tags: tags.default([]),
  // null or missing: on the own profile
  communitySlug: z.string().max(30).nullish(),
  media: z
    .array(z.object({ id: objectId, altText, width: size, height: size }))
    .max(4, 'Use at most 4 pictures')
    .refine((files) => new Set(files.map((file) => file.id)).size === files.length, 'The same file is there twice')
    .default([]),
});

// Files can't be exchanged later, only their descriptions
export const updatePostSchema = z
  .object({
    text,
    tags,
    media: z.array(z.object({ id: objectId, altText })).max(4),
  })
  .partial();
