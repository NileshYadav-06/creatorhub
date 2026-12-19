import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

const READING_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// CSRF protection: only our own frontend may send requests that change data
export function checkOrigin(req, res, next) {
  if (!READING_METHODS.includes(req.method) && req.get('origin') !== env.frontendOrigin) {
    throw new AppError(403, 'FORBIDDEN_ORIGIN', 'This request is not allowed.');
  }
  next();
}
