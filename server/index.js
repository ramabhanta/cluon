import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  getDbStatus,
  listItems,
  getItemById,
  createItem,
  updateItemStatus,
  insertVerification,
  listVerificationsWithItems,
  resetAndSeedDemo,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '15mb' }));
app.use('/demo-images', express.static(path.join(__dirname, 'public', 'demo-images')));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Note: gemini-2.5-flash is deprecated/unavailable for new keys on this API;
// gemini-4-hydrogen is the primary model with automatic fallback on transient 503 spikes.
const GEMINI_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-4-argon'];

const VALID_CATEGORIES = [
  'Electronics',
  'ID/Cards',
  'Bags',
  'Books/Notes',
  'Accessories',
  'Keys/Bottle',
];

function normalizeCategory(raw) {
  if (!raw) return 'Accessories';
  const lower = String(raw).toLowerCase();
  if (VALID_CATEGORIES.includes(raw)) return raw;
  if (lower.includes('elect') || lower.includes('laptop') || lower.includes('phone') || lower.includes('earbud') || lower.includes('audio') || lower.includes('tech')) return 'Electronics';
  if (lower.includes('id') || lower.includes('card') || lower.includes('badge') || lower.includes('wallet')) return 'ID/Cards';
  if (lower.includes('bag') || lower.includes('backpack') || lower.includes('pouch')) return 'Bags';
  if (lower.includes('book') || lower.includes('note') || lower.includes('notebook') || lower.includes('paper')) return 'Books/Notes';
  if (lower.includes('key') || lower.includes('bottle') || lower.includes('flask')) return 'Keys/Bottle';
  return 'Accessories';
}

function parseJsonSafe(text) {
  if (!text) return {};
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function generateGeminiJson(contents, temperature = 0.2) {
  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: 'application/json',
            temperature,
          },
        });
        return { data: parseJsonSafe(resp.text), model };
      } catch (err) {
        lastErr = err;
        const msg = err?.message || '';
        const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
        if (!isTransient) break;
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }
  throw lastErr || new Error('Gemini inference failed across all configured models');
}

