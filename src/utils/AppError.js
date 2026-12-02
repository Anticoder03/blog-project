export class AppError extends Error {
  constructor(message, statusCode = 400, details) {
    super(message);
    this.statusCode = statusCode;
    this.status = String(statusCode).startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }
}

export const badRequest = (message, details) => new AppError(message, 400, details);
export const unauthorized = (message = 'You must be logged in to do that') =>
  new AppError(message, 401);
export const forbidden = (message = 'You do not have permission to do that') =>
  new AppError(message, 403);
export const notFound = (message = 'Resource not found') => new AppError(message, 404);
export const conflict = (message) => new AppError(message, 409);
