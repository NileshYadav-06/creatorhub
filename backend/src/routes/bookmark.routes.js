import { Router } from 'express';
import { deleteBookmark, saveBookmark, showBookmarks } from '../controllers/interaction.controller.js';
import { interactionLimiter } from '../middleware/rateLimits.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateQuery } from '../middleware/validate.js';
import { pageSchema } from '../schemas/common.schema.js';

const router = Router();

router.get('/', requireAuth, validateQuery(pageSchema), showBookmarks);
router.put('/:postId', requireAuth, interactionLimiter, saveBookmark);
router.delete('/:postId', requireAuth, interactionLimiter, deleteBookmark);

export default router;
