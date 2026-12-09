import { describe, it, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';

const tempStoreFile = path.join(os.tmpdir(), `cluon-test-store-${process.pid}.json`);
process.env.NODE_ENV = 'test';
process.env.CLUON_STORE_FILE = tempStoreFile;

const { createApp } = await import('../app.js');
const store = await import('../services/store.js');

const mockAiService = {
  async analyzeItemImageWithAi(_imageUrl, type) {
    return {
      title: `Scanned ${type} Laptop`,
      category: 'Electronics',
      description: 'Space gray laptop with a holographic rocket sticker.',
      ai_tags: ['laptop', 'space-gray', 'electronics'],
      secret_clues: ['NASA sticker on lid', 'Neon green keyboard cover'],
      model: 'mock-ai',
    };
  },
  async matchItemsWithAi(_lostItem, foundItems) {
    return foundItems.slice(0, 1).map((f) => ({
      found_item_id: f.id,
      match_score: 93,
      reason: 'Strong category and location match.',
      matched_tags: ['electronics'],
      questions: ['What sticker is on the lid?', 'What color is the keyboard cover?'],
    }));
  },
  async matchLostForFoundWithAi(_foundItem, lostItems) {
    return lostItems.slice(0, 1).map((l) => ({
      lost_item_id: l.id,
      match_score: 91,
      reason: 'Matching lost report in same campus zone.',
      matched_tags: ['electronics'],
    }));
  },
  async visualSearchWithAi(_imageUrl, activeItems) {
    return {
      detected_query: 'MacBook Pro',
      matches: activeItems.slice(0, 2).map((item, idx) => ({
        item_id: item.id,
        match_score: 95 - idx * 5,
        reason: 'Visual match on silhouette and color.',
        matched_tags: ['laptop'],
      })),
    };
  },
  async generateQuestionsWithAi() {
    return [
      'Describe any exterior stickers or decals.',
      'Describe any interior keyboard accessory.',
    ];
  },
  async evaluateAnswersWithAi(_foundItem, qaPairs) {
    const joined = qaPairs.map((q) => q.claimant_answer).join(' ').toLowerCase();
    const pass = joined.includes('nasa') || joined.includes('hackathon');
    return {
      verified: pass,
      confidence: pass ? 92 : 25,
      feedback: pass
        ? 'Ownership signatures confirmed (>=80% semantic threshold).'
        : 'Answers did not reach the 80% threshold.',
    };
  },
  async compareImagesWithAi() {
    return { score: 91, feedback: 'Visual proof matches the vault item.' };
  },
  async evaluateDocumentProofWithAi() {
    return { verified: true, confidence: 90, feedback: 'Invoice brand & model match.' };
  },
};

const app = createApp({ store, aiService: mockAiService });

describe('Cluon API integration & security tests', () => {
  beforeEach(async () => {
    await store.resetAndSeedDemo('demo.judge@bestiu.edu.in');
  });

  after(() => {
    if (fs.existsSync(tempStoreFile)) {
      fs.unlinkSync(tempStoreFile);
    }
  });

  it('GET /health returns ok with Helmet headers and no x-powered-by', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('rejects disallowed CORS origins without leaking stack traces', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://evil-untrusted-origin.example');
    assert.equal(res.status, 403);
    assert.equal(typeof res.body.error, 'string');
    assert.equal(res.body.stack, undefined);
  });

  it('GET /api/items strips secret_clues and finder contact from active found items', async () => {
    const res = await request(app).get('/api/items');
    assert.equal(res.status, 200);
    const activeFound = res.body.items.find((i) => i.type === 'found' && i.status === 'active');
    assert.ok(activeFound);
    assert.equal('finder_contact' in activeFound, false);
    assert.equal('finder_phone' in activeFound, false);
    assert.equal('secret_clues' in activeFound, false);
  });

  it('POST /api/items validates input and creates new items cleanly', async () => {
    const bad = await request(app).post('/api/items').send({ title: '' });
    assert.equal(bad.status, 400);

    const badImg = await request(app)
      .post('/api/items')
      .send({ title: 'Bottle', image_url: 'javascript:alert(1)' });
    assert.equal(badImg.status, 400);

    const ok = await request(app).post('/api/items').send({
      type: 'lost',
      title: 'Silver Keychain',
      category: 'Keys/Bottle',
      location: 'Main Gate',
      user_email: 'student@bestiu.edu.in',
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.item.title, 'Silver Keychain');
  });

  it('supports /api/analyze-item, /api/match-items, /api/match-lost-for-found, and /api/visual-search', async () => {
    const badAnalyze = await request(app)
      .post('/api/analyze-item')
      .send({ imageUrl: 'not-a-url' });
    assert.equal(badAnalyze.status, 400);

    const analyze = await request(app)
      .post('/api/analyze-item')
      .send({ imageUrl: 'https://example.com/laptop.png', type: 'found' });
    assert.equal(analyze.status, 200);
    assert.equal(analyze.body.category, 'Electronics');

    const matchLost = await request(app)
      .post('/api/match-items')
      .send({ lostItem: { title: 'MacBook Pro', category: 'Electronics', location: 'Central Library' } });
    assert.equal(matchLost.status, 200);
    assert.ok(matchLost.body.matches.length >= 1);
    assert.equal('finder_contact' in matchLost.body.matches[0].found_item, false);
    assert.ok(matchLost.body.matches[0].context_signals);
    assert.equal(typeof matchLost.body.matches[0].context_signals.contextual_score, 'number');

    const matchFound = await request(app)
      .post('/api/match-lost-for-found')
      .send({ foundItem: { title: 'MacBook Pro', category: 'Electronics', location: 'Central Library' } });
    assert.equal(matchFound.status, 200);
    assert.ok(matchFound.body.matches.length >= 1);
    assert.ok(matchFound.body.matches[0].context_signals);

    const vs = await request(app)
      .post('/api/visual-search')
      .send({ imageUrl: 'https://example.com/laptop.png' });
    assert.equal(vs.status, 200);
    assert.ok(vs.body.matches.length >= 1);
  });

  it('enforces Tier A vs Tier B verification and Spot Verification rules', async () => {
    // Tier A pass
    const tierAPass = await request(app).post('/api/verify-ownership').send({
      foundItemId: '11111111-1111-4111-8111-111111111104',
      questions: ['Sticker?', 'Strap?'],
      answers: ['white hackathon sticker', 'black strap'],
      claimantName: 'Vinay Kumar',
      claimantPhone: '+91 9876543210',
      claimantRole: 'Student',
    });
    assert.equal(tierAPass.status, 200);
    assert.equal(tierAPass.body.verified, true);
    assert.equal(tierAPass.body.tier, 'everyday');
    assert.equal(tierAPass.body.requires_spot_check, false);
    assert.match(tierAPass.body.receipt_id, /^RCP-\d{6}$/);
    assert.match(tierAPass.body.guidance, /Student Guidance/i);

    // Tier B denial
    const tierBFail = await request(app).post('/api/verify-ownership').send({
      foundItemId: '11111111-1111-4111-8111-111111111101',
      questions: ['Sticker?', 'Keyboard?'],
      answers: ['wrong guess', 'none'],
    });
    assert.equal(tierBFail.status, 200);
    assert.equal(tierBFail.body.verified, false);

    // Tier B document proof -> mandatory spot check required
    const docPass = await request(app).post('/api/verify-document-proof').send({
      foundItemId: '11111111-1111-4111-8111-111111111101',
      deviceDetails: 'Apple MacBook Pro 14 invoice INV-123',
      claimantName: 'Ananya Reddy',
      claimantPhone: '+91 98490 88112',
      claimantRole: 'Student',
    });
    assert.equal(docPass.status, 200);
    assert.equal(docPass.body.verified, true);
    assert.equal(docPass.body.tier, 'high_value');
    assert.equal(docPass.body.requires_spot_check, true);
    assert.equal(docPass.body.pass_status, 'DIGITAL PROOF VERIFIED — FINAL SPOT CHECK REQUIRED');
    assert.equal(docPass.body.finder_phone, '+91 98490 11223');
    assert.equal(docPass.body.claimant_phone, '+91 98490 88112');
    assert.match(docPass.body.guidance, /High-value asset protocol/i);

    // Photo proof & Spot Verification
    const spotPass = await request(app).post('/api/verify-ownership').send({
      foundItemId: '11111111-1111-4111-8111-111111111102',
      mode: 'spot_verification',
    });
    assert.equal(spotPass.status, 200);
    assert.equal(spotPass.body.verified, true);
    assert.equal(spotPass.body.mode, 'spot_verification');
  });

  it('falls back to deterministic contextual matching when AI matching throws', async () => {
    const fallbackApp = createApp({
      store,
      aiService: {
        ...mockAiService,
        async matchItemsWithAi() {
          throw new Error('AI quota unavailable');
        },
      },
    });

    const res = await request(fallbackApp).post('/api/match-items').send({
      lostItem: {
        title: 'MacBook Pro 14',
        category: 'Electronics',
        location: 'Central Library',
        description: 'Space Gray laptop with holographic sticker',
        ai_tags: ['macbook', 'laptop'],
      },
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.matches.length >= 1);
    assert.ok(res.body.matches[0].match_score >= 45);
    assert.equal(res.body.matches[0].context_signals.zone_match, 'exact-zone');
  });

  it('returns clean 404 JSON on unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.match(res.body.error, /not found/i);
  });
});
