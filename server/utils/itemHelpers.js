/**
 * @module utils/itemHelpers
 * Domain helpers for item classification, privacy sanitization, and recovery token generation.
 */

export const VALID_CATEGORIES = [
  'Electronics',
  'ID/Cards',
  'Bags',
  'Books/Notes',
  'Accessories',
  'Keys/Bottle',
];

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

/**
 * Normalize an arbitrary category label to one of the canonical campus categories.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeCategory(raw) {
  if (!raw) return 'Accessories';
  if (VALID_CATEGORIES.includes(raw)) return raw;
  const lower = String(raw).toLowerCase();
  if (
    lower.includes('elect') ||
    lower.includes('laptop') ||
    lower.includes('phone') ||
    lower.includes('earbud') ||
    lower.includes('audio') ||
    lower.includes('tech')
  ) {
    return 'Electronics';
  }
  if (lower.includes('id') || lower.includes('card') || lower.includes('badge') || lower.includes('wallet')) {
    return 'ID/Cards';
  }
  if (lower.includes('bag') || lower.includes('backpack') || lower.includes('pouch')) {
    return 'Bags';
  }
  if (lower.includes('book') || lower.includes('note') || lower.includes('notebook') || lower.includes('paper')) {
    return 'Books/Notes';
  }
  if (lower.includes('key') || lower.includes('bottle') || lower.includes('flask')) {
    return 'Keys/Bottle';
  }
  return 'Accessories';
}

/**
 * Determine whether an item requires Tier B high-value protection.
 * @param {object} item
 * @returns {boolean}
 */
export function isHighValueItem(item) {
  const haystack = `${item?.category || ''} ${item?.title || ''} ${(item?.ai_tags || []).join(' ')}`.toLowerCase();
  return HIGH_VALUE_KEYWORDS.some((kw) => haystack.includes(kw));
}

/**
 * Extract a phone number from a contact string.
 * @param {string} contactStr
 * @returns {string}
 */
export function extractPhone(contactStr) {
  if (!contactStr) return '+91 9876543210';
  const match = String(contactStr).match(/(\+?\d[\d\s-]{7,15}\d)/);
  return match ? match[1].trim() : '+91 9876543210';
}

/**
 * Strip confidential finder contact info and concealed clues from active found items.
 * @param {object|null} item
 * @returns {object|null}
 */
export function sanitizeFoundItem(item) {
  if (!item) return null;
  const {
    finder_contact: _fc,
    finder_name: _fn,
    finder_phone: _fp,
    finder_role: _fr,
    secret_clues: _sc,
    ...safe
  } = item;
  return safe;
}

export function generateRecoveryCode() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `CLN-${digits}`;
}

export function generateReceiptId() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `RCP-${digits}`;
}

export function buildSpotLocation(item) {
  const loc = item?.location || 'Block-A';
  return `BESTIU Campus — ${loc} Helpdesk / Block-A Security & Verification Desk`;
}

export function buildSpotInstructions(item, mode, highValue) {
  if (highValue) {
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
