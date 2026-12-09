/**
 * @module controllers/verificationController
 * Handlers for question generation, tiered ownership verification, photo/document proof, and handover passes.
 */

import {
  isHighValueItem,
  extractPhone,
  sanitizeFoundItem,
  generateRecoveryCode,
  generateReceiptId,
  buildSpotLocation,
  buildSpotInstructions,
} from '../utils/itemHelpers.js';
import { buildRoleAwareGuidance } from '../utils/contextualMatcher.js';

export function createVerificationController({ store, aiService }) {
  async function issueVerifiedPass({
    foundItem,
    lostItemId = null,
    mode = 'standard',
    confidence = 90,
    feedback = 'Ownership verified.',
    questions = [],
    matchScore = 90,
    userEmail = 'demo.judge@bestiu.edu.in',
    claimantName = '',
    claimantPhone = '',
    claimantRole = 'Student',
  }) {
    const highValue = isHighValueItem(foundItem);
    const tier = highValue ? 'high_value' : 'everyday';
    const requiresSpotCheck = highValue || mode === 'spot_verification';
    const passStatus = highValue
      ? 'DIGITAL PROOF VERIFIED — FINAL SPOT CHECK REQUIRED'
      : 'APPROVED — READY FOR PICKUP';

    const recoveryCode = generateRecoveryCode();
    const receiptId = generateReceiptId();
    const pickupLocation = requiresSpotCheck
      ? buildSpotLocation(foundItem)
      : foundItem.location;
    const spotInstructions = buildSpotInstructions(foundItem, mode, highValue);
    const verifiedAt = new Date().toISOString();

    const finderName =
      foundItem.finder_name ||
      (foundItem.finder_contact ? foundItem.finder_contact.split('(')[0].trim() : 'Campus Custodian');
    const finderPhone = foundItem.finder_phone || extractPhone(foundItem.finder_contact);
    const finderRole = foundItem.finder_role || 'Campus Custodian';

    const resolvedClaimantName =
      claimantName || (userEmail ? userEmail.split('@')[0] : 'Verified Claimant');
    const resolvedClaimantPhone = claimantPhone || '+91 9876543210';
    const resolvedClaimantRole = claimantRole || 'Student';
    const guidance = buildRoleAwareGuidance({
      role: resolvedClaimantRole,
      tier,
      location: foundItem.location,
    });

    await store.insertVerification({
      lost_item_id: lostItemId || null,
      found_item_id: foundItem.id,
      match_score: Math.max(matchScore, confidence),
      questions,
      is_verified: true,
      recovery_code: recoveryCode,
      receipt_id: receiptId,
      mode,
      tier,
      requires_spot_check: requiresSpotCheck,
      pass_status: passStatus,
      confidence,
      feedback,
      spot_instructions: spotInstructions,
      finder_name: finderName,
      finder_phone: finderPhone,
      finder_role: finderRole,
      finder_contact: foundItem.finder_contact,
      pickup_location: pickupLocation,
      claimant_name: resolvedClaimantName,
      claimant_phone: resolvedClaimantPhone,
      claimant_email: userEmail,
      claimant_role: resolvedClaimantRole,
      verified_at: verifiedAt,
      claimer_email: userEmail,
    });

    await store.updateItemStatus(foundItem.id, 'recovered', {
      claimant_name: resolvedClaimantName,
      claimant_phone: resolvedClaimantPhone,
      claimant_email: userEmail,
      claimant_role: resolvedClaimantRole,
      verified_at: verifiedAt,
      recovery_code: recoveryCode,
    });

    if (lostItemId) {
      await store.updateItemStatus(lostItemId, 'recovered');
    }

    return {
      verified: true,
      mode,
      tier,
      requires_spot_check: requiresSpotCheck,
      pass_status: passStatus,
      confidence,
      feedback,
      receipt_id: receiptId,
      recovery_code: recoveryCode,
      finder_name: finderName,
      finder_phone: finderPhone,
      finder_role: finderRole,
      finder_contact: foundItem.finder_contact,
      pickup_location: pickupLocation,
      spot_instructions: spotInstructions,
      guidance,
      claimant_name: resolvedClaimantName,
      claimant_phone: resolvedClaimantPhone,
      claimant_email: userEmail,
      claimant_role: resolvedClaimantRole,
      verified_at: verifiedAt,
      found_item: foundItem,
    };
  }

  return {
    async listVerificationsHandler(_req, res, next) {
      try {
        const verifications = await store.listVerificationsWithItems();
        return res.json({ verifications, ...store.getDbStatus() });
      } catch (err) {
        return next(err);
      }
    },

    async generateQuestionsHandler(req, res, next) {
      try {
        const { foundItemId } = req.body;
        const foundItem = await store.getItemById(foundItemId);
        if (!foundItem) {
          return res.status(404).json({ error: 'Found item not found' });
        }

        const questions = await aiService.generateQuestionsWithAi(foundItem);
        return res.json({
          questions,
          found_item: sanitizeFoundItem(foundItem),
        });
      } catch (err) {
        return next(err);
      }
    },

    async handoverConnectHandler(req, res, next) {
      try {
        const {
          foundItemId,
          lostItemId,
          matchScore = 92,
          userEmail = 'demo.judge@bestiu.edu.in',
        } = req.body || {};
        if (!foundItemId || !lostItemId) {
          return res.status(400).json({ error: 'foundItemId and lostItemId are required' });
        }

        const foundItem = await store.getItemById(foundItemId);
        const lostItem = await store.getItemById(lostItemId);
        if (!foundItem || !lostItem) {
          return res.status(404).json({ error: 'Found or lost item not found' });
        }

        const pass = await issueVerifiedPass({
          foundItem,
          lostItemId,
          mode: 'spot_verification',
          confidence: Math.max(85, Math.round(Number(matchScore) || 90)),
          feedback: `Finder proactively connected with lost owner (${
            lostItem.user_email || 'campus reporter'
          }) for on-spot handover verification.`,
          questions: ['On-spot device/item unlock verification in front of Identifier'],
          matchScore,
          userEmail: lostItem.user_email || userEmail,
          claimantName: lostItem.reporter_name || (lostItem.user_email || '').split('@')[0],
          claimantPhone: lostItem.reporter_phone || extractPhone(lostItem.finder_contact),
          claimantRole: lostItem.reporter_role || 'Student',
        });

        return res.json({
          ...pass,
          owner_email: lostItem.user_email || 'student@bestiu.edu.in',
          lost_item: lostItem,
        });
      } catch (err) {
        return next(err);
      }
    },

    async verifyWithPhotoHandler(req, res, next) {
      try {
        const {
          foundItemId,
          lostItemId = null,
          verificationPhotoUrl,
          userNote = '',
          matchScore = 88,
          userEmail = 'demo.judge@bestiu.edu.in',
          claimantName = '',
          claimantPhone = '',
          claimantRole = 'Student',
        } = req.body || {};

        if (!verificationPhotoUrl) {
          return res.status(400).json({ error: 'verificationPhotoUrl is required' });
        }

        const foundItem = await store.getItemById(foundItemId);
        if (!foundItem) {
          return res.status(404).json({ error: 'Found item not found' });
        }

        const { score, feedback } = await aiService.compareImagesWithAi(
          foundItem,
          verificationPhotoUrl,
          userNote
        );

        if (score >= 80) {
          const pass = await issueVerifiedPass({
            foundItem,
            lostItemId,
            mode: 'photo_match',
            confidence: score,
            feedback,
            questions: ['Visual Photo / Selfie Proof Submission'],
            matchScore,
            userEmail,
            claimantName,
            claimantPhone,
            claimantRole,
          });
          return res.json(pass);
        }

        await store.insertVerification({
          lost_item_id: lostItemId || null,
          found_item_id: foundItemId,
          match_score: score,
          questions: ['Visual Photo / Selfie Proof Submission'],
          is_verified: false,
          mode: 'photo_match',
          confidence: score,
          feedback,
          claimer_email: userEmail,
        });

        return res.json({
          verified: false,
          mode: 'photo_match',
          confidence: score,
          feedback,
        });
      } catch (err) {
        return next(err);
      }
    },

    async verifyDocumentProofHandler(req, res, next) {
      try {
        const {
          foundItemId,
          lostItemId = null,
          documentPhotoUrl = null,
          deviceDetails = '',
          matchScore = 90,
          userEmail = 'demo.judge@bestiu.edu.in',
          claimantName = '',
          claimantPhone = '',
          claimantRole = 'Student',
        } = req.body || {};

        if (!documentPhotoUrl && !String(deviceDetails).trim()) {
          return res.status(400).json({
            error: 'Upload a bill/warranty/box photo or enter device serial/model details.',
          });
        }

        const foundItem = await store.getItemById(foundItemId);
        if (!foundItem) {
          return res.status(404).json({ error: 'Found item not found' });
        }

        const { verified, confidence, feedback } =
          await aiService.evaluateDocumentProofWithAi(
            foundItem,
            documentPhotoUrl,
            deviceDetails
          );

        if (verified) {
          const pass = await issueVerifiedPass({
            foundItem,
            lostItemId,
            mode: 'document_proof',
            confidence: Math.max(82, confidence),
            feedback,
            questions: ['Document / Bill / Warranty / Serial Proof'],
            matchScore,
            userEmail,
            claimantName,
            claimantPhone,
            claimantRole,
          });
          return res.json(pass);
        }

        await store.insertVerification({
          lost_item_id: lostItemId || null,
          found_item_id: foundItemId,
          match_score: confidence,
          questions: ['Document / Bill / Warranty / Serial Proof'],
          is_verified: false,
          mode: 'document_proof',
          confidence,
          feedback,
          claimer_email: userEmail,
        });

        return res.json({
          verified: false,
          mode: 'document_proof',
          confidence,
          feedback,
        });
      } catch (err) {
        return next(err);
      }
    },

    async verifyOwnershipHandler(req, res, next) {
      try {
        const {
          foundItemId,
          lostItemId = null,
          questions = [],
          answers = [],
          mode = 'standard',
          verificationPhotoUrl = null,
          userNote = '',
          matchScore = 85,
          userEmail = 'demo.judge@bestiu.edu.in',
          claimantName = '',
          claimantPhone = '',
          claimantRole = 'Student',
          strictMode = false,
        } = req.body || {};

        const foundItem = await store.getItemById(foundItemId);
        if (!foundItem) {
          return res.status(404).json({ error: 'Found item not found' });
        }

        if (mode === 'spot_verification') {
          const pass = await issueVerifiedPass({
            foundItem,
            lostItemId,
            mode: 'spot_verification',
            confidence: 90,
            feedback:
              'Spot Verification Pass issued. Unlock your device or present live proof in front of the Custodian/Identifier at the Spot Location.',
            questions: ['Spot Verification — Live On-Campus Unlock'],
            matchScore,
            userEmail,
            claimantName,
            claimantPhone,
            claimantRole,
          });
          return res.json(pass);
        }

        if (verificationPhotoUrl) {
          const { score, feedback } = await aiService.compareImagesWithAi(
            foundItem,
            verificationPhotoUrl,
            userNote || answers.join(' ')
          );
          if (score >= 80) {
            const pass = await issueVerifiedPass({
              foundItem,
              lostItemId,
              mode: 'photo_match',
              confidence: score,
              feedback,
              questions,
              matchScore,
              userEmail,
              claimantName,
              claimantPhone,
              claimantRole,
            });
            return res.json(pass);
          }
          return res.json({
            verified: false,
            mode: 'photo_match',
            confidence: score,
            feedback,
          });
        }

        const qaPairs = questions.map((q, idx) => ({
          question: q,
          claimant_answer: answers[idx] || '',
        }));

        const { verified, confidence, feedback } = await aiService.evaluateAnswersWithAi(
          foundItem,
          qaPairs,
          strictMode
        );

        if (verified) {
          const pass = await issueVerifiedPass({
            foundItem,
            lostItemId,
            mode: 'standard',
            confidence: Math.max(80, confidence),
            feedback,
            questions,
            matchScore,
            userEmail,
            claimantName,
            claimantPhone,
            claimantRole,
          });
          return res.json(pass);
        }

        await store.insertVerification({
          lost_item_id: lostItemId || null,
          found_item_id: foundItemId,
          match_score: Math.max(matchScore, confidence),
          questions,
          is_verified: false,
          mode: 'standard',
          confidence,
          feedback,
          claimer_email: userEmail,
        });

        return res.json({
          verified: false,
          mode: 'standard',
          confidence,
          feedback,
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}
