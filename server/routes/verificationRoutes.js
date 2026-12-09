import { Router } from 'express';
import { validateFoundItemId } from '../middleware/validate.js';

export function createVerificationRouter(controller) {
  const router = Router();
  router.get('/verifications', controller.listVerificationsHandler);
  router.post('/generate-questions', validateFoundItemId, controller.generateQuestionsHandler);
  router.post('/handover-connect', controller.handoverConnectHandler);
  router.post('/verify-with-photo', validateFoundItemId, controller.verifyWithPhotoHandler);
  router.post('/verify-document-proof', validateFoundItemId, controller.verifyDocumentProofHandler);
  router.post('/verify-ownership', validateFoundItemId, controller.verifyOwnershipHandler);
  return router;
}
