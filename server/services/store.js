import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data');
const DEFAULT_STORE_FILE = path.join(DEFAULT_DATA_DIR, 'cluon-store.json');

function getStoreFilePath() {
  return process.env.CLUON_STORE_FILE || DEFAULT_STORE_FILE;
}

let supabaseClient = null;
function getSupabaseOrThrow() {
  if (process.env.NODE_ENV === 'test' && process.env.CLUON_FORCE_LOCAL_STORE !== 'false') {
    const err = new Error('Test mode local store active');
    err.code = 'LOCAL_TEST_MODE';
    throw err;
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error('Supabase credentials not configured');
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(url, key);
  }
  return supabaseClient;
}

let dbMode = 'supabase';
let lastDbError = null;

export function getDbStatus() {
  return { dbMode, lastDbError };
}

function isFallbackError(err) {
  if (!err) return false;
  return (
    err.code === '42501' ||
    err.code === 'LOCAL_TEST_MODE' ||
    err.code === 'SUPABASE_NOT_CONFIGURED' ||
    (typeof err.message === 'string' &&
      err.message.toLowerCase().includes('permission denied'))
  );
}

export function buildDemoSeedData(userEmail = 'demo.judge@bestiu.edu.in') {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  const found1Id = '11111111-1111-4111-8111-111111111101';
  const found2Id = '11111111-1111-4111-8111-111111111102';
  const found3Id = '11111111-1111-4111-8111-111111111103';
  const found4Id = '11111111-1111-4111-8111-111111111104';
  const found5Id = '11111111-1111-4111-8111-111111111105';
  const found6Id = '11111111-1111-4111-8111-111111111106';
  const recoveredId = '11111111-1111-4111-8111-111111111107';
  const finderAlertItemId = '11111111-1111-4111-8111-111111111108';

  const lost1Id = '22222222-2222-4222-8222-222222222201';
  const lost2Id = '22222222-2222-4222-8222-222222222202';
  const lost3Id = '22222222-2222-4222-8222-222222222203';

  const items = [
    {
      id: found1Id,
      created_at: hoursAgo(2),
      type: 'found',
      title: 'Space Gray MacBook Pro 14"',
      category: 'Electronics',
      description:
        'Found unattended on the 2nd-floor silent study pod table near Window 14. Includes protective sleeve and custom keyboard cover.',
      location: 'Central Library',
      image_url: 'http://localhost:5000/demo-images/macbook-pro.svg',
      ai_tags: ['laptop', 'macbook', 'space-gray', 'apple', 'electronics', 'study-pod'],
      secret_clues: [
        'Holographic NASA rocket sticker on the bottom-left corner of the lid',
        'Small dent near the left USB-C charging port',
        'Neon green silicone keyboard cover inside',
      ],
      finder_name: 'Officer Arjun Rao',
      finder_phone: '+91 98490 11223',
      finder_role: 'Campus Security',
      finder_contact: 'Central Library Desk — Officer Arjun Rao (+91 98490 11223)',
      status: 'active',
      user_email: 'campus.patrol@bestiu.edu.in',
    },
    {
      id: found2Id,
      created_at: hoursAgo(4),
      type: 'found',
      title: 'AirPods Pro (Matte Black Case)',
      category: 'Electronics',
      description:
        'Wireless earbuds in a protective matte black case discovered beside the espresso counter seating booth.',
      location: 'Cafeteria',
      image_url: 'http://localhost:5000/demo-images/airpods-pro.svg',
      ai_tags: ['earbuds', 'airpods', 'apple', 'matte-black', 'audio', 'wireless'],
      secret_clues: [
        'Yellow Pikachu charm dangling from the side carabiner loop',
        'Diagonal micro-scratch across the front LED status dot',
        'Initials V.K. written inside the top lid in silver ink',
      ],
      finder_name: 'Priya Sharma',
      finder_phone: '+91 98490 44556',
      finder_role: 'Student',
      finder_contact: 'Cafeteria Counter #2 — Priya Sharma (+91 98490 44556)',
      status: 'active',
      user_email: 'priya.sharma@bestiu.edu.in',
    },
    {
      id: found3Id,
      created_at: hoursAgo(6),
      type: 'found',
      title: 'BESTIU Campus Smart ID & Lanyard',
      category: 'ID/Cards',
      description:
        'Student RFID access card inside a clear rigid badge holder with a royal blue campus lanyard found near Auditorium stairs.',
      location: 'Block-A',
      image_url: 'http://localhost:5000/demo-images/campus-id.svg',
      ai_tags: ['id-card', 'lanyard', 'rfid', 'badge', 'student-card', 'blue'],
      secret_clues: [
        'Enamel anime pin clipped on the lanyard strap',
        'Hairline crack at the bottom-right corner of the plastic sleeve',
        'Single brass hostel key numbered 204 on the split ring',
      ],
      finder_name: 'Inspector Ramesh',
      finder_phone: '+91 98490 77889',
      finder_role: 'Campus Security',
      finder_contact: 'Block-A Security Desk — Inspector Ramesh (+91 98490 77889)',
      status: 'active',
      user_email: 'security.blocka@bestiu.edu.in',
    },
    {
      id: found4Id,
      created_at: hoursAgo(9),
      type: 'found',
      title: 'Cobalt Hydro Flask Bottle (32 oz)',
      category: 'Keys/Bottle',
      description:
        'Insulated stainless steel water bottle left on the bleachers after the evening basketball scrimmage.',
      location: 'Sports Arena',
      image_url: 'http://localhost:5000/demo-images/hydro-flask.svg',
      ai_tags: ['bottle', 'hydro-flask', 'cobalt-blue', 'insulated', 'sports'],
      secret_clues: [
        'Hexagonal white Hackathon Winner sticker near the base',
        'Noticeable dent on the bottom rim directly below the logo',
        'Black paracord carry strap with a crimson release buckle',
      ],
      finder_name: 'Coach Vikram',
      finder_phone: '+91 98490 33445',
      finder_role: 'Faculty / Staff',
      finder_contact: 'Sports Arena Locker Desk — Coach Vikram (+91 98490 33445)',
      status: 'active',
      user_email: 'sports.desk@bestiu.edu.in',
    },
    {
      id: found5Id,
      created_at: hoursAgo(14),
      type: 'found',
      title: 'Charcoal Tech Backpack (16" Sleeve)',
      category: 'Bags',
      description:
        'Water-resistant commuter backpack found near Workstation 12 in the AI & Robotics lab.',
      location: 'Tech Labs',
      image_url: 'http://localhost:5000/demo-images/tech-backpack.svg',
      ai_tags: ['backpack', 'bag', 'charcoal', 'commuter', 'robotics'],
      secret_clues: [
        'Missing red zipper pull on the upper front stash pocket',
        'Graphing calculator stored inside the internal mesh sleeve',
        'Embroidered BESTIU Robotics Club patch on the left shoulder strap',
      ],
      finder_name: 'Prof. Ananya Iyer',
      finder_phone: '+91 98490 66778',
      finder_role: 'Faculty / Staff',
      finder_contact: 'Tech Labs Room 304 — Prof. Ananya Iyer (+91 98490 66778)',
      status: 'active',
      user_email: 'ananya.iyer@bestiu.edu.in',
    },
    {
      id: found6Id,
      created_at: hoursAgo(20),
      type: 'found',
      title: 'Silver Chronograph Wristwatch',
      category: 'Accessories',
      description:
        'Stainless steel analog chronograph watch picked up near the Main Gate biometric turnstiles.',
      location: 'Main Gate',
      image_url: 'http://localhost:5000/demo-images/chrono-watch.svg',
      ai_tags: ['watch', 'chronograph', 'silver', 'steel', 'accessory'],
      secret_clues: [
        'Engraved date 14.08.24 on the rear stainless caseback',
        'Electric blue tip on the sweeping second hand',
        'Light scuff mark near the 4 o-clock tachymeter bezel',
      ],
      finder_name: 'Guard Suresh',
      finder_phone: '+91 98490 99001',
      finder_role: 'Campus Security',
      finder_contact: 'Main Gate Security Booth — Guard Suresh (+91 98490 99001)',
      status: 'active',
      user_email: 'gate.security@bestiu.edu.in',
    },
    {
      id: recoveredId,
      created_at: hoursAgo(30),
      type: 'found',
      title: 'Sony WH-1000XM5 ANC Headphones',
      category: 'Electronics',
      description:
        'Midnight silver noise-canceling over-ear headphones turned in at Central Library Circulation Desk.',
      location: 'Central Library',
      image_url: 'http://localhost:5000/demo-images/sony-headphones.svg',
      ai_tags: ['headphones', 'sony', 'xm5', 'anc', 'audio', 'electronics'],
      secret_clues: [
        'Braided USB-C cable inside the hard shell case pocket',
        'Tiny gold star sticker on the inner left headband hinge',
      ],
      finder_name: 'Officer Meera Nair',
      finder_phone: '+91 98490 22334',
      finder_role: 'Campus Security',
      finder_contact: 'Central Library Vault — Officer Meera Nair (+91 98490 22334)',
      status: 'recovered',
      user_email: 'library.vault@bestiu.edu.in',
      claimant_name: 'Vinay Kumar',
      claimant_phone: '+91 9876543210',
      claimant_email: userEmail,
      claimant_role: 'Student',
      verified_at: hoursAgo(26),
      recovery_code: 'CLN-849201',
    },
    {
      id: finderAlertItemId,
      created_at: hoursAgo(12),
      type: 'found',
      title: 'Belkin 65W GaN USB-C Charger & Cable',
      category: 'Electronics',
      description:
        'White dual-port fast charger with braided cable found in Tech Labs Seminar Hall Row 3.',
      location: 'Tech Labs',
      image_url: 'http://localhost:5000/demo-images/macbook-pro.svg',
      ai_tags: ['charger', 'usb-c', 'belkin', 'gan', 'electronics'],
      secret_clues: [
        'Blue electrical tape band wrapped near the USB-C plug',
        'Small ink initial R.K. on the wall prongs side',
      ],
      finder_name: 'Vinay Kumar',
      finder_phone: '+91 9876543210',
      finder_role: 'Student',
      finder_contact: 'Vinay Kumar (Student) · +91 9876543210',
      status: 'recovered',
      user_email: userEmail,
      claimant_name: 'Riya Kulkarni',
      claimant_phone: '+91 98490 55443',
      claimant_email: 'riya.k@bestiu.edu.in',
      claimant_role: 'Student',
      verified_at: hoursAgo(5),
      recovery_code: 'CLN-517284',
    },
    {
      id: lost1Id,
      created_at: hoursAgo(1.5),
      type: 'lost',
      title: 'Lost MacBook Pro 14" Space Gray',
      category: 'Electronics',
      description:
        'Left my 14-inch Space Gray MacBook Pro on the 2nd floor study pod in Central Library after compiler design lab. Has stickers on lid.',
      location: 'Central Library',
      image_url: 'http://localhost:5000/demo-images/macbook-pro.svg',
      ai_tags: ['laptop', 'macbook', 'space-gray', 'apple', 'library'],
      secret_clues: [],
      finder_contact: userEmail,
      status: 'active',
      user_email: userEmail,
    },
    {
      id: lost2Id,
      created_at: hoursAgo(3),
      type: 'lost',
      title: 'Missing AirPods Pro in Black Silicone Case',
      category: 'Electronics',
      description:
        'Dropped my AirPods Pro case near the Cafeteria coffee counter during lunch break. Has a small yellow keychain charm.',
      location: 'Cafeteria',
      image_url: 'http://localhost:5000/demo-images/airpods-pro.svg',
      ai_tags: ['earbuds', 'airpods', 'black-case', 'cafeteria', 'audio'],
      secret_clues: [],
      finder_contact: userEmail,
      status: 'active',
      user_email: userEmail,
    },
    {
      id: lost3Id,
      created_at: hoursAgo(7),
      type: 'lost',
      title: 'Lost Cobalt Blue Hydro Flask 32oz',
      category: 'Keys/Bottle',
      description:
        'Left my blue insulated water bottle near the Sports Arena court benches after practice.',
      location: 'Sports Arena',
      image_url: 'http://localhost:5000/demo-images/hydro-flask.svg',
      ai_tags: ['bottle', 'hydro-flask', 'blue', 'sports-arena'],
      secret_clues: [],
      finder_contact: userEmail,
      status: 'active',
      user_email: userEmail,
    },
  ];

  const verifications = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      created_at: hoursAgo(26),
      lost_item_id: null,
      found_item_id: recoveredId,
      match_score: 96,
      questions: [
        'What specific cable or accessory is stored inside the zippered mesh pocket of the headphone case?',
        'Describe the small decorative mark or sticker located on the inner headband hinge.',
      ],
      is_verified: true,
      recovery_code: 'CLN-849201',
      receipt_id: 'RCP-410829',
      mode: 'standard',
      tier: 'high_value',
      requires_spot_check: true,
      pass_status: 'DIGITAL PROOF VERIFIED — FINAL SPOT CHECK REQUIRED',
      confidence: 96,
      feedback: 'Exact match on both concealed visual signatures.',
      spot_instructions:
        'Because this is a high-value item (Laptop/Mobile/Watch/Audio), final handover requires a 30-second Live Spot Verification in front of the Finder/Identifier (unlock device password/PIN, match live serial, or show original ID/bill on spot).',
      finder_name: 'Officer Meera Nair',
      finder_phone: '+91 98490 22334',
      finder_role: 'Campus Security',
      finder_contact: 'Central Library Vault — Officer Meera Nair (+91 98490 22334)',
      pickup_location: 'BESTIU Campus — Central Library Helpdesk / Block-A Security & Verification Desk',
      claimant_name: 'Vinay Kumar',
      claimant_phone: '+91 9876543210',
      claimant_email: userEmail,
      claimant_role: 'Student',
      verified_at: hoursAgo(26),
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      created_at: hoursAgo(5),
      lost_item_id: null,
      found_item_id: finderAlertItemId,
      match_score: 94,
      questions: [
        'What colored tape or band is wrapped near the USB-C connector?',
        'What initials are marked on the wall-prong side of the brick?',
      ],
      is_verified: true,
      recovery_code: 'CLN-517284',
      receipt_id: 'RCP-728491',
      mode: 'standard',
      tier: 'high_value',
      requires_spot_check: true,
      pass_status: 'DIGITAL PROOF VERIFIED — FINAL SPOT CHECK REQUIRED',
      confidence: 94,
      feedback: 'Rightful owner confirmed both distinguishing marks.',
      spot_instructions:
        'Because this is a high-value item, final handover requires a 30-second Live Spot Verification in front of the Finder/Identifier.',
      finder_name: 'Vinay Kumar',
      finder_phone: '+91 9876543210',
      finder_role: 'Student',
      finder_contact: 'Vinay Kumar (Student) · +91 9876543210',
      pickup_location: 'BESTIU Campus — Tech Labs Helpdesk / Block-A Security & Verification Desk',
      claimant_name: 'Riya Kulkarni',
      claimant_phone: '+91 98490 55443',
      claimant_email: 'riya.k@bestiu.edu.in',
      claimant_role: 'Student',
      verified_at: hoursAgo(5),
    },
  ];

  return { items, verifications };
}

