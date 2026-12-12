export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message, code = 'VALIDATION_ERROR') => new AppError(400, code, message);
export const unauthorized = (message = 'Owner token required.') => new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'Invalid owner token.') => new AppError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Not found.', code = 'NOT_FOUND') => new AppError(404, code, message);
export const conflict = (message, code = 'CONFLICT') => new AppError(409, code, message);
