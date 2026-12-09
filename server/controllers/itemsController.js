/**
 * @module controllers/itemsController
 * Handlers for item listing, creation, demo seeding, vision analysis, and matching.
 */

import { normalizeCategory, sanitizeFoundItem } from '../utils/itemHelpers.js';
import { blendMatchScores } from '../utils/contextualMatcher.js';

export function createItemsController({ store, aiService }) {
  return {
    async listItemsHandler(req, res, next) {
      try {
        const { type, status, category, location } = req.query;
        const items = await store.listItems({ type, status, category, location });
        const sanitized = items.map((item) =>
          item.type === 'found' && item.status !== 'recovered'
            ? sanitizeFoundItem(item)
            : item
        );
        return res.json({ items: sanitized, ...store.getDbStatus() });
      } catch (err) {
        return next(err);
      }
    },

    async createItemHandler(req, res, next) {
      try {
        const payload = {
          ...req.body,
          category: normalizeCategory(req.body?.category),
        };
        const item = await store.createItem(payload);
        return res.status(201).json({
          item: item.type === 'found' ? sanitizeFoundItem(item) : item,
          ...store.getDbStatus(),
        });
      } catch (err) {
        return next(err);
      }
    },

    async seedDemoHandler(req, res, next) {
      try {
        const result = await store.resetAndSeedDemo(req.body?.userEmail);
        return res.json({ ok: true, ...result, ...store.getDbStatus() });
      } catch (err) {
        return next(err);
      }
    },

    async analyzeItemHandler(req, res, next) {
      try {
        const { imageUrl, type = 'found' } = req.body;
        const result = await aiService.analyzeItemImageWithAi(imageUrl, type);
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },

    async matchItemsHandler(req, res, next) {
      try {
        const { lostItem } = req.body || {};
        if (!lostItem) {
          return res.status(400).json({ error: 'lostItem is required' });
        }

        const foundItems = await store.listItems({ type: 'found', status: 'active' });
        if (!foundItems.length) {
          return res.json({ matches: [] });
        }

        let rawMatches = [];
        try {
          rawMatches = await aiService.matchItemsWithAi(lostItem, foundItems);
        } catch {
          rawMatches = [];
        }

        const blended = blendMatchScores({
          queryItem: lostItem,
          candidates: foundItems,
          aiMatches: rawMatches,
          idKey: 'found_item_id',
        });

        const matches = blended.map((entry) => ({
          found_item_id: entry.candidate.id,
          match_score: entry.match_score,
          reason: entry.reason,
          matched_tags: entry.matched_tags,
          context_signals: entry.context_signals,
          questions:
            Array.isArray(entry.aiEntry?.questions) && entry.aiEntry.questions.length >= 2
              ? entry.aiEntry.questions.slice(0, 2)
              : [
                  'Describe any distinctive stickers, scratches, or markings on this item.',
                  'What specific accessory, charm, or inner detail belongs with this item?',
                ],
          found_item: sanitizeFoundItem(entry.candidate),
        }));

        return res.json({ matches });
      } catch (err) {
        return next(err);
      }
    },

    async matchLostForFoundHandler(req, res, next) {
      try {
        const { foundItem } = req.body || {};
        if (!foundItem) {
          return res.status(400).json({ error: 'foundItem is required' });
        }

        const lostItems = await store.listItems({ type: 'lost', status: 'active' });
        if (!lostItems.length) {
          return res.json({ matches: [] });
        }

        let rawMatches = [];
        try {
          rawMatches = await aiService.matchLostForFoundWithAi(foundItem, lostItems);
        } catch {
          rawMatches = [];
        }

        const blended = blendMatchScores({
          queryItem: foundItem,
          candidates: lostItems,
          aiMatches: rawMatches,
          idKey: 'lost_item_id',
        });

        const matches = blended.map((entry) => ({
          lost_item_id: entry.candidate.id,
          match_score: entry.match_score,
          reason: entry.reason,
          matched_tags: entry.matched_tags,
          context_signals: entry.context_signals,
          lost_item: entry.candidate,
        }));

        return res.json({ matches });
      } catch (err) {
        return next(err);
      }
    },

    async visualSearchHandler(req, res, next) {
      try {
        const { imageUrl } = req.body;
        const activeItems = await store.listItems({ status: 'active' });
        if (!activeItems.length) {
          return res.json({ detected_query: 'Visual Query', matches: [] });
        }

        const { detected_query, matches: rawMatches } = await aiService.visualSearchWithAi(
          imageUrl,
          activeItems
        );
        const itemMap = new Map(activeItems.map((i) => [i.id, i]));

        const matches = rawMatches
          .filter((m) => Number(m.match_score) >= 45 && itemMap.has(m.item_id))
          .sort((a, b) => Number(b.match_score) - Number(a.match_score))
          .map((m) => {
            const rawItem = itemMap.get(m.item_id);
            return {
              item_id: m.item_id,
              match_score: Math.min(100, Math.max(45, Math.round(Number(m.match_score)))),
              reason: m.reason || 'Strong visual & category match.',
              matched_tags: Array.isArray(m.matched_tags) ? m.matched_tags : [],
              item: rawItem.type === 'found' ? sanitizeFoundItem(rawItem) : rawItem,
            };
          });

        return res.json({ detected_query, matches });
      } catch (err) {
        return next(err);
      }
    },
  };
}
