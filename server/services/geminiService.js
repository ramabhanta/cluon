/**
 * @module services/geminiService
 * Encapsulates Gemini multimodal vision, semantic matching, and ownership adjudication.
 */

import { GoogleGenAI } from '@google/genai';
import { normalizeCategory } from '../utils/itemHelpers.js';

const GEMINI_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-4-argon'];
const SUPPORTED_IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

let aiClient = null;

function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export function parseJsonSafe(text) {
  if (!text) return {};
  const cleaned = String(text)
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function generateGeminiJson(contents, temperature = 0.2) {
  const ai = getAiClient();
  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents,
          config: { responseMimeType: 'application/json', temperature },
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

export async function fetchImageAsInlineData(imageUrl) {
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
  return { mimeType, data: Buffer.from(arrayBuffer).toString('base64') };
}

function buildMultimodalContents(mimeType, data, prompt, fallbackLabel = 'Image') {
  if (SUPPORTED_IMAGE_MIMES.includes(mimeType)) {
    return [{ role: 'user', parts: [{ inlineData: { mimeType, data } }, { text: prompt }] }];
  }
  const textHint = Buffer.from(data, 'base64').toString('utf8').slice(0, 3500);
  return `${prompt}\n\n${fallbackLabel} (${mimeType}) markup:\n${textHint}`;
}

export async function analyzeItemImageWithAi(imageUrl, type = 'found') {
  const { mimeType, data } = await fetchImageAsInlineData(imageUrl);
  const prompt = `You are AGENT-01 [VISION], the optical forensic profiler of Cluon.
Analyze this ${type} campus item image carefully.

Return strictly valid JSON:
{
  "title": "Concise, specific item name",
  "category": "One of: Electronics, ID/Cards, Bags, Books/Notes, Accessories, Keys/Bottle",
  "description": "2-sentence visual description of the item, color, brand, and condition.",
  "ai_tags": ["5 to 8 lowercase searchable descriptor tags"],
  "secret_clues": [
    "2 to 3 subtle visual details only the true owner would know (stickers, scratches, dents, charms, initials)"
  ]
}`;

  const contents = buildMultimodalContents(mimeType, data, prompt, 'Image source');
  const { data: parsed, model } = await generateGeminiJson(contents, 0.2);

  return {
    title: parsed.title || 'Campus Item',
    category: normalizeCategory(parsed.category),
    description: parsed.description || 'Item scanned by Cluon Optical Profiler.',
    ai_tags: Array.isArray(parsed.ai_tags) ? parsed.ai_tags.slice(0, 8) : [],
    secret_clues: Array.isArray(parsed.secret_clues) ? parsed.secret_clues.slice(0, 3) : [],
    model,
  };
}

export async function matchItemsWithAi(lostItem, foundItems) {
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
2. Keep ONLY strong candidates with match_score >= 45, sorted descending.
3. Craft 2 targeted ownership verification "questions" derived from that found item's secret_clues WITHOUT revealing answers.

Return strictly valid JSON:
{
  "matches": [
    {
      "found_item_id": "exact candidate id",
      "match_score": 88,
      "reason": "1-sentence concise explanation",
      "matched_tags": ["overlapping", "tags"],
      "questions": ["Question 1?", "Question 2?"]
    }
  ]
}`;

  const { data: parsed } = await generateGeminiJson(prompt, 0.15);
  return Array.isArray(parsed.matches) ? parsed.matches : [];
}

export async function matchLostForFoundWithAi(foundItem, lostItems) {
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
Compare the newly logged FOUND ITEM against all ACTIVE LOST SIGNALS.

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

Return strictly valid JSON (keep match_score >= 45, sorted descending):
{
  "matches": [
    {
      "lost_item_id": "exact lost item id",
      "match_score": 90,
      "reason": "1-sentence concise explanation",
      "matched_tags": ["overlapping", "tags"]
    }
  ]
}`;

  const { data: parsed } = await generateGeminiJson(prompt, 0.15);
  return Array.isArray(parsed.matches) ? parsed.matches : [];
}

export async function visualSearchWithAi(imageUrl, activeItems) {
  const { mimeType, data } = await fetchImageAsInlineData(imageUrl);
  const summaries = activeItems.map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    category: item.category,
    description: item.description,
    location: item.location,
    ai_tags: item.ai_tags || [],
  }));

  const prompt = `You are AGENT-01 [VISION] + AGENT-02 [MATCHER] executing Visual Photo Search across ALL active Lost Signals and Found Vault items.

ACTIVE CAMPUS ITEMS:
${JSON.stringify(summaries)}

Return ALL strong matches across BOTH Lost Signals and Found Vault with match_score >= 45, sorted descending:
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

  const contents = buildMultimodalContents(mimeType, data, prompt, 'Query Image');
  const { data: parsed } = await generateGeminiJson(contents, 0.15);
  return {
    detected_query: parsed.detected_query || 'Visual Query',
    matches: Array.isArray(parsed.matches) ? parsed.matches : [],
  };
}

export async function generateQuestionsWithAi(foundItem) {
  const prompt = `You are AGENT-03 [GUARD], Cluon's zero-knowledge ownership verifier.
