export const CAMPUS_ZONES = [
  'All Zones',
  'Block-A',
  'Central Library',
  'Cafeteria',
  'Tech Labs',
  'Sports Arena',
  'Main Gate',
];

export const REPORT_ZONES = CAMPUS_ZONES.filter((z) => z !== 'All Zones');

export const ITEM_CATEGORIES = [
  'All',
  'Electronics',
  'ID/Cards',
  'Bags',
  'Books/Notes',
  'Accessories',
  'Keys/Bottle',
];

export const REPORT_CATEGORIES = ITEM_CATEGORIES.filter((c) => c !== 'All');

export const DEFAULT_SETTINGS = {
  realTimeAlerts: true,
  laserScanFx: true,
  strictVerification: false,
  defaultZone: 'All Zones',
};

export const TICKER_MESSAGES = [
  'AGENT-01 [VISION]: Optical signature extraction online (Gemini Neural Core)',
  'AGENT-02 [MATCHER]: Scanning BESTIU Campus Grid across 6 Safe-Zones...',
  'AGENT-03 [GUARD]: Zero-knowledge ownership interrogation active',
  'TELEMETRY: Finder contacts encrypted until verified CLN-token issuance',
  'STATUS: Central Library & Tech Labs optical nodes synced — latency 1.2s',
];

export function formatTimeAgo(isoDate) {
  if (!isoDate) return 'Just now';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function playLaserBeep(enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1280, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio context restrictions
  }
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

export function isHighValueAsset(item) {
  const haystack = `${item?.category || ''} ${item?.title || ''} ${(item?.ai_tags || []).join(' ')}`.toLowerCase();
  return HIGH_VALUE_KEYWORDS.some((kw) => haystack.includes(kw));
}

const CATEGORY_FALLBACK_IMAGES = {
  Electronics: 'http://localhost:5000/demo-images/macbook-pro.svg',
  'ID/Cards': 'http://localhost:5000/demo-images/campus-id.svg',
  Bags: 'http://localhost:5000/demo-images/tech-backpack.svg',
  'Books/Notes': 'http://localhost:5000/demo-images/tech-backpack.svg',
  Accessories: 'http://localhost:5000/demo-images/chrono-watch.svg',
  'Keys/Bottle': 'http://localhost:5000/demo-images/hydro-flask.svg',
};

export function getCategoryFallbackImage(category) {
  return (
    CATEGORY_FALLBACK_IMAGES[category] ||
    'http://localhost:5000/demo-images/macbook-pro.svg'
  );
}

export const CAMPUS_ROLES = [
  'Student',
  'Faculty / Staff',
  'Campus Security',
  'Lab Assistant',
  'Admin / Office',
  'Visitor',
];

export const PROFILE_MIRROR_KEY = 'cluon_user_profile_v1';

export function saveProfileMirror(profile) {
  try {
    localStorage.setItem(PROFILE_MIRROR_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function getProfileMirror() {
  try {
    const raw = localStorage.getItem(PROFILE_MIRROR_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getUserProfile(user) {
  const mirror = getProfileMirror();
  const meta = user?.user_metadata || {};
  const email = user?.email || mirror?.email || 'demo.judge@bestiu.edu.in';
  const sameEmail = !mirror?.email || mirror.email === email;

  return {
    fullName:
      meta.full_name ||
      (sameEmail ? mirror?.full_name : '') ||
      (email === 'demo.judge@bestiu.edu.in' ? 'Vinay Kumar' : email.split('@')[0]),
    phone:
      meta.phone ||
      (sameEmail ? mirror?.phone : '') ||
      '+91 9876543210',
    role:
      meta.role ||
      (sameEmail ? mirror?.role : '') ||
      'Student',
    campusId: meta.campus_id || 'BESTIU-2026',
    email,
  };
}

export function extractPhoneNumber(text) {
  if (!text) return '+919876543210';
  const m = String(text).match(/(\+?\d[\d\s-]{7,15}\d)/);
  if (!m) return '+919876543210';
  return m[1].replace(/[\s-]/g, '');
}
