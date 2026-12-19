import { Router } from 'express';
import { addComment, showComments } from '../controllers/comment.controller.js';
import { showFeed } from '../controllers/feed.controller.js';
import { like, unlike } from '../controllers/interaction.controller.js';
import * as post from '../controllers/post.controller.js';
import { commentLimiter, interactionLimiter, postLimiter } from '../middleware/rateLimits.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { createCommentSchema, listCommentsSchema } from '../schemas/comment.schema.js';
import { latestFirstSchema, popularFirstSchema } from '../schemas/feed.schema.js';
import { createPostSchema, updatePostSchema } from '../schemas/post.schema.js';

const router = Router();

router.get('/feed/home', requireAuth, validateQuery(latestFirstSchema), showFeed('home'));
router.get('/feed/following', requireAuth, validateQuery(latestFirstSchema), showFeed('following'));
router.get('/feed/explore', optionalAuth, validateQuery(popularFirstSchema), showFeed('explore'));

router.post('/', requireAuth, postLimiter, validateBody(createPostSchema), post.publish);
router.get('/:id', optionalAuth, post.show);
router.patch('/:id', requireAuth, validateBody(updatePostSchema), post.edit);
router.delete('/:id', requireAuth, post.remove);

router.put('/:id/likes', requireAuth, interactionLimiter, like);
router.delete('/:id/likes', requireAuth, interactionLimiter, unlike);

router.get('/:id/comments', optionalAuth, validateQuery(listCommentsSchema), showComments);
router.post('/:id/comments', requireAuth, commentLimiter, validateBody(createCommentSchema), addComment);

export default router;
