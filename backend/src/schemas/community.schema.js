import { z } from 'zod';
import { categories, hues, reservedSlugs } from '../lib/communityOptions.js';
import { longText, objectId, pageSchema } from './common.schema.js';

const fields = {
  name: z
    .string('Give your community a name')
    .trim()
    .min(3, 'Use at least 3 characters')
    .max(50, 'Use at most 50 characters')
    .regex(/^\P{Cc}*$/u, 'Use letters, numbers and normal signs'),
  description: longText(500).refine((text) => text.length >= 10, 'Describe it in at least 10 characters'),
  category: z.enum(categories, 'Choose a category'),
  hue: z.enum(hues, 'Choose a color'),
  visibility: z.enum(['public', 'private'], 'Choose who can see the posts'),
  rules: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'A rule is empty')
        .max(200, 'Use at most 200 characters for each rule')
        .regex(/^\P{Cc}*$/u, 'Use letters, numbers and normal signs'),
    )
    .max(15, 'Use at most 15 rules'),
};

export const createCommunitySchema = z.object({
  ...fields,
  rules: fields.rules.default([]),
  slug: z
    .string('Choose an address')
    .trim()
    .toLowerCase()
    .min(3, 'Use at least 3 characters')
    .max(30, 'Use at most 30 characters')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letters (a to z), numbers and single dashes between them')
    .refine((slug) => !reservedSlugs.includes(slug), 'This address is not available'),
});

// The address can't be changed, because links to it would break
export const updateCommunitySchema = z
  .object({ ...fields, avatarId: objectId.nullable(), coverId: objectId.nullable() })
  .partial();

export const deleteCommunitySchema = z.object({ confirmName: z.string('Type the name of the community') });

export const listCommunitiesSchema = pageSchema.extend({
  q: z.string().trim().max(50).default(''),
  category: z.enum(categories).optional(),
  sort: z.enum(['members', 'newest']).default('members'),
});

// "staff" are the owner and the moderators
export const listMembersSchema = pageSchema.extend({ role: z.enum(['staff']).optional() });

export const decideRequestSchema = z.object({ decision: z.enum(['approve', 'reject'], 'Approve or reject?') });

export const changeRoleSchema = z.object({ role: z.enum(['member', 'moderator'], 'Choose member or moderator') });
