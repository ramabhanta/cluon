import { describe, it, beforeEach } from 'vitest';
import {
  isHighValueAsset,
  getCategoryFallbackImage,
  extractPhoneNumber,
  saveProfileMirror,
  getUserProfile,
} from '../lib/constants';

describe('client constants & profile utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('identifies high-value assets vs everyday items', () => {
    expect(isHighValueAsset({ title: 'MacBook Pro 14"', category: 'Electronics' })).toBe(true);
    expect(isHighValueAsset({ title: 'iPhone 15', category: 'Accessories' })).toBe(true);
    expect(isHighValueAsset({ title: 'Hydro Flask 32oz', category: 'Keys/Bottle' })).toBe(false);
  });

  it('provides fallback images for every category', () => {
    expect(getCategoryFallbackImage('Electronics')).toContain('macbook-pro.svg');
    expect(getCategoryFallbackImage('Keys/Bottle')).toContain('hydro-flask.svg');
    expect(getCategoryFallbackImage('Unknown')).toContain('.svg');
  });

  it('extracts dialable phone numbers cleanly', () => {
    expect(extractPhoneNumber('Officer Arjun (+91 98490 11223)')).toBe('+919849011223');
  });

  it('reads mirrored profile data into getUserProfile', () => {
    saveProfileMirror({
      email: 'ananya@bestiu.edu.in',
      full_name: 'Ananya Reddy',
      phone: '+91 98490 88112',
      role: 'Lab Assistant',
      campus_id: 'BESTIU-2026',
    });

    const profile = getUserProfile({ email: 'ananya@bestiu.edu.in' });
    expect(profile.fullName).toBe('Ananya Reddy');
    expect(profile.phone).toBe('+91 98490 88112');
    expect(profile.role).toBe('Lab Assistant');
  });
});
