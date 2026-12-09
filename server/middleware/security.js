/**
 * @module middleware/security
 * Security headers (Helmet), strict CORS allowlist, and API rate limiting.
 */

import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const DEFAULT_ORIGINS = [
  'http://localhost:5174',
  'http://localhost:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5173',
];

export function getAllowedOrigins() {
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ORIGINS, ...configured]));
}

export function createCorsMiddleware() {
  const allowedOrigins = getAllowedOrigins();
  return cors({
    origin(origin, callback) {
      // Allow same-origin / curl / server-to-server / supertest requests with no Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not permitted by CORS policy');
      err.status = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  });
}

export function createHelmetMiddleware() {
  return helmet({
    // Permit frontend on localhost:5174 to load /demo-images/*.svg from localhost:5000
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  });
}

export function createApiRateLimiter() {
  const isTest = process.env.NODE_ENV === 'test';
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 1000 : 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again shortly.' },
  });
}
