import { AppError } from '../lib/errors.js';
import { createDatabaseDownError } from './requireDatabase.js';

// Runs when no route matched the request.
export function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
}

// Names of the errors we get when MongoDB doesn't answer
const DATABASE_DOWN = ['MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoNetworkError', 'MongoNotConnectedError'];

// Turns known errors into our own. A broken request is a mistake of the sender
// and not a bug, so it is not logged.
function toAppError(err) {
  if (err instanceof AppError) {
    return err;
  }
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'REQUEST_TOO_LARGE', 'This request is too large.');
  }
  if (err.status >= 400 && err.status < 500) {
    return new AppError(err.status, 'BAD_REQUEST', 'This request is not valid.');
  }
  // The connection broke during the request
  if (DATABASE_DOWN.includes(err.name)) {
    console.error(`[error] database not reachable: ${err.name}`);
    return createDatabaseDownError();
  }
  return null;
}

// Express knows this is an error handler because it has 4 parameters.
// Every error ends up here and is sent in the same shape:
// { error: { code, message, fields? } }
export function errorHandler(err, req, res, next) {
  // Part of the answer was already sent, so we can't send another one.
  // Express then closes the connection for us.
  if (res.headersSent) {
    return next(err);
  }

  let appError = toAppError(err);
  if (!appError) {
    // A bug. The details stay on the server and never reach the browser.
    console.error(`[error] ${req.method} ${req.path}:`, err);
    appError = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }

  // JSON leaves out "fields" when it is undefined
  const { statusCode, code, message, fields } = appError;
  res.status(statusCode).json({ error: { code, message, fields } });
}
