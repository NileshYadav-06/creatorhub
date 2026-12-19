// An error we create on purpose, with a status code and a short code name the
// frontend can react to (for example "VALIDATION_ERROR").
// Anything that is NOT an AppError is treated as an unexpected bug.
export class AppError extends Error {
  constructor(statusCode, code, message, fields) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    // Optional messages per field, e.g. { username: 'This username is taken' }
    this.fields = fields;
  }
}