function ensureLocalStore() {
  const filePath = getStoreFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    const seed = buildDemoSeedData();
    fs.writeFileSync(filePath, JSON.stringify(seed, null, 2));
  }
  return filePath;
}

function readLocalStore() {
  const filePath = ensureLocalStore();
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    const seed = buildDemoSeedData();
    fs.writeFileSync(filePath, JSON.stringify(seed, null, 2));
    return seed;
  }
}

function writeLocalStore(data) {
  const filePath = ensureLocalStore();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

export async function listItems({ type, status, category, location } = {}) {
  try {
    const supabase = getSupabaseOrThrow();
    let query = supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false });
    if (type) query = query.eq('type', type);
    if (status) query = query.eq('status', status);
    if (category && category !== 'All') query = query.eq('category', category);
    if (location && location !== 'All Zones') query = query.eq('location', location);

    const { data, error } = await query;
    if (error) throw error;
    dbMode = 'supabase';
    lastDbError = null;
    return data || [];
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      return store.items
        .filter((item) => {
          if (type && item.type !== type) return false;
          if (status && item.status !== status) return false;
          if (category && category !== 'All' && item.category !== category) return false;
          if (location && location !== 'All Zones' && item.location !== location) return false;
          return true;
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    throw err;
  }
}

export async function getItemById(id) {
  try {
    const supabase = getSupabaseOrThrow();
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    dbMode = 'supabase';
    lastDbError = null;
    return data;
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      return store.items.find((i) => i.id === id) || null;
    }
    return null;
  }
}

