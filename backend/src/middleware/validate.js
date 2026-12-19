import { AppError } from '../lib/errors.js';

// Keeps the first message for each field, e.g. { email: 'Enter your email address' }
function getFieldMessages(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const name = issue.path.join('.');
    if (name && !fields[name]) {
      fields[name] = issue.message;
    }
  }
  return fields;
}

// The same for the part of the address after "?". Express doesn't let us
// replace req.query, so the checked values are in req.filters.
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'This address is not valid.', getFieldMessages(result.error));
    }
    req.filters = result.data;
    next();
  };
}

// Checks the body against a zod schema before the controller runs. Afterwards
// req.body has only known fields with the right type. So { "$ne": null } can
// never reach a database query as a password or email.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', getFieldMessages(result.error));
    }
    req.body = result.data;
    next();
  };
}
