/**
 * @module app
 * Express application factory with security middleware, strict validation, and modular routes.
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as defaultStore from './services/store.js';
import * as defaultAiService from './services/geminiService.js';
import {
  createHelmetMiddleware,
  createCorsMiddleware,
  createApiRateLimiter,
} from './middleware/security.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { createItemsController } from './controllers/itemsController.js';
import { createVerificationController } from './controllers/verificationController.js';
import { createItemsRouter } from './routes/itemsRoutes.js';
import { createVerificationRouter } from './routes/verificationRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({ store = defaultStore, aiService = defaultAiService } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '1mb' }));

  app.use('/demo-images', express.static(path.join(__dirname, 'public', 'demo-images')));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      version: 'Cluon Neural Core v2.6',
      ...store.getDbStatus(),
    });
  });

  app.use('/api', createApiRateLimiter());

  const itemsController = createItemsController({ store, aiService });
  const verificationController = createVerificationController({ store, aiService });

  app.use('/api', createItemsRouter(itemsController));
  app.use('/api', createVerificationRouter(verificationController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