export async function createItem(payload) {
  const pgItem = {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    type: payload.type || 'found',
    title: payload.title || 'Unidentified Campus Item',
    category: payload.category || 'Accessories',
    description: payload.description || '',
    location: payload.location || 'Block-A',
    image_url: payload.image_url || '',
    ai_tags: Array.isArray(payload.ai_tags) ? payload.ai_tags : [],
    secret_clues: Array.isArray(payload.secret_clues) ? payload.secret_clues : [],
    finder_contact:
      payload.finder_contact || 'Campus Security Desk - Block A (9876543210)',
    status: payload.status || 'active',
    user_email: payload.user_email || 'demo.judge@bestiu.edu.in',
  };

  const fullItem = {
    ...pgItem,
    finder_name: payload.finder_name || '',
    finder_phone: payload.finder_phone || '',
    finder_role: payload.finder_role || '',
    reporter_name: payload.reporter_name || '',
    reporter_phone: payload.reporter_phone || '',
    reporter_role: payload.reporter_role || '',
  };

  try {
    const supabase = getSupabaseOrThrow();
    const { data, error } = await supabase
      .from('items')
      .insert([pgItem])
      .select()
      .single();
    if (error) throw error;
    dbMode = 'supabase';
    lastDbError = null;
    return { ...fullItem, ...data };
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      store.items.unshift(fullItem);
      writeLocalStore(store);
      return fullItem;
    }
    throw err;
  }
}

