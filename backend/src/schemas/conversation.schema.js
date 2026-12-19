import { z } from 'zod';
import { longText, objectId } from './common.schema.js';

const limit = z.coerce.number().int().min(1).max(50).default(30);

export const startConversationSchema = z.object({ username: z.string().min(1).max(30) });

export const listConversationsSchema = z.object({ cursor: objectId.optional(), limit });

// before: older messages, after: newer messages
export const listMessagesSchema = z.object({ before: objectId.optional(), after: objectId.optional(), limit });

export const sendMessageSchema = z.object({
  clientMessageId: z.uuid(),
  text: longText(4000).refine((text) => text !== '', 'Write something first'),
});

export const readSchema = z.object({ messageId: objectId });
