import { AppError } from '../lib/errors.js';
import { clearSessionCookie, readSessionCookie } from '../lib/sessionCookie.js';
import { findActiveSession } from '../services/auth.service.js';

async function findUser(req, res) {
  const token = readSessionCookie(req);
  const session = token ? await findActiveSession(token) : null;
  if (token && !session) {
    clearSessionCookie(res); // it is expired or invalid, so it is useless
  }
  return session?.user ?? null;
}

// Put this in front of every private route. It finds out who is logged in.
// Controllers use only req.user, never a user id sent by the browser.
export async function requireAuth(req, res, next) {
  req.user = await findUser(req, res);
  if (!req.user) {
    throw new AppError(401, 'NOT_LOGGED_IN', 'Log in to continue.');
  }
  next();
}

// For public routes whose answer depends on who is asking.
// For visitors, req.user is null.
export async function optionalAuth(req, res, next) {
  req.user = await findUser(req, res);
  next();
}
