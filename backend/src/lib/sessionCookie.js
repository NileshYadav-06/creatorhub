import { env } from '../config/env.js';

// Also used in frontend/src/lib/session.js
const COOKIE_NAME = 'creatorhub_session';

const cookieOptions = {
  httpOnly: true, // JavaScript can't read it, so injected scripts can't steal it
  sameSite: 'lax', // other websites can't send it along with their forms
  secure: env.isProduction, // only over HTTPS
  path: '/',
};

export function readSessionCookie(req) {
  return req.cookies?.[COOKIE_NAME];
}

export function setSessionCookie(res, token, expiresAt) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, expires: expiresAt });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}
