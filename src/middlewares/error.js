import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

export const routeNotFound = (req, _res, next) => {
  next(new AppError(`Cannot ${req.method} ${req.originalUrl}`, 404));
};

function normalizeError(error) {
  if (error instanceof AppError) return error;
  if (error instanceof multer.MulterError) {
    return new AppError(`Upload failed: ${error.message}`, 400);
  }
  if (error.type === 'entity.parse.failed') {
    return new AppError('Malformed JSON in request body', 400);
  }
  if (error.name === 'ValidationError') {
    const details = Object.fromEntries(
      Object.entries(error.errors).map(([field, issue]) => [field, issue.message]),
    );
    return new AppError('Validation failed', 400, details);
  }
  if (error.name === 'CastError') {
    return new AppError(`Invalid value for ${error.path}`, 400);
  }
  if (error.code === 11000) {
    const fields = Object.keys(error.keyValue || {}).join(', ') || 'field';
    return new AppError(`Duplicate value for ${fields}`, 409);
  }
  if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    return new AppError('Invalid or expired token', 401);
  }
  return error;
}

// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, _req, res, _next) => {
  const normalized = normalizeError(error);
  const statusCode = normalized.statusCode || 500;

  if (statusCode >= 500) console.error(error);

  const body = {
    success: false,
    message:
      statusCode >= 500 && config.env === 'production'
        ? 'Something went wrong'
        : normalized.message || 'Something went wrong',
  };
  if (normalized.details) body.details = normalized.details;

  res.status(statusCode).json(body);
};
