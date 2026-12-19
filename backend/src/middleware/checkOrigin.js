import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

const READING_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Protects against CSRF: another website secretly sending a request that uses
// our user's login cookie. Browsers add an Origin header to every request that
// changes data, and a website can't fake it. So we accept only our frontend.
export function checkOrigin(req, res, next) {
  if (!READING_METHODS.includes(req.method) && req.get('origin') !== env.frontendOrigin) {
    throw new AppError(403, 'FORBIDDEN_ORIGIN', 'This request is not allowed.');
  }
  next();
}