Generate 2 targeted ownership verification questions for this found item based ONLY on its secret_clues without leaking answers.

FOUND ITEM:
${JSON.stringify({
  title: foundItem.title,
  category: foundItem.category,
  description: foundItem.description,
  location: foundItem.location,
  secret_clues: foundItem.secret_clues || [],
})}

Return strictly valid JSON:
{ "questions": ["Question 1?", "Question 2?"] }`;

  const { data: parsed } = await generateGeminiJson(prompt, 0.2);
  return Array.isArray(parsed.questions) && parsed.questions.length >= 2
    ? parsed.questions.slice(0, 2)
    : [
        'What specific sticker, engraving, or wear mark distinguishes this item?',
        'Describe a secondary detail inside or attached to the item that only the owner would know.',
      ];
}

export async function evaluateAnswersWithAi(foundItem, qaPairs, strictMode = false) {
  const prompt = `You are AGENT-03 [GUARD], Cluon's zero-knowledge ownership judge.
${
  strictMode
    ? 'STRICT MODE ACTIVE: Require strong specificity on both questions.'
    : 'GENEROUS SEMANTIC MATCHING: Accept synonyms, partial phrasing, key nouns/colors/brands, or accurate core details. Any genuine match should score >= 80.'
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
  "feedback": "1-2 sentence verdict without leaking unguessed clues if denied."
}`;

  const { data: parsed } = await generateGeminiJson(prompt, 0.1);
  const confidence = Math.min(100, Math.max(0, Math.round(Number(parsed.confidence) || 0)));
  const verified = confidence >= 80 || Boolean(parsed.verified && confidence >= 75);
  return {
    verified,
    confidence,
    feedback:
      parsed.feedback ||
      (verified
        ? 'Ownership signatures confirmed (>=80% semantic threshold).'
        : 'Claimant responses scored below the 80% threshold.'),
  };
}

export async function compareImagesWithAi(foundItem, verificationPhotoUrl, userNote = '') {
  const foundImg = await fetchImageAsInlineData(foundItem.image_url);
  const proofImg = await fetchImageAsInlineData(verificationPhotoUrl);
  const parts = [];

  if (SUPPORTED_IMAGE_MIMES.includes(foundImg.mimeType)) {
    parts.push({ inlineData: foundImg });
  } else {
    parts.push({
      text: `FOUND ITEM IMAGE (${foundImg.mimeType}) DESCRIPTION: ${foundItem.title} — ${foundItem.description}`,
    });
  }

  if (SUPPORTED_IMAGE_MIMES.includes(proofImg.mimeType)) {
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
    text: `You are AGENT-03 [GUARD] performing Visual Proof & Selfie Verification.
Compare the FIRST item (${foundItem.title}, ${foundItem.category}) with the SECOND image (claimant proof).
Claimant note: "${userNote || 'Submitted verification photo/selfie proof.'}"
Assign >= 80 if the photo depicts the same category/model/style/color of item.

Return strictly valid JSON:
{ "match_score": 0 to 100 integer, "feedback": "1-2 sentence visual comparison verdict" }`,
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

export async function evaluateDocumentProofWithAi(foundItem, documentPhotoUrl, deviceDetails = '') {
  const parts = [];
  if (documentPhotoUrl) {
    const docImg = await fetchImageAsInlineData(documentPhotoUrl);
    if (SUPPORTED_IMAGE_MIMES.includes(docImg.mimeType)) {
      parts.push({ inlineData: docImg });
    } else {
      parts.push({
        text: `DOCUMENT IMAGE (${docImg.mimeType}): ${Buffer.from(docImg.data, 'base64')
          .toString('utf8')
          .slice(0, 2000)}`,
      });
    }
  }

  parts.push({
    text: `You are AGENT-03 [GUARD] reviewing Purchase Bill / Invoice / Warranty Card / Box Serial / IMEI proof.
FOUND ITEM: ${JSON.stringify({
      title: foundItem.title,
      category: foundItem.category,
      description: foundItem.description,
      ai_tags: foundItem.ai_tags || [],
    })}
CLAIMANT DETAILS: "${deviceDetails || 'Uploaded bill/warranty/serial proof image.'}"

Return strictly valid JSON:
{ "verified": true or false, "confidence": 0 to 100 integer, "feedback": "1-2 sentence verdict" }`,
  });

  const { data: parsed } = await generateGeminiJson([{ role: 'user', parts }], 0.15);
  const confidence = Math.min(100, Math.max(0, Math.round(Number(parsed.confidence) || 0)));
  const verified = confidence >= 80 || Boolean(parsed.verified && confidence >= 75);
  return {
    verified,
    confidence,
    feedback:
      parsed.feedback ||
      (verified
        ? 'Bill / warranty / device details align with the found item.'
        : 'Document or device details did not sufficiently match the found asset.'),
  };
}
