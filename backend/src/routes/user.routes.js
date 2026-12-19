import { Router } from 'express';
import { showUserCommunities } from '../controllers/community.controller.js';
import { showUserPosts } from '../controllers/post.controller.js';
import {
  block,
  changeProfile,
  showBlockedUsers,
  showFollowers,
  showFollowing,
  showProfile,
  startFollowing,
  stopFollowing,
  unblock,
} from '../controllers/user.controller.js';
import { socialLimiter } from '../middleware/rateLimits.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { pageSchema } from '../schemas/common.schema.js';
import { updateProfileSchema } from '../schemas/user.schema.js';

const router = Router();

// "me" can't be a username, because usernames have at least 3 characters
router.patch('/me', requireAuth, validateBody(updateProfileSchema), changeProfile);
router.get('/me/blocks', requireAuth, validateQuery(pageSchema), showBlockedUsers);

router.get('/:username', optionalAuth, showProfile);
router.get('/:username/followers', optionalAuth, validateQuery(pageSchema), showFollowers);
router.get('/:username/following', optionalAuth, validateQuery(pageSchema), showFollowing);
router.get('/:username/posts', optionalAuth, validateQuery(pageSchema), showUserPosts);
router.get('/:username/communities', optionalAuth, validateQuery(pageSchema), showUserCommunities);

router.put('/:username/follow', requireAuth, socialLimiter, startFollowing);
router.delete('/:username/follow', requireAuth, socialLimiter, stopFollowing);
router.put('/:username/block', requireAuth, socialLimiter, block);
router.delete('/:username/block', requireAuth, socialLimiter, unblock);

export default router;
