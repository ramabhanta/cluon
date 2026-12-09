/**
 * @module middleware/validate
 * Strict input sanitization and request validation utilities.
 */

/**
 * Strip control characters and clamp length for user-supplied strings.
 * @param {unknown} value
 * @param {number} maxLen
 * @returns {string}
 */
export function sanitizeString(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

/**
 * Validate HTTP(S) or image data URL. Rejects javascript: or file: schemes.
 * @param {unknown} url
 * @returns {boolean}
 */
export function isSafeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.length > 900_000) return false;
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeStringArray(arr, maxItems = 10, maxLen = 120) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((v) => sanitizeString(v, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function validateCreateItem(req, res, next) {
  const body = req.body || {};
  const title = sanitizeString(body.title, 160);
  if (!title) {
    return res.status(400).json({ error: 'Item title is required.' });
  }

  const type = body.type === 'lost' ? 'lost' : 'found';
  if (body.image_url && !isSafeImageUrl(body.image_url)) {
    return res.status(400).json({ error: 'Invalid image_url format.' });
  }

  req.body = {
    ...body,
    type,
    title,
    category: sanitizeString(body.category, 60) || 'Accessories',
    description: sanitizeString(body.description, 1200),
    location: sanitizeString(body.location, 120) || 'Block-A',
    image_url: body.image_url ? body.image_url.trim() : '',
    ai_tags: sanitizeStringArray(body.ai_tags, 12, 40),
    secret_clues: sanitizeStringArray(body.secret_clues, 5, 240),
    finder_contact: sanitizeString(body.finder_contact, 240),
    finder_name: sanitizeString(body.finder_name, 100),
    finder_phone: sanitizeString(body.finder_phone, 40),
    finder_role: sanitizeString(body.finder_role, 80),
    reporter_name: sanitizeString(body.reporter_name, 100),
    reporter_phone: sanitizeString(body.reporter_phone, 40),
    reporter_role: sanitizeString(body.reporter_role, 80),
    user_email: sanitizeString(body.user_email, 160) || 'demo.judge@bestiu.edu.in',
  };
  return next();
}

export function validateImageUrlBody(req, res, next) {
  const { imageUrl } = req.body || {};
  if (!isSafeImageUrl(imageUrl)) {
    return res.status(400).json({ error: 'A valid HTTP(S) or image data URL is required in imageUrl.' });
  }
  return next();
}

export function validateFoundItemId(req, res, next) {
  const foundItemId = sanitizeString(req.body?.foundItemId, 100);
  if (!foundItemId) {
    return res.status(400).json({ error: 'foundItemId is required.' });
  }
  req.body.foundItemId = foundItemId;
  return next();
}
