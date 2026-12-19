import { Router } from 'express';
import * as post from '../controllers/post.controller.js';
import { postLimiter } from '../middleware/rateLimits.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { createPostSchema, updatePostSchema } from '../schemas/post.schema.js';

const router = Router();

router.post('/', requireAuth, postLimiter, validateBody(createPostSchema), post.publish);
router.get('/:id', optionalAuth, post.show);
router.patch('/:id', requireAuth, validateBody(updatePostSchema), post.edit);
router.delete('/:id', requireAuth, post.remove);

export default router;
