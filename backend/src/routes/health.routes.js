import { Router } from 'express';
import { isDatabaseReachable } from '../lib/database.js';

const router = Router();

// Shows whether the API and its database work
router.get('/', async (req, res) => {
  const isReachable = await isDatabaseReachable();

  res.status(isReachable ? 200 : 503).json({
    status: isReachable ? 'ok' : 'error',
    database: isReachable ? 'ok' : 'unavailable',
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export default router;
