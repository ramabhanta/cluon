import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCategory,
  isHighValueItem,
  extractPhone,
  sanitizeFoundItem,
  generateRecoveryCode,
  generateReceiptId,
} from '../utils/itemHelpers.js';
import { sanitizeString, isSafeImageUrl } from '../middleware/validate.js';

describe('itemHelpers & validation utilities', () => {
  it('normalizes category variants accurately', () => {
    assert.equal(normalizeCategory('Laptop'), 'Electronics');
    assert.equal(normalizeCategory('Student ID'), 'ID/Cards');
    assert.equal(normalizeCategory('Backpack'), 'Bags');
    assert.equal(normalizeCategory('Water Bottle'), 'Keys/Bottle');
    assert.equal(normalizeCategory('UnknownThing'), 'Accessories');
  });

  it('classifies Tier B costly assets vs Tier A everyday items', () => {
    assert.equal(isHighValueItem({ title: 'MacBook Pro 14"', category: 'Electronics' }), true);
    assert.equal(isHighValueItem({ title: 'Casio Chronograph Watch', category: 'Accessories' }), true);
    assert.equal(isHighValueItem({ title: 'Cobalt Hydro Flask 32oz', category: 'Keys/Bottle' }), false);
    assert.equal(isHighValueItem({ title: 'BESTIU Campus Lanyard', category: 'ID/Cards' }), false);
  });

  it('strips confidential finder fields and secret clues from active found items', () => {
    const safe = sanitizeFoundItem({
      id: '123',
      title: 'Laptop',
      finder_contact: 'Secret Desk +91 9999999999',
      finder_name: 'Arjun',
      finder_phone: '+91 9999999999',
      finder_role: 'Security',
      secret_clues: ['NASA sticker'],
    });
    assert.equal('finder_contact' in safe, false);
    assert.equal('finder_name' in safe, false);
    assert.equal('finder_phone' in safe, false);
    assert.equal('secret_clues' in safe, false);
    assert.equal(safe.title, 'Laptop');
  });

  it('extracts phone numbers and generates formatted CLN/RCP tokens', () => {
    assert.equal(extractPhone('Desk — Arjun (+91 98490 11223)'), '+91 98490 11223');
    assert.match(generateRecoveryCode(), /^CLN-\d{6}$/);
    assert.match(generateReceiptId(), /^RCP-\d{6}$/);
  });

  it('validates safe image URLs and strips control characters', () => {
    assert.equal(sanitizeString('  Hello\u0000World  ', 20), 'Hello World');
    assert.equal(isSafeImageUrl('https://example.com/photo.png'), true);
    assert.equal(isSafeImageUrl('data:image/png;base64,AAAA'), true);
    assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
    assert.equal(isSafeImageUrl('file:///etc/passwd'), false);
  });
});
