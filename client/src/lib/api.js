import { supabase } from './supabase';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function getHealth() {
  return apiFetch('/health');
}

export async function fetchItems(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v !== 'All' && v !== 'All Zones') qs.set(k, v);
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch(`/api/items${suffix}`);
}

export async function createItemRecord(payload) {
  return apiFetch('/api/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchVerifications() {
  return apiFetch('/api/verifications');
}

export async function seedDemoData(userEmail) {
  return apiFetch('/api/seed-demo', {
    method: 'POST',
    body: JSON.stringify({ userEmail }),
  });
}

export async function analyzeItemImage(imageUrl, type = 'found') {
  return apiFetch('/api/analyze-item', {
    method: 'POST',
    body: JSON.stringify({ imageUrl, type }),
  });
}

export async function matchLostItem(lostItem) {
  return apiFetch('/api/match-items', {
    method: 'POST',
    body: JSON.stringify({ lostItem }),
  });
}

export async function matchLostForFound(foundItem) {
  return apiFetch('/api/match-lost-for-found', {
    method: 'POST',
    body: JSON.stringify({ foundItem }),
  });
}

export async function connectOwnerHandover(payload) {
  return apiFetch('/api/handover-connect', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateQuestions(foundItemId) {
  return apiFetch('/api/generate-questions', {
    method: 'POST',
    body: JSON.stringify({ foundItemId }),
  });
}

export async function verifyOwnership(payload) {
  return apiFetch('/api/verify-ownership', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyWithPhoto(payload) {
  return apiFetch('/api/verify-with-photo', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyDocumentProof(payload) {
  return apiFetch('/api/verify-document-proof', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function visualSearchItems(imageUrl) {
  return apiFetch('/api/visual-search', {
    method: 'POST',
    body: JSON.stringify({ imageUrl }),
  });
}

export async function uploadImageToStorage(file) {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `uploads/${safeName}`;

  try {
    const { data, error } = await supabase.storage
      .from('cluon-images')
      .upload(path, file, { cacheControl: '3600', upsert: true });

    if (error) throw error;

    const { data: pub } = supabase.storage
      .from('cluon-images')
      .getPublicUrl(data.path);

    if (pub?.publicUrl) {
      return { url: pub.publicUrl, storage: 'supabase-storage' };
    }
  } catch {
    // Graceful inline DataURL compression fallback when Storage bucket is unavailable
  }

  // Fallback to compressed base64 DataURL if storage upload fails (kept under 1mb JSON limit)
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      if (raw.length <= 700_000 || typeof document === 'undefined') {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width || 900, img.height || 900));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw.slice(0, 700_000));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return { url: dataUrl, storage: 'inline-data-url' };
}
