import { isDatabaseConnected } from '../lib/database.js';
import { AppError } from '../lib/errors.js';

export function createDatabaseDownError() {
  return new AppError(503, 'SERVICE_UNAVAILABLE', 'CreatorHub is not available right now. Try again in a moment.');
}

// Answers at once when the database is gone, instead of letting people wait
export function requireDatabase(req, res, next) {
  next(isDatabaseConnected() ? undefined : createDatabaseDownError());
}
