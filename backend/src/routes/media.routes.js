import { Router } from 'express';
import { deleteMedia, getMedia, uploadMedia } from '../controllers/media.controller.js';
import { uploadLimiter } from '../middleware/rateLimits.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';
import { uploadFile } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { uploadSchema } from '../schemas/media.schema.js';

const router = Router();

router.post('/', requireAuth, uploadLimiter, uploadFile, validateBody(uploadSchema), uploadMedia);
router.get('/:id', optionalAuth, getMedia);
router.delete('/:id', requireAuth, deleteMedia);

export default router;
