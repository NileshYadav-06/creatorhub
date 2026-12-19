import { Router } from 'express';
import { showResults, showSuggestions, showTrending } from '../controllers/search.controller.js';
import { optionalAuth } from '../middleware/requireAuth.js';
import { validateQuery } from '../middleware/validate.js';
import { searchSchema, suggestionsSchema, trendingSchema } from '../schemas/search.schema.js';

const router = Router();

router.get('/search', optionalAuth, validateQuery(searchSchema), showResults);
router.get('/search/suggestions', optionalAuth, validateQuery(suggestionsSchema), showSuggestions);
router.get('/trending', optionalAuth, validateQuery(trendingSchema), showTrending);

export default router;
