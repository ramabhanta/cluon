import { Router } from 'express';
import {
  validateCreateItem,
  validateImageUrlBody,
} from '../middleware/validate.js';

export function createItemsRouter(controller) {
  const router = Router();
  router.get('/items', controller.listItemsHandler);
  router.post('/items', validateCreateItem, controller.createItemHandler);
  router.post('/seed-demo', controller.seedDemoHandler);
  router.post('/analyze-item', validateImageUrlBody, controller.analyzeItemHandler);
  router.post('/match-items', controller.matchItemsHandler);
  router.post('/match-lost-for-found', controller.matchLostForFoundHandler);
  router.post('/visual-search', validateImageUrlBody, controller.visualSearchHandler);
  return router;
}
