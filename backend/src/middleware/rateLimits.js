import { rateLimit } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function createLimiter(options) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Wait a few minutes and try again.'));
    },
    ...options,
  });
}

// Login and register together, per IP address. Not too low, because
// a whole school or office can share one address.
export const authLimiter = createLimiter({ limit: 50 });

// Wrong passwords for one account. An attacker can change the IP address, but
// has to send the same email each time. Runs after validateBody, because it
// needs the cleaned email. Successful logins don't count.
export const loginLimiter = createLimiter({
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.body.email,
});

// All limits below count per user, so they run after requireAuth
export const uploadLimiter = createLimiter({ limit: 60, keyGenerator: (req) => req.user.id });

export const postLimiter = createLimiter({ limit: 30, keyGenerator: (req) => req.user.id });

export const commentLimiter = createLimiter({ limit: 60, keyGenerator: (req) => req.user.id });

// Likes and saved posts
export const interactionLimiter = createLimiter({ limit: 300, keyGenerator: (req) => req.user.id });

export const createCommunityLimiter = createLimiter({ limit: 10, keyGenerator: (req) => req.user.id });

// Following, blocking, joining: nobody can annoy thousands of people with a script
export const socialLimiter = createLimiter({ limit: 200, keyGenerator: (req) => req.user.id });
