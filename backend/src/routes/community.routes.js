import { Router } from 'express';
import * as community from '../controllers/community.controller.js';
import { showCommunityPosts } from '../controllers/post.controller.js';
import { createCommunityLimiter, socialLimiter } from '../middleware/rateLimits.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { pageSchema } from '../schemas/common.schema.js';
import { latestFirstSchema } from '../schemas/feed.schema.js';
import {
  changeRoleSchema,
  createCommunitySchema,
  decideRequestSchema,
  deleteCommunitySchema,
  listCommunitiesSchema,
  listMembersSchema,
  updateCommunitySchema,
} from '../schemas/community.schema.js';

const router = Router();

router.get('/', optionalAuth, validateQuery(listCommunitiesSchema), community.showDirectory);
router.post('/', requireAuth, createCommunityLimiter, validateBody(createCommunitySchema), community.create);

router.get('/:slug', optionalAuth, community.show);
router.patch('/:slug', requireAuth, validateBody(updateCommunitySchema), community.update);
router.delete('/:slug', requireAuth, validateBody(deleteCommunitySchema), community.remove);
router.post('/:slug/archive', requireAuth, community.archive);
router.delete('/:slug/archive', requireAuth, community.reopen);

router.put('/:slug/membership', requireAuth, socialLimiter, community.join);
router.delete('/:slug/membership', requireAuth, socialLimiter, community.leave);

router.get('/:slug/posts', optionalAuth, validateQuery(latestFirstSchema), showCommunityPosts);
router.get('/:slug/members', optionalAuth, validateQuery(listMembersSchema), community.showMembers);
router.patch('/:slug/members/:username', requireAuth, validateBody(changeRoleSchema), community.setRole);
router.get('/:slug/requests', requireAuth, validateQuery(pageSchema), community.showRequests);
router.post('/:slug/requests/:username', requireAuth, validateBody(decideRequestSchema), community.answerRequest);

export default router;
