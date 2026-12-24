import { env } from '../config/env.js';
import { AppError } from '../utils/helpers.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Endpoint not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({
      success: false,
      code: 'INVALID_CSRF_TOKEN',
      message: 'Security validation token is missing or invalid. Please refresh and try again.',
    });
  }

  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      code: 'UPLOAD_ERROR',
      message:
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file exceeds the maximum allowed size (5 MB).'
          : err.message,
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: details[0] || 'Submitted data failed validation.',
      details,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_ID',
      message: 'The requested identifier is invalid.',
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_KEY',
      message: `A record with this ${field} already exists.`,
    });
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (!env.isProduction && !env.isTest) {
    console.error('[ShopEZ Server Error]', err.message);
  }

  return res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred. Please try again.',
  });
}