export async function updateItemStatus(id, status, claimantInfo = null) {
  if (!id) return null;
  try {
    const supabase = getSupabaseOrThrow();
    const { data, error } = await supabase
      .from('items')
      .update({ status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    dbMode = 'supabase';
    lastDbError = null;
    return claimantInfo ? { ...data, ...claimantInfo } : data;
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      const idx = store.items.findIndex((i) => i.id === id);
      if (idx !== -1) {
        store.items[idx].status = status;
        if (claimantInfo) {
          Object.assign(store.items[idx], claimantInfo);
        }
        writeLocalStore(store);
        return store.items[idx];
      }
      return null;
    }
    throw err;
  }
}

export async function insertVerification(record) {
  const row = {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    lost_item_id: record.lost_item_id || null,
    found_item_id: record.found_item_id,
    match_score: Math.round(Number(record.match_score) || 0),
    questions: record.questions || [],
    is_verified: Boolean(record.is_verified),
  };

  try {
    const supabase = getSupabaseOrThrow();
    const { data, error } = await supabase
      .from('verifications')
      .insert([row])
      .select()
      .single();
    if (error) throw error;
    dbMode = 'supabase';
    lastDbError = null;
    return {
      ...data,
      recovery_code: record.recovery_code,
      receipt_id: record.receipt_id,
      mode: record.mode || 'standard',
      tier: record.tier || 'everyday',
      requires_spot_check: Boolean(record.requires_spot_check),
      pass_status: record.pass_status || 'APPROVED — READY FOR PICKUP',
      confidence: record.confidence,
      feedback: record.feedback,
      spot_instructions: record.spot_instructions,
      finder_name: record.finder_name || '',
      finder_phone: record.finder_phone || '',
      finder_role: record.finder_role || '',
      finder_contact: record.finder_contact,
      pickup_location: record.pickup_location,
      claimant_name: record.claimant_name || '',
      claimant_phone: record.claimant_phone || '',
      claimant_email: record.claimant_email || 'demo.judge@bestiu.edu.in',
      claimant_role: record.claimant_role || 'Student',
      verified_at: record.verified_at || new Date().toISOString(),
    };
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      const fullLocal = {
        ...row,
        recovery_code: record.recovery_code,
        receipt_id: record.receipt_id,
        mode: record.mode || 'standard',
        tier: record.tier || 'everyday',
        requires_spot_check: Boolean(record.requires_spot_check),
        pass_status: record.pass_status || 'APPROVED — READY FOR PICKUP',
        confidence: record.confidence,
        feedback: record.feedback,
        spot_instructions: record.spot_instructions,
        finder_name: record.finder_name || '',
        finder_phone: record.finder_phone || '',
        finder_role: record.finder_role || '',
        finder_contact: record.finder_contact,
        pickup_location: record.pickup_location,
        claimant_name: record.claimant_name || '',
        claimant_phone: record.claimant_phone || '',
        claimer_email: record.claimer_email || 'demo.judge@bestiu.edu.in',
        claimant_email: record.claimant_email || 'demo.judge@bestiu.edu.in',
        claimant_role: record.claimant_role || 'Student',
        verified_at: record.verified_at || new Date().toISOString(),
      };
      store.verifications.unshift(fullLocal);
      writeLocalStore(store);
      return fullLocal;
    }
    throw err;
  }
}

