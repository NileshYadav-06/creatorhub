// Errors we throw on purpose. Everything else is handled as a 500.
export class AppError extends Error {
  constructor(statusCode, code, message, fields) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    // Optional messages per field, e.g. { username: 'This username is taken' }
    this.fields = fields;
  }
}
