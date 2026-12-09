import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContextualSignals,
  blendMatchScores,
  buildRoleAwareGuidance,
} from '../utils/contextualMatcher.js';

describe('contextualMatcher utility', () => {
  it('scores exact zone and recent timestamps higher than adjacent or cross-campus items', () => {
    const now = Date.now();
    const query = {
      title: 'Space Gray MacBook Pro 14',
      category: 'Electronics',
      location: 'Block-A',
      description: 'Space gray MacBook laptop left near desk',
      ai_tags: ['macbook', 'laptop', 'space-gray'],
      created_at: new Date(now).toISOString(),
    };

    const exactZoneRecent = {
      id: 'exact-1',
      title: 'MacBook Pro 14 laptop',
      category: 'Electronics',
      location: 'Block-A',
      description: 'Found space gray MacBook laptop',
      ai_tags: ['macbook', 'laptop'],
      created_at: new Date(now - 2 * 3600000).toISOString(),
    };

    const adjacentOlder = {
      id: 'adj-1',
      title: 'MacBook Pro 14 laptop',
      category: 'Electronics',
      location: 'Central Library',
      description: 'Found space gray MacBook laptop',
      ai_tags: ['macbook', 'laptop'],
      created_at: new Date(now - 48 * 3600000).toISOString(),
    };

    const crossCampusArchived = {
      id: 'cross-1',
      title: 'MacBook Pro 14 laptop',
      category: 'Electronics',
      location: 'Cafeteria',
      description: 'Found space gray MacBook laptop',
      ai_tags: ['macbook', 'laptop'],
      created_at: new Date(now - 10 * 24 * 3600000).toISOString(),
    };

    const sExact = computeContextualSignals(query, exactZoneRecent);
    const sAdj = computeContextualSignals(query, adjacentOlder);
    const sCross = computeContextualSignals(query, crossCampusArchived);

    assert.equal(sExact.zone_match, 'exact-zone');
    assert.equal(sExact.time_proximity, 'within-6h');
    assert.equal(sAdj.zone_match, 'adjacent-zone');
    assert.equal(sAdj.time_proximity, 'within-72h');
    assert.equal(sCross.zone_match, 'cross-campus');
    assert.equal(sCross.time_proximity, 'archived');

    assert.ok(sExact.score > sAdj.score);
    assert.ok(sAdj.score > sCross.score);
  });

  it('blends AI scores with contextual signals and falls back deterministically when AI is empty', () => {
    const query = {
      title: 'Hydro Flask Blue Bottle',
      category: 'Keys/Bottle',
      location: 'Central Library',
      description: 'Blue insulated water bottle with hackathon sticker',
      ai_tags: ['bottle', 'blue', 'hydro-flask'],
      created_at: new Date().toISOString(),
    };

    const strongCandidate = {
      id: 'c-1',
      title: 'Blue Hydro Flask Water Bottle',
      category: 'Keys/Bottle',
      location: 'Central Library',
      description: 'Blue water bottle left at table',
      ai_tags: ['bottle', 'blue'],
      created_at: new Date().toISOString(),
    };

    const weakCandidate = {
      id: 'c-2',
      title: 'Red Umbrella',
      category: 'Accessories',
      location: 'Sports Arena',
      description: 'Foldable umbrella',
      ai_tags: ['umbrella'],
      created_at: new Date(Date.now() - 20 * 24 * 3600000).toISOString(),
    };

    const fallbackResults = blendMatchScores({
      queryItem: query,
      candidates: [weakCandidate, strongCandidate],
      aiMatches: [],
      idKey: 'found_item_id',
    });

    assert.equal(fallbackResults.length, 1);
    assert.equal(fallbackResults[0].candidate.id, 'c-1');
    assert.ok(fallbackResults[0].match_score >= 45);
    assert.equal(fallbackResults[0].context_signals.zone_match, 'exact-zone');

    const blendedResults = blendMatchScores({
      queryItem: query,
      candidates: [strongCandidate],
      aiMatches: [
        {
          found_item_id: 'c-1',
          match_score: 92,
          reason: 'Exact match on bottle model.',
          matched_tags: ['hydro-flask'],
        },
      ],
      idKey: 'found_item_id',
    });

    assert.equal(blendedResults.length, 1);
    assert.equal(blendedResults[0].reason, 'Exact match on bottle model.');
    assert.ok(blendedResults[0].matched_tags.includes('hydro-flask'));
  });

  it('builds tailored role-aware guidance across campus roles and asset tiers', () => {
    const secHigh = buildRoleAwareGuidance({
      role: 'Campus Security',
      tier: 'high_value',
      location: 'Tech Labs',
    });
    assert.match(secHigh, /Custodian Guidance/i);
    assert.match(secHigh, /30-second live device unlock/i);

    const staffEveryday = buildRoleAwareGuidance({
      role: 'Faculty / Staff',
      tier: 'everyday',
      location: 'Block-A',
    });
    assert.match(staffEveryday, /Staff Handover Guidance/i);
    assert.match(staffEveryday, /Recovery Pass QR/i);

    const visitor = buildRoleAwareGuidance({
      role: 'Visitor',
      tier: 'high_value',
      location: 'Main Gate',
    });
    assert.match(visitor, /Visitor Guidance/i);

    const student = buildRoleAwareGuidance({
      role: 'Student',
      tier: 'everyday',
      location: 'Central Library',
    });
    assert.match(student, /Student Guidance/i);
  });
});
