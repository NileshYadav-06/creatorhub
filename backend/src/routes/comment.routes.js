import { Router } from 'express';
import { editComment, removeComment } from '../controllers/comment.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { updateCommentSchema } from '../schemas/comment.schema.js';

const router = Router();

router.patch('/:id', requireAuth, validateBody(updateCommentSchema), editComment);
router.delete('/:id', requireAuth, removeComment);

export default router;
