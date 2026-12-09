/**
 * @module utils/contextualMatcher
 * Deterministic spatial-temporal matching, hybrid confidence ranking, and role-aware guidance.
 */

const ADJACENT_ZONES = {
  'Block-A': ['Central Library', 'Tech Labs', 'Main Gate'],
  'Central Library': ['Block-A', 'Cafeteria'],
  Cafeteria: ['Central Library', 'Sports Arena'],
  'Tech Labs': ['Block-A', 'Sports Arena'],
  'Sports Arena': ['Cafeteria', 'Tech Labs', 'Main Gate'],
  'Main Gate': ['Block-A', 'Sports Arena'],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'lost', 'found', 'item',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

/**
 * Compute deterministic spatial, temporal, and attribute overlap signals between two items.
 * @param {object} queryItem
 * @param {object} candidate
 * @returns {{ score: number, zone_match: string, time_proximity: string, matched_keywords: string[] }}
 */
export function computeContextualSignals(queryItem, candidate) {
  let score = 0;

  // 1. Category alignment (up to 25 pts)
  if (queryItem?.category && candidate?.category) {
    if (queryItem.category.toLowerCase() === candidate.category.toLowerCase()) {
      score += 25;
    }
  }

  // 2. Spatial zone proximity (up to 20 pts)
  let zoneMatch = 'cross-campus';
  if (queryItem?.location && candidate?.location) {
    if (queryItem.location === candidate.location) {
      score += 20;
      zoneMatch = 'exact-zone';
    } else if ((ADJACENT_ZONES[queryItem.location] || []).includes(candidate.location)) {
      score += 10;
      zoneMatch = 'adjacent-zone';
    }
  }

  // 3. Temporal correlation (up to 15 pts)
  let timeProximity = 'archived';
  if (queryItem?.created_at && candidate?.created_at) {
    const diffHours =
      Math.abs(new Date(queryItem.created_at).getTime() - new Date(candidate.created_at).getTime()) /
      3600000;
    if (Number.isFinite(diffHours)) {
      if (diffHours <= 6) {
        score += 15;
        timeProximity = 'within-6h';
      } else if (diffHours <= 24) {
        score += 10;
        timeProximity = 'within-24h';
      } else if (diffHours <= 72) {
        score += 5;
        timeProximity = 'within-72h';
      }
    }
  } else {
    score += 8;
    timeProximity = 'recent-session';
  }

  // 4. Attribute & tag token overlap (up to 40 pts)
  const queryTokens = new Set([
    ...tokenize(queryItem?.title),
    ...tokenize(queryItem?.description),
    ...(Array.isArray(queryItem?.ai_tags) ? queryItem.ai_tags.map((t) => String(t).toLowerCase()) : []),
  ]);
  const candidateTokens = new Set([
    ...tokenize(candidate?.title),
    ...tokenize(candidate?.description),
    ...(Array.isArray(candidate?.ai_tags) ? candidate.ai_tags.map((t) => String(t).toLowerCase()) : []),
  ]);

  const matchedKeywords = [];
  for (const token of queryTokens) {
    if (candidateTokens.has(token)) {
      matchedKeywords.push(token);
    }
  }

  const unionSize = new Set([...queryTokens, ...candidateTokens]).size || 1;
  const overlapRatio = matchedKeywords.length / Math.min(queryTokens.size || 1, unionSize);
  score += Math.min(40, Math.round(overlapRatio * 40 + matchedKeywords.length * 4));

  return {
    score: Math.min(100, Math.max(0, score)),
    zone_match: zoneMatch,
    time_proximity: timeProximity,
    matched_keywords: matchedKeywords.slice(0, 6),
  };
}

/**
 * Blend AI semantic scores with deterministic contextual signals, or rank deterministically
 * if the AI array returned empty or missed high-signal items.
 */
export function blendMatchScores({ queryItem, candidates, aiMatches = [], idKey = 'found_item_id' }) {
  const aiMap = new Map(aiMatches.map((m) => [m[idKey], m]));

  return candidates
    .map((candidate) => {
      const signals = computeContextualSignals(queryItem, candidate);
      const aiEntry = aiMap.get(candidate.id);
      const aiScore = aiEntry ? Number(aiEntry.match_score) || 0 : 0;

      const combinedScore = aiEntry
        ? Math.min(100, Math.round(aiScore * 0.75 + signals.score * 0.25))
        : signals.score;

      const mergedTags = Array.from(
        new Set([
          ...(Array.isArray(aiEntry?.matched_tags) ? aiEntry.matched_tags : []),
          ...signals.matched_keywords,
        ])
      ).slice(0, 6);

      const fallbackReason =
        signals.zone_match === 'exact-zone'
          ? `Same campus zone (${candidate.location}) with matching ${candidate.category} attributes.`
          : `Matched on ${candidate.category} attributes (${mergedTags.slice(0, 3).join(', ') || 'context'}).`;

      return {
        candidate,
        aiEntry,
        match_score: combinedScore,
        reason: aiEntry?.reason || fallbackReason,
        matched_tags: mergedTags,
        context_signals: {
          zone_match: signals.zone_match,
          time_proximity: signals.time_proximity,
          contextual_score: signals.score,
        },
      };
    })
    .filter((entry) => entry.match_score >= 45)
    .sort((a, b) => b.match_score - a.match_score);
}

/**
 * Generate actionable, role-aware next-step guidance based on user role and item tier.
 * @param {{ role?: string, tier?: string, location?: string }} params
 * @returns {string}
 */
export function buildRoleAwareGuidance({ role = 'Student', tier = 'everyday', location = 'Block-A' }) {
  const lower = String(role || '').toLowerCase();
  const tierNote =
    tier === 'high_value'
      ? 'High-value asset protocol: complete a 30-second live device unlock/serial check on spot.'
      : 'Everyday item protocol: present your Recovery Pass QR at the desk.';

  if (lower.includes('security')) {
    return `Custodian Guidance (${role}): Log custody release at ${location} / Block-A Security Desk. ${tierNote}`;
  }
  if (lower.includes('faculty') || lower.includes('staff') || lower.includes('lab')) {
    return `Staff Handover Guidance (${role}): Coordinate via verified call or ${location} department desk. ${tierNote}`;
  }
  if (lower.includes('visitor')) {
    return `Visitor Guidance: Escorted pickup at Main Gate / Block-A Security Desk with photo ID. ${tierNote}`;
  }
  return `Student Guidance: Bring your BESTIU Campus ID to ${location} Helpdesk. ${tierNote}`;
}
