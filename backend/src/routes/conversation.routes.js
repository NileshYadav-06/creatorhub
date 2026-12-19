import { Router } from 'express';
import * as conversation from '../controllers/conversation.controller.js';
import { startConversationLimiter } from '../middleware/rateLimits.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  listConversationsSchema,
  listMessagesSchema,
  readSchema,
  sendMessageSchema,
  startConversationSchema,
} from '../schemas/conversation.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listConversationsSchema), conversation.showConversations);
router.post('/', startConversationLimiter, validateBody(startConversationSchema), conversation.start);
router.get('/unread-count', conversation.showUnreadCount);
router.get('/:id', conversation.showConversation);
router.get('/:id/messages', validateQuery(listMessagesSchema), conversation.showMessages);
router.post('/:id/messages', validateBody(sendMessageSchema), conversation.send);
router.put('/:id/read', validateBody(readSchema), conversation.read);

export default router;
