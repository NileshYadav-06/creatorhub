import { env } from '../config/env.js';

// Cookies on localhost are shared between ports, so a general name like
// "session" could collide with another project. frontend/src/lib/session.js
// uses the same name.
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