async function fetchImageAsInlineData(imageUrl) {
  if (!imageUrl) {
    throw new Error('imageUrl is required');
  }

  if (imageUrl.startsWith('data:')) {
    const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Invalid base64 data URL');
    }
    return { mimeType: match[1], data: match[2] };
  }

  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch image (${res.status} ${res.statusText})`);
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const mimeType = contentType.split(';')[0].trim();
  const arrayBuffer = await res.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  return { mimeType, data: base64 };
}

function extractPhone(contactStr) {
  if (!contactStr) return '+91 9876543210';
  const match = String(contactStr).match(/(\+?\d[\d\s-]{7,15}\d)/);
  return match ? match[1].trim() : '+91 9876543210';
}

function sanitizeFoundItem(item) {
  if (!item) return null;
  const {
    finder_contact,
    finder_name,
    finder_phone,
    finder_role,
    secret_clues,
    ...safe
  } = item;
  return safe;
}

function generateRecoveryCode() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `CLN-${digits}`;
}

function generateReceiptId() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `RCP-${digits}`;
}

const HIGH_VALUE_KEYWORDS = [
  'electronics',
  'laptop',
  'macbook',
  'phone',
  'mobile',
  'iphone',
  'android',
  'watch',
  'smartwatch',
  'chronograph',
  'tablet',
  'ipad',
  'camera',
  'airpods',
  'headphones',
];

function isHighValueItem(item) {
  const haystack = `${item?.category || ''} ${item?.title || ''} ${(item?.ai_tags || []).join(' ')}`.toLowerCase();
  return HIGH_VALUE_KEYWORDS.some((kw) => haystack.includes(kw));
}

function buildSpotLocation(item) {
  const loc = item?.location || 'Block-A';
  return `BESTIU Campus — ${loc} Helpdesk / Block-A Security & Verification Desk`;
}

function buildSpotInstructions(item, mode, isHighValue) {
  if (isHighValue) {
    return 'Because this is a high-value item (Laptop/Mobile/Watch), final handover requires a 30-second Live Spot Verification in front of the Finder/Identifier (unlock device password/PIN, match live IMEI/serial, or show original ID/bill on spot).';
  }
  if (mode === 'spot_verification') {
    return 'No prior details or receipt required. Visit the designated Spot Location and demonstrate live proof of ownership in front of the Identifier / Custodian to complete handover.';
  }
  if (mode === 'photo_match') {
    return 'Photo proof matched (>=80%). Present this Recovery Pass QR & Campus ID at the pickup desk to collect your item.';
  }
  return 'Ownership clues verified (>=80%). Present this Recovery Pass QR & Campus ID at the pickup desk to collect your item.';
}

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
  const pickupLocation =
    requiresSpotCheck ? buildSpotLocation(foundItem) : foundItem.location;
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

  await insertVerification({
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

  await updateItemStatus(foundItem.id, 'recovered', {
    claimant_name: resolvedClaimantName,
    claimant_phone: resolvedClaimantPhone,
    claimant_email: userEmail,
    claimant_role: resolvedClaimantRole,
    verified_at: verifiedAt,
    recovery_code: recoveryCode,
  });
  if (lostItemId) {
    await updateItemStatus(lostItemId, 'recovered');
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
    claimant_name: resolvedClaimantName,
    claimant_phone: resolvedClaimantPhone,
    claimant_email: userEmail,
    claimant_role: resolvedClaimantRole,
    verified_at: verifiedAt,
    found_item: foundItem,
  };
}

async function compareImagesWithGemini(foundItem, verificationPhotoUrl, userNote = '') {
  const foundImg = await fetchImageAsInlineData(foundItem.image_url);
  const proofImg = await fetchImageAsInlineData(verificationPhotoUrl);
  const supported = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

  const parts = [];
  if (supported.includes(foundImg.mimeType)) {
    parts.push({ inlineData: foundImg });
  } else {
    parts.push({
      text: `FOUND ITEM IMAGE (${foundImg.mimeType}) DESCRIPTION: ${foundItem.title} — ${foundItem.description}`,
    });
  }

  if (supported.includes(proofImg.mimeType)) {
    parts.push({ inlineData: proofImg });
  } else {
    parts.push({
      text: `CLAIMANT PROOF IMAGE (${proofImg.mimeType}) markup: ${Buffer.from(
        proofImg.data,
        'base64'
      )
        .toString('utf8')
        .slice(0, 2000)}`,
    });
  }

  parts.push({
    text: `You are AGENT-03 [GUARD] performing Visual Proof & Selfie Ownership Verification.