export async function listVerificationsWithItems() {
  try {
    const supabase = getSupabaseOrThrow();
    const { data: verifs, error } = await supabase
      .from('verifications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;

    const { data: items, error: itemsErr } = await supabase
      .from('items')
      .select('*');
    if (itemsErr) throw itemsErr;

    dbMode = 'supabase';
    lastDbError = null;

    const itemMap = new Map((items || []).map((i) => [i.id, i]));
    return (verifs || []).map((v) => {
      const foundItem = itemMap.get(v.found_item_id) || null;
      return {
        ...v,
        found_item: foundItem,
        recovery_code:
          v.recovery_code ||
          `CLN-${String(v.id || '').replace(/[^0-9]/g, '').padEnd(6, '7').slice(0, 6)}`,
        receipt_id:
          v.receipt_id ||
          `RCP-${String(v.id || '').replace(/[^0-9]/g, '').padEnd(6, '4').slice(0, 6)}`,
        mode: v.mode || 'standard',
      };
    });
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      const store = readLocalStore();
      const itemMap = new Map(store.items.map((i) => [i.id, i]));
      return store.verifications
        .map((v) => ({
          ...v,
          found_item: itemMap.get(v.found_item_id) || null,
          recovery_code:
            v.recovery_code ||
            `CLN-${String(v.id || '').replace(/[^0-9]/g, '').padEnd(6, '7').slice(0, 6)}`,
          receipt_id:
            v.receipt_id ||
            `RCP-${String(v.id || '').replace(/[^0-9]/g, '').padEnd(6, '4').slice(0, 6)}`,
          mode: v.mode || 'standard',
        }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    throw err;
  }
}

export async function resetAndSeedDemo(userEmail) {
  const seed = buildDemoSeedData(userEmail);
  try {
    const supabase = getSupabaseOrThrow();
    const { error: delV } = await supabase
      .from('verifications')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (delV) throw delV;

    const { error: delI } = await supabase
      .from('items')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (delI) throw delI;

    const cleanItems = seed.items.map(
      ({
        id,
        created_at,
        type,
        title,
        category,
        description,
        location,
        image_url,
        ai_tags,
        secret_clues,
        finder_contact,
        status,
        user_email,
      }) => ({
        id,
        created_at,
        type,
        title,
        category,
        description,
        location,
        image_url,
        ai_tags,
        secret_clues,
        finder_contact,
        status,
        user_email,
      })
    );
    const { error: insI } = await supabase.from('items').insert(cleanItems);
    if (insI) throw insI;

    const cleanVerifs = seed.verifications.map(
      ({ id, created_at, lost_item_id, found_item_id, match_score, questions, is_verified }) => ({
        id,
        created_at,
        lost_item_id,
        found_item_id,
        match_score,
        questions,
        is_verified,
      })
    );
    const { error: insV } = await supabase.from('verifications').insert(cleanVerifs);
    if (insV) throw insV;

    dbMode = 'supabase';
    lastDbError = null;
    return { mode: 'supabase', count: seed.items.length };
  } catch (err) {
    if (isFallbackError(err)) {
      dbMode = 'local-fallback';
      lastDbError = err.message;
      writeLocalStore(seed);
      return { mode: 'local-fallback', count: seed.items.length };
    }
    throw err;
  }
}
