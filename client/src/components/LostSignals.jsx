import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Radio,
  Cpu,
  MapPin,
  Clock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { formatTimeAgo, getCategoryFallbackImage } from '../lib/constants';

export default function LostSignals({
  items = [],
  searchQuery,
  selectedZone,
  onRunLostMatch,
  matchingLostId,
  matchResultsByLostId = {},
  onClaimMatchedItem,
  onOpenReport,
}) {
  const lostItems = useMemo(() => {
    return items.filter((item) => {
      if (item.type !== 'lost') return false;
      if (selectedZone !== 'All Zones' && item.location !== selectedZone) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const hit =
          item.title?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          item.location?.toLowerCase().includes(q) ||
          (item.ai_tags || []).some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, selectedZone, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-amber-400 mb-1">
            <Radio className="w-3.5 h-3.5" />
            Active Distress Beacons
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Lost Signals ({lostItems.length})
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Trigger Agent-02 Neural Auto-Match on any lost report to correlate against the Found Vault.
          </p>
        </div>

        <button
          onClick={() => onOpenReport('lost')}
          className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30 text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Broadcast Lost Signal
        </button>
      </div>

      {lostItems.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-white">No lost signals found</p>
          <p className="text-xs text-slate-400">
            Broadcast a lost item to activate Cluon&apos;s autonomous matching swarm.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {lostItems.map((lost, idx) => {
            const isMatching = matchingLostId === lost.id;
            const matches = matchResultsByLostId[lost.id];
            const isRecovered = lost.status === 'recovered';

            return (
              <motion.div
                key={lost.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="glass-card rounded-3xl p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                  <img
                    src={lost.image_url || getCategoryFallbackImage(lost.category)}
                    onError={(e) => {
                      e.currentTarget.src = getCategoryFallbackImage(lost.category);
                    }}
                    alt={lost.title}
                    className="w-full md:w-28 h-36 md:h-28 rounded-2xl object-cover border border-white/10 bg-[#070d1d] shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                          isRecovered
                            ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/40'
                            : 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                        }`}
                      >
                        {isRecovered ? 'SIGNAL RESOLVED' : `ACTIVE · ${lost.category}`}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {lost.location}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(lost.created_at)}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white">{lost.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {lost.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {(lost.ai_tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!isRecovered && (
                    <button
                      onClick={() => onRunLostMatch(lost)}
                      disabled={isMatching}
                      className="w-full md:w-auto px-4 py-3 rounded-2xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] font-bold text-xs flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(0,240,255,0.28)] hover:opacity-95 transition-opacity disabled:opacity-60 shrink-0"
                    >
                      <Cpu className={`w-4 h-4 ${isMatching ? 'animate-spin' : ''}`} />
                      {isMatching ? 'Scanning Vault...' : 'Run Neural Auto-Match'}
                    </button>
                  )}
                </div>

                {/* Live Neural Match Results */}
                <AnimatePresence>
                  {isMatching && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-4 rounded-2xl bg-[#00F0FF]/5 border border-[#00F0FF]/30 flex items-center gap-3 text-xs font-mono text-[#00F0FF]"
                    >
                      <Sparkles className="w-4 h-4 animate-pulse shrink-0" />
                      <span>
                        AGENT-02 [MATCHER]: Comparing semantic &amp; spatial embeddings against Found Vault...
                      </span>
                    </motion.div>
                  )}

                  {Array.isArray(matches) && !isMatching && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-3 border-t border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase tracking-wider text-[#00F0FF] flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                          Neural Match Results ({matches.length})
                        </span>
                      </div>

                      {matches.length === 0 ? (
                        <p className="text-xs text-slate-400 bg-white/[0.02] rounded-xl p-3 border border-white/5">
                          No Found Vault items exceeded the 45% confidence threshold yet. Cluon continues monitoring new scans.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          {matches.map((m) => (
                            <div
                              key={m.found_item_id}
                              className="p-4 rounded-2xl bg-[#071022]/90 border border-[#00F0FF]/35 flex flex-col justify-between gap-3"
                            >
                              <div className="flex items-start gap-3">
                                <img
                                  src={m.found_item?.image_url}
                                  alt={m.found_item?.title}
                                  className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                                />
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-sm font-bold text-white truncate">
                                      {m.found_item?.title}
                                    </h4>
                                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40 shrink-0">
                                      {m.match_score}% MATCH
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-300">{m.reason}</p>
                                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-[#00F0FF] to-[#10B981]"
                                      style={{ width: `${m.match_score}%` }}
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1">
                                <span className="text-[11px] font-mono text-slate-400">
                                  Zone: {m.found_item?.location}
                                </span>
                                <button
                                  onClick={() =>
                                    onClaimMatchedItem({
                                      foundItem: m.found_item,
                                      lostItem: lost,
                                      questions: m.questions,
                                      matchScore: m.match_score,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-[#00F0FF]/20 border border-[#00F0FF]/50 text-[#00F0FF] text-xs font-semibold hover:bg-[#00F0FF]/30 flex items-center gap-1"
                                >
                                  Verify &amp; Claim
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
