import { z } from 'zod';
import { displayName } from './auth.schema.js';
import { longText, objectId } from './common.schema.js';

// Only real web addresses. A link like "javascript:..." would run code
// in the browser of everyone who clicks on it.
function isWebAddress(text) {
  if (!URL.canParse(text)) {
    return false;
  }
  const url = new URL(text);
  return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password;
}

const website = z
  .string()
  .trim()
  .max(200, 'This address is too long')
  // People type "maya.example". Without https:// it would be a link inside our app.
  .transform((text) => (text === '' || /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`))
  .refine((text) => text === '' || isWebAddress(text), 'Enter a web address, like https://example.com');

// Fields that are missing stay as they are. null removes a picture.
export const updateProfileSchema = z
  .object({
    displayName,
    bio: longText(300),
    website,
    avatarId: objectId.nullable(),
    coverId: objectId.nullable(),
  })
  .partial();
