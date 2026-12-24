import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 100 : 12,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    code: 'TOO_MANY_ATTEMPTS',
    message: 'Too many failed login attempts. Please wait 15 minutes and try again.',
  },
});

export const trackOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many order lookup requests. Please wait a moment and try again.',
  },
});

export const generalApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: env.isTest ? 5000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Request limit reached. Please slow down and try again shortly.',
  },
});
