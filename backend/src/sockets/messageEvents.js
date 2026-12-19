import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { objectId } from '../schemas/common.schema.js';
import { sendMessageSchema } from '../schemas/conversation.schema.js';
import { findActiveSession } from '../services/auth.service.js';
import { findConversation } from '../services/conversation.service.js';
import { findConversationToWrite, markAsRead, sendMessage } from '../services/message.service.js';
import { conversationRoom } from './emitter.js';

const conversationSchema = z.object({ conversationId: objectId });
const sendSchema = sendMessageSchema.extend({ conversationId: objectId });
const seenSchema = conversationSchema.extend({ messageId: objectId });

function toErrorAnswer(err) {
  if (err instanceof AppError) {
    return { ok: false, error: { code: err.code, message: err.message } };
  }
  console.error('[error] socket event:', err);
  return { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } };
}

export function registerMessageEvents(socket) {
  // Checks the login and the data before every event, and sends the answer
  function on(event, schema, handler) {
    socket.on(event, async (data, callback) => {
      const answer = typeof callback === 'function' ? callback : () => {};
      try {
        const session = await findActiveSession(socket.data.token);
        if (!session) {
          answer({ ok: false, error: { code: 'NOT_LOGGED_IN', message: 'Log in to continue.' } });
          socket.disconnect(true);
          return;
        }
        const result = schema.safeParse(data);
        if (!result.success) {
          throw new AppError(400, 'VALIDATION_ERROR', result.error.issues[0].message);
        }
        answer({ ok: true, data: await handler(session.user, result.data) });
      } catch (err) {
        answer(toErrorAnswer(err));
      }
    });
  }

  on('join_conversation', conversationSchema, async (user, { conversationId }) => {
    await findConversation(conversationId, user);
    await socket.join(conversationRoom(conversationId));
  });

  on('leave_conversation', conversationSchema, async (user, { conversationId }) => {
    await socket.leave(conversationRoom(conversationId));
  });

  on('send_message', sendSchema, (user, { conversationId, ...message }) => sendMessage(conversationId, user, message));

  on('message_seen', seenSchema, (user, { conversationId, messageId }) => markAsRead(conversationId, user, messageId));

  for (const event of ['typing_start', 'typing_stop']) {
    on(event, conversationSchema, async (user, { conversationId }) => {
      await findConversationToWrite(conversationId, user);
      socket.to(conversationRoom(conversationId)).emit(event, { conversationId, userId: user.id });
    });
  }
}