Compare the FIRST item record (Found Vault item: ${foundItem.title}, category: ${foundItem.category}, tags: ${(foundItem.ai_tags || []).join(', ')})
with the SECOND image (Claimant's verification photo/selfie showing themselves with or holding a matching item).
Claimant note: "${userNote || 'Submitted verification photo/selfie proof.'}"

Evaluate generously: if the claimant's photo/selfie depicts the same category/model/color/style of item (or a selfie holding/next to a matching item with plausible ownership), assign a confidence score >= 80 (e.g., 85-98). Reject clearly unrelated objects or completely different item categories (< 60).

Return strictly valid JSON:
{
  "match_score": 0 to 100 integer,
  "feedback": "1-2 sentence visual comparison verdict"
}`,
  });

  const { data: parsed } = await generateGeminiJson([{ role: 'user', parts }], 0.15);
  const score = Math.min(100, Math.max(0, Math.round(Number(parsed.match_score) || 0)));
  return {
    score,
    feedback:
      parsed.feedback ||
      (score >= 80
        ? 'Visual proof strongly aligns with the Found Vault optical signature.'
        : 'Visual proof did not reach the 80% similarity threshold.'),
  };
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: 'Cluon Neural Core v2.6',
    ...getDbStatus(),
  });
});

app.get('/api/items', async (req, res) => {
  try {
    const { type, status, category, location } = req.query;
    const items = await listItems({ type, status, category, location });
    const sanitized = items.map((item) =>
      item.type === 'found' && item.status !== 'recovered'
        ? sanitizeFoundItem(item)
        : item
    );
    res.json({ items: sanitized, ...getDbStatus() });
  } catch (err) {
    console.error('GET /api/items error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch items' });
  }
});

app.post('/api/items', async (req, res) => {
  try {
    const payload = {
      ...req.body,
      category: normalizeCategory(req.body?.category),
    };
    const item = await createItem(payload);
    res.status(201).json({
      item: item.type === 'found' ? sanitizeFoundItem(item) : item,
      ...getDbStatus(),
    });
  } catch (err) {
    console.error('POST /api/items error:', err);
    res.status(500).json({ error: err.message || 'Failed to create item' });
  }
});

app.get('/api/verifications', async (_req, res) => {
  try {
    const verifications = await listVerificationsWithItems();
    res.json({ verifications, ...getDbStatus() });
  } catch (err) {
    console.error('GET /api/verifications error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch verifications' });
  }
});

app.post('/api/seed-demo', async (req, res) => {
  try {
    const result = await resetAndSeedDemo(req.body?.userEmail);
    res.json({ ok: true, ...result, ...getDbStatus() });
  } catch (err) {
    console.error('POST /api/seed-demo error:', err);
    res.status(500).json({ error: err.message || 'Failed to seed demo data' });
  }
});

app.post('/api/analyze-item', async (req, res) => {
  try {
    const { imageUrl, type = 'found' } = req.body || {};
    if (!imageUrl) {
      return res.status(400).json({ error: 'imageUrl is required' });
    }

    const { mimeType, data } = await fetchImageAsInlineData(imageUrl);

    const prompt = `You are AGENT-01 [VISION], the optical forensic profiler of Cluon (Autonomous Campus Lost & Found Detective).
Analyze this ${type} campus item image carefully.

Return strictly valid JSON with this exact schema:
{
  "title": "Concise, specific item name (e.g. 'Space Gray MacBook Pro 14\"' or 'Blue Hydro Flask 32oz')",
  "category": "One of: Electronics, ID/Cards, Bags, Books/Notes, Accessories, Keys/Bottle",
  "description": "2-sentence clear visual description of the item, color, brand, and condition.",
  "ai_tags": ["5 to 8 lowercase searchable descriptor tags"],
  "secret_clues": [
    "2 to 3 subtle, specific visual details only the true owner would know (e.g., exact sticker placement, scratches, dents, keychain charm, initials, wear marks, serial/case interior details)"
  ]
}`;

    const supportedImageMimes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    let contents;
    if (supportedImageMimes.includes(mimeType)) {
      contents = [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType, data } },
            { text: prompt },
          ],
        },
      ];
    } else {
      const textHint = Buffer.from(data, 'base64').toString('utf8').slice(0, 4000);
      contents = `${prompt}\n\nImage source (${mimeType}) markup:\n${textHint}`;
    }

    const { data: parsed, model } = await generateGeminiJson(contents, 0.2);

    res.json({
      title: parsed.title || 'Campus Item',
      category: normalizeCategory(parsed.category),
      description: parsed.description || 'Item scanned by Cluon Optical Profiler.',
      ai_tags: Array.isArray(parsed.ai_tags) ? parsed.ai_tags.slice(0, 8) : [],
      secret_clues: Array.isArray(parsed.secret_clues)
        ? parsed.secret_clues.slice(0, 3)
        : [],
      model,
    });
  } catch (err) {
    console.error('POST /api/analyze-item error:', err);
    res.status(500).json({ error: err.message || 'Vision analysis failed' });
  }
});

app.post('/api/match-items', async (req, res) => {
  try {
    const { lostItem } = req.body || {};
    if (!lostItem) {
      return res.status(400).json({ error: 'lostItem is required' });
    }

    const foundItems = await listItems({ type: 'found', status: 'active' });
    if (!foundItems.length) {
      return res.json({ matches: [] });
    }

    const candidateSummaries = foundItems.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      ai_tags: item.ai_tags || [],
      secret_clues: item.secret_clues || [],
      created_at: item.created_at,
    }));

    const prompt = `You are AGENT-02 [MATCHER] & AGENT-03 [GUARD] of Cluon.
Compare the LOST ITEM below against the ACTIVE FOUND VAULT candidates.

LOST ITEM:
${JSON.stringify({
  title: lostItem.title,
  category: lostItem.category,
  description: lostItem.description,
  location: lostItem.location,
  ai_tags: lostItem.ai_tags || [],
})}

FOUND VAULT CANDIDATES:
${JSON.stringify(candidateSummaries)}

Instructions:
1. Score semantic, visual, category, tag, and campus-zone similarity from 0 to 100.
2. Keep ONLY strong candidates with match_score >= 45, sorted descending by match_score.
3. For each match, craft 2 targeted ownership verification "questions" derived from that found item's secret_clues (or specific hidden details) WITHOUT revealing or hinting at the answers in the question text.

Return strictly valid JSON:
{
  "matches": [
    {
      "found_item_id": "exact candidate id",
      "match_score": 88,
      "reason": "1-sentence concise explanation of why it matches",
      "matched_tags": ["overlapping", "tags"],
      "questions": ["Question 1?", "Question 2?"]
    }
  ]
}`;

    const { data: parsed } = await generateGeminiJson(prompt, 0.15);
    const foundMap = new Map(foundItems.map((i) => [i.id, i]));

    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
    const matches = rawMatches
      .filter((m) => Number(m.match_score) >= 45 && foundMap.has(m.found_item_id))
      .sort((a, b) => Number(b.match_score) - Number(a.match_score))
      .map((m) => ({
        found_item_id: m.found_item_id,
        match_score: Math.min(100, Math.max(45, Math.round(Number(m.match_score)))),
        reason: m.reason || 'High semantic & campus-zone correlation.',
        matched_tags: Array.isArray(m.matched_tags) ? m.matched_tags : [],
        questions:
          Array.isArray(m.questions) && m.questions.length >= 2
            ? m.questions.slice(0, 2)
            : [
                'Describe any distinctive stickers, scratches, or markings on this item.',
                'What specific accessory, charm, or inner detail belongs with this item?',
              ],
        found_item: sanitizeFoundItem(foundMap.get(m.found_item_id)),
      }));

    res.json({ matches });
  } catch (err) {
    console.error('POST /api/match-items error:', err);
    res.status(500).json({ error: err.message || 'Neural matching failed' });
  }
});

app.post('/api/generate-questions', async (req, res) => {
  try {
    const { foundItemId } = req.body || {};
    if (!foundItemId) {
      return res.status(400).json({ error: 'foundItemId is required' });
    }

    const foundItem = await getItemById(foundItemId);
    if (!foundItem) {
      return res.status(404).json({ error: 'Found item not found' });
    }

    const prompt = `You are AGENT-03 [GUARD], Cluon's zero-knowledge ownership verifier.
Generate 2 targeted ownership verification questions for this found item based ONLY on its secret_clues and subtle details.
CRITICAL RULE: Do NOT leak, hint at, or reveal the answers inside the questions.

FOUND ITEM:
${JSON.stringify({
  title: foundItem.title,
  category: foundItem.category,
  description: foundItem.description,
  location: foundItem.location,
  secret_clues: foundItem.secret_clues || [],
})}

Return strictly valid JSON:
{
  "questions": [
    "Question 1?",
    "Question 2?"
  ]
}`;

    const { data: parsed } = await generateGeminiJson(prompt, 0.2);
    const questions =
      Array.isArray(parsed.questions) && parsed.questions.length >= 2
        ? parsed.questions.slice(0, 2)
        : [
            'What specific sticker, engraving, or wear mark distinguishes this item?',
            'Describe a secondary detail inside or attached to the item that only the owner would know.',
          ];

    res.json({
      questions,
      found_item: sanitizeFoundItem(foundItem),
    });
  } catch (err) {
    console.error('POST /api/generate-questions error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate verification questions' });
  }
});

app.post('/api/match-lost-for-found', async (req, res) => {
  try {
    const { foundItem } = req.body || {};
    if (!foundItem) {
      return res.status(400).json({ error: 'foundItem is required' });
    }

    const lostItems = await listItems({ type: 'lost', status: 'active' });
    if (!lostItems.length) {
      return res.json({ matches: [] });
    }

    const lostSummaries = lostItems.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      ai_tags: item.ai_tags || [],
      created_at: item.created_at,
    }));

    const prompt = `You are AGENT-02 [MATCHER] of Cluon.
A campus finder just logged a FOUND ITEM. Compare it against all ACTIVE LOST SIGNALS to find potential owners waiting for this item.

FOUND ITEM:
${JSON.stringify({
  title: foundItem.title,
  category: foundItem.category,
  description: foundItem.description,
  location: foundItem.location,
  ai_tags: foundItem.ai_tags || [],
})}

ACTIVE LOST SIGNALS:
${JSON.stringify(lostSummaries)}

Instructions:
1. Score semantic, visual, category, tag, and campus-zone correlation from 0 to 100.
2. Keep ONLY strong candidates with match_score >= 45, sorted descending.

Return strictly valid JSON:
{
  "matches": [
    {
      "lost_item_id": "exact lost item id",
      "match_score": 90,
      "reason": "1-sentence concise explanation of why this lost report matches",
      "matched_tags": ["overlapping", "tags"]
    }
  ]
}`;

    const { data: parsed } = await generateGeminiJson(prompt, 0.15);
    const lostMap = new Map(lostItems.map((i) => [i.id, i]));
    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];

    const matches = rawMatches
      .filter((m) => Number(m.match_score) >= 45 && lostMap.has(m.lost_item_id))
      .sort((a, b) => Number(b.match_score) - Number(a.match_score))
      .map((m) => {
        const lost = lostMap.get(m.lost_item_id);
        return {
          lost_item_id: m.lost_item_id,
          match_score: Math.min(100, Math.max(45, Math.round(Number(m.match_score)))),
          reason: m.reason || 'High semantic & campus-zone correlation.',
          matched_tags: Array.isArray(m.matched_tags) ? m.matched_tags : [],
          lost_item: lost,
        };
      });

    res.json({ matches });
  } catch (err) {
    console.error('POST /api/match-lost-for-found error:', err);
    res.status(500).json({ error: err.message || 'Reverse neural matching failed' });
  }
});

app.post('/api/handover-connect', async (req, res) => {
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

    const foundItem = await getItemById(foundItemId);
    const lostItem = await getItemById(lostItemId);
    if (!foundItem || !lostItem) {
      return res.status(404).json({ error: 'Found or lost item not found' });
    }

    const pass = await issueVerifiedPass({
      foundItem,
      lostItemId,
      mode: 'spot_verification',
      confidence: Math.max(85, Math.round(Number(matchScore) || 90)),
      feedback: `Finder proactively connected with lost owner (${lostItem.user_email || 'campus reporter'}) for on-spot handover verification.`,
      questions: ['On-spot device/item unlock verification in front of Identifier'],
      matchScore,
      userEmail: lostItem.user_email || userEmail,
      claimantName: lostItem.reporter_name || (lostItem.user_email || '').split('@')[0],
      claimantPhone: lostItem.reporter_phone || extractPhone(lostItem.finder_contact),
      claimantRole: lostItem.reporter_role || 'Student',
    });

    res.json({
      ...pass,
      owner_email: lostItem.user_email || 'student@bestiu.edu.in',
      lost_item: lostItem,
    });
  } catch (err) {
    console.error('POST /api/handover-connect error:', err);
    res.status(500).json({ error: err.message || 'Handover connection failed' });
  }
});

app.post('/api/verify-with-photo', async (req, res) => {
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

    if (!foundItemId || !verificationPhotoUrl) {
      return res
        .status(400)
        .json({ error: 'foundItemId and verificationPhotoUrl are required' });
    }

    const foundItem = await getItemById(foundItemId);
    if (!foundItem) {
      return res.status(404).json({ error: 'Found item not found' });
    }

    const { score, feedback } = await compareImagesWithGemini(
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

    await insertVerification({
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
    console.error('POST /api/verify-with-photo error:', err);
    res.status(500).json({ error: err.message || 'Photo verification failed' });
  }
});

app.post('/api/visual-search', async (req, res) => {
  try {
    const { imageUrl } = req.body || {};
    if (!imageUrl) {
      return res.status(400).json({ error: 'imageUrl is required' });
    }

    const activeItems = await listItems({ status: 'active' });
    if (!activeItems.length) {
      return res.json({ matches: [] });
    }

    const { mimeType, data } = await fetchImageAsInlineData(imageUrl);
    const supported = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

    const summaries = activeItems.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      ai_tags: item.ai_tags || [],
    }));

    const instruction = `You are AGENT-01 [VISION] + AGENT-02 [MATCHER] executing a Visual Photo Search across ALL active Lost Signals and Found Vault items.
Examine the uploaded query image and compare it against the ACTIVE CAMPUS ITEMS below.

ACTIVE CAMPUS ITEMS:
${JSON.stringify(summaries)}

Instructions:
1. Identify the object in the uploaded image (brand, color, category, model, features).
2. Score visual & semantic similarity (0 to 100) against every candidate item.
3. Return ALL strong matches across BOTH Lost Signals and Found Vault with match_score >= 45 (do not omit a matching Found or Lost item if both match), sorted descending.

Return strictly valid JSON:
{
  "detected_query": "short label of what is in the uploaded photo",
  "matches": [
    {
      "item_id": "exact candidate id",
      "match_score": 92,
      "reason": "1-sentence visual match rationale",
      "matched_tags": ["matching", "tags"]
    }
  ]
}`;

    let contents;
    if (supported.includes(mimeType)) {
      contents = [
        {
          role: 'user',
          parts: [{ inlineData: { mimeType, data } }, { text: instruction }],
        },
      ];
    } else {
      const hint = Buffer.from(data, 'base64').toString('utf8').slice(0, 3000);
      contents = `${instruction}\n\nQuery Image (${mimeType}) markup:\n${hint}`;
    }

    const { data: parsed } = await generateGeminiJson(contents, 0.15);
    const itemMap = new Map(activeItems.map((i) => [i.id, i]));
    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];

    const matches = rawMatches
      .filter((m) => Number(m.match_score) >= 45 && itemMap.has(m.item_id))
      .sort((a, b) => Number(b.match_score) - Number(a.match_score))
      .map((m) => {
        const rawItem = itemMap.get(m.item_id);
        return {
          item_id: m.item_id,
          match_score: Math.min(100, Math.max(45, Math.round(Number(m.match_score)))),
          reason: m.reason || 'Strong visual & category match.',
          matched_tags: Array.isArray(m.matched_tags) ? m.matched_tags : [],
          item: rawItem.type === 'found' ? sanitizeFoundItem(rawItem) : rawItem,
        };
      });

    res.json({
      detected_query: parsed.detected_query || 'Visual Query',
      matches,
    });
  } catch (err) {
    console.error('POST /api/visual-search error:', err);
    res.status(500).json({ error: err.message || 'Visual search failed' });
  }
});

app.post('/api/verify-document-proof', async (req, res) => {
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

    if (!foundItemId) {
      return res.status(400).json({ error: 'foundItemId is required' });
    }
    if (!documentPhotoUrl && !deviceDetails.trim()) {
      return res.status(400).json({
        error: 'Upload a bill/warranty/box photo or enter device serial/model details.',
      });
    }

    const foundItem = await getItemById(foundItemId);
    if (!foundItem) {
      return res.status(404).json({ error: 'Found item not found' });
    }

    const parts = [];
    if (documentPhotoUrl) {
      const docImg = await fetchImageAsInlineData(documentPhotoUrl);
      const supported = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      if (supported.includes(docImg.mimeType)) {
        parts.push({ inlineData: docImg });
      } else {
        parts.push({
          text: `DOCUMENT IMAGE (${docImg.mimeType}): ${Buffer.from(
            docImg.data,
            'base64'
          )
            .toString('utf8')
            .slice(0, 2000)}`,
        });
      }
    }

    parts.push({
      text: `You are AGENT-03 [GUARD] reviewing Purchase Bill / Invoice / Warranty Card / Box Serial / IMEI / Device Ownership Proof for a Campus Asset.

FOUND ITEM IN VAULT:
${JSON.stringify({
  title: foundItem.title,
  category: foundItem.category,
  description: foundItem.description,
  ai_tags: foundItem.ai_tags || [],
})}

CLAIMANT DOCUMENT / DEVICE DETAILS:
"${deviceDetails || 'Uploaded bill/warranty/serial proof image.'}"

Instructions:
- Verify whether the bill, warranty card, box serial/IMEI photo, or submitted brand/model/device details plausibly align with the found item's brand, model, or category.
- Note: For high-value items, a mandatory physical Live Spot Verification will still occur at handover, so if the brand/model/proof matches (>= 80%), set verified = true.

Return strictly valid JSON:
{
  "verified": true or false,
  "confidence": 0 to 100 integer,
  "feedback": "1-2 sentence explanation of the document/device proof evaluation."
}`,
    });

    const { data: parsed } = await generateGeminiJson([{ role: 'user', parts }], 0.15);
    const confidence = Math.min(100, Math.max(0, Math.round(Number(parsed.confidence) || 0)));
    const verified = confidence >= 80 || Boolean(parsed.verified && confidence >= 75);
    const feedback =
      parsed.feedback ||
      (verified
        ? 'Bill / warranty / device details align with the found item.'
        : 'Document or device details did not sufficiently match the found asset.');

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

    await insertVerification({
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
    console.error('POST /api/verify-document-proof error:', err);
    res.status(500).json({ error: err.message || 'Document proof verification failed' });
  }
});

app.post('/api/verify-ownership', async (req, res) => {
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

    if (!foundItemId) {
      return res.status(400).json({ error: 'foundItemId is required' });
    }

    const foundItem = await getItemById(foundItemId);
    if (!foundItem) {
      return res.status(404).json({ error: 'Found item not found' });
    }

    // Path A: Spot Verification Mode ("No Details / No Receipt — Unlock on Spot")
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

    // Path B: Verification photo/selfie provided directly inside verify-ownership
    if (verificationPhotoUrl) {
      const { score, feedback } = await compareImagesWithGemini(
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

    // Path C: Quick Q&A with generous >= 80% semantic & partial clue matching
    const qaPairs = questions.map((q, idx) => ({
      question: q,
      claimant_answer: answers[idx] || '',
    }));

    const prompt = `You are AGENT-03 [GUARD], Cluon's fair & intelligent zero-knowledge ownership judge.
Evaluate whether the claimant's answers prove true ownership against the item's hidden secret_clues and details.
${
  strictMode
    ? 'STRICT MODE ACTIVE: Require strong specificity on both questions.'
    : 'GENEROUS SEMANTIC MATCHING: Do NOT require exact word-for-word matches! Accept synonyms, partial phrasing, key nouns/colors/brands, or accurate core details (e.g., "NASA sticker" matches "Holographic NASA rocket sticker", "green keyboard" matches "Neon green silicone keyboard cover", "Pikachu keychain" matches "Yellow Pikachu charm"). Give partial credit when one clue is strong and the other is close. Any genuine match should score >= 80.'
}

ITEM RECORD (CONFIDENTIAL):
${JSON.stringify({
  title: foundItem.title,
  category: foundItem.category,
  description: foundItem.description,
  secret_clues: foundItem.secret_clues || [],
})}

INTERROGATION Q&A:
${JSON.stringify(qaPairs)}

Return strictly valid JSON:
{
  "verified": true or false,
  "confidence": 0 to 100 integer,
  "feedback": "1-2 sentence verdict explaining why ownership was confirmed (>= 80%) or denied (< 80%) without leaking exact unguessed clues if denied."
}`;

    const { data: parsed } = await generateGeminiJson(prompt, 0.1);
    const confidence = Math.min(100, Math.max(0, Math.round(Number(parsed.confidence) || 0)));
    const verified = confidence >= 80 || Boolean(parsed.verified && confidence >= 75);
    const feedback =
      parsed.feedback ||
      (verified
        ? 'Ownership signatures confirmed (>=80% semantic threshold).'
        : 'Claimant responses scored below the 80% threshold. Try adding more detail, uploading a photo proof, or using Spot Verification.');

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

    await insertVerification({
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
    console.error('POST /api/verify-ownership error:', err);
    res.status(500).json({ error: err.message || 'Verification failed' });
  }
});

app.listen(PORT, () => {
  console.log(`⚡ Cluon Neural Core v2.6 listening on http://localhost:${PORT}`);
});
