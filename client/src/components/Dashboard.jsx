import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Radio,
  TicketCheck,
  Zap,
  MapPin,
  Clock,
  Sparkles,
  ArrowUpRight,
  Cpu,
  Plus,
} from 'lucide-react';
import { CAMPUS_ZONES, formatTimeAgo, getCategoryFallbackImage } from '../lib/constants';
import FinderAlertBanner from './FinderAlertBanner';

export default function Dashboard({
  items = [],
  verifications = [],
  finderAlerts = [],
  selectedZone,
  onSelectZone,
  searchQuery,
  onClaimFoundItem,
  onRunLostMatch,
  onOpenReport,
  onNavigate,
}) {
  const zoneFiltered = useMemo(() => {
    return items.filter((item) => {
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

  const activeFound = zoneFiltered.filter((i) => i.type === 'found' && i.status === 'active');
  const openLost = zoneFiltered.filter((i) => i.type === 'lost' && i.status === 'active');
  const verifiedCount =
    verifications.filter((v) => v.is_verified).length ||
    items.filter((i) => i.status === 'recovered').length;

  const zoneCounts = useMemo(() => {
    const map = { 'All Zones': items.filter((i) => i.status === 'active').length };
    CAMPUS_ZONES.slice(1).forEach((z) => {
      map[z] = items.filter((i) => i.location === z && i.status === 'active').length;
    });
    return map;
  }, [items]);

  const kpis = [
    {
      label: 'Active Found Vault',
      value: activeFound.length,
      icon: Shield,
      accent: 'text-[#00F0FF]',
      border: 'border-[#00F0FF]/30',
      bg: 'bg-[#00F0FF]/10',
      sub: 'Optical signatures indexed',
    },
    {
      label: 'Open Lost Signals',
      value: openLost.length,
      icon: Radio,
      accent: 'text-amber-400',
      border: 'border-amber-400/30',
      bg: 'bg-amber-400/10',
      sub: 'Awaiting neural correlation',
    },
    {
      label: 'Verified Recoveries',
      value: verifiedCount,
      icon: TicketCheck,
      accent: 'text-[#10B981]',
      border: 'border-[#10B981]/30',
      bg: 'bg-[#10B981]/10',
      sub: 'Zero-knowledge passes issued',
    },
    {
      label: 'AI Match Latency',
      value: '1.2s',
      icon: Zap,
      accent: 'text-violet-400',
      border: 'border-violet-400/30',
      bg: 'bg-violet-400/10',
      sub: '3-Agent Swarm SLA',
    },
  ];

  return (
    <div className="space-y-6">
      <FinderAlertBanner alerts={finderAlerts} />

      {/* Hero Radar & Campus Zone Selector */}
      <div className="glass-card rounded-3xl p-5 md:p-6 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sweeping Radar SVG */}
          <div className="lg:col-span-4 flex items-center justify-center">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <svg viewBox="0 0 200 200" className="w-full h-full">
                <defs>
                  <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#00F0FF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle cx="100" cy="100" r="90" fill="rgba(0,240,255,0.03)" stroke="rgba(0,240,255,0.22)" strokeWidth="1" />
                <circle cx="100" cy="100" r="62" fill="none" stroke="rgba(0,240,255,0.16)" strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="100" cy="100" r="34" fill="none" stroke="rgba(16,185,129,0.25)" strokeWidth="1" />
                <line x1="100" y1="10" x2="100" y2="190" stroke="rgba(0,240,255,0.12)" strokeWidth="1" />
                <line x1="10" y1="100" x2="190" y2="100" stroke="rgba(0,240,255,0.12)" strokeWidth="1" />

                {/* Blips */}
                <circle cx="136" cy="64" r="4" fill="#00F0FF" />
                <circle cx="66" cy="72" r="3.5" fill="#10B981" />
                <circle cx="128" cy="138" r="3.5" fill="#F59E0B" />
                <circle cx="100" cy="100" r="5" fill="#00F0FF" />
              </svg>

              {/* Rotating Sweep Wedge */}
              <motion.div
                className="absolute inset-2 rounded-full pointer-events-none"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(0,240,255,0.34) 0deg, rgba(0,240,255,0.06) 45deg, transparent 70deg)',
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
              />

              <div className="absolute -bottom-1 px-2.5 py-0.5 rounded-full bg-[#050811]/90 border border-[#00F0FF]/35 text-[10px] font-mono text-[#00F0FF]">
                ZONE: {selectedZone.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Right Info & Campus Zone Selector Pills */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00F0FF]/12 border border-[#00F0FF]/30 text-[10px] font-mono text-[#00F0FF] uppercase tracking-widest mb-2">
                  <Sparkles className="w-3 h-3" />
                  Command Radar · Live Telemetry
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                  BESTIU Autonomous Recovery Grid
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenReport('lost')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-colors flex items-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" />
                  Broadcast Lost
                </button>
                <button
                  onClick={() => onOpenReport('found')}
                  className="px-3.5 py-2 rounded-xl bg-[#00F0FF]/15 border border-[#00F0FF]/40 text-[#00F0FF] text-xs font-semibold hover:bg-[#00F0FF]/25 transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Scan Found
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-300/90 max-w-2xl">
              Select a campus sector to isolate optical signatures and active lost signals. Agent-01 profiles every upload, Agent-02 cross-correlates matches, and Agent-03 verifies true owners.
            </p>

            {/* Campus Zone Selector Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {CAMPUS_ZONES.map((zone) => {
                const active = selectedZone === zone;
                return (
                  <button
                    key={zone}
                    onClick={() => onSelectZone(zone)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-2 transition-all border ${
                      active
                        ? 'bg-[#00F0FF]/20 text-[#00F0FF] border-[#00F0FF]/60 shadow-[0_0_16px_rgba(0,240,255,0.2)]'
                        : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{zone}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-[#00F0FF]/30 text-white' : 'bg-white/[0.06] text-slate-400'
                      }`}
                    >
                      {zoneCounts[zone] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Animated KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              whileHover={{ y: -3 }}
              className="glass-card glass-card-hover rounded-2xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </span>
                <div className={`w-9 h-9 rounded-xl ${kpi.bg} border ${kpi.border} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${kpi.accent}`} />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-white tracking-tight">
                {kpi.value}
              </div>
              <p className="text-xs text-slate-400 mt-1">{kpi.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Split Live Feed: Recent Found Detections & Urgent Lost Signals */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Found Detections */}
        <section className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#00F0FF]/15 border border-[#00F0FF]/35 flex items-center justify-center">
                <Shield className="w-4 h-4 text-[#00F0FF]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Recent Found Detections</h3>
                <p className="text-[11px] font-mono text-slate-400">
                  Protected by Zero-Knowledge Clues
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('FoundVault')}
              className="text-xs font-mono text-[#00F0FF] hover:underline flex items-center gap-1"
            >
              Open Vault <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {activeFound.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 border border-dashed border-white/10 rounded-2xl">
                No active found items match this zone or filter.
              </div>
            ) : (
              activeFound.slice(0, 4).map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-[#00F0FF]/45 transition-all flex flex-col sm:flex-row gap-3.5 items-start sm:items-center"
                >
                  <img
                    src={item.image_url || getCategoryFallbackImage(item.category)}
                    onError={(e) => {
                      e.currentTarget.src = getCategoryFallbackImage(item.category);
                    }}
                    alt={item.title}
                    className="w-full sm:w-20 h-28 sm:h-20 rounded-xl object-cover border border-white/10 bg-[#070d1d] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                        {item.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-white truncate">{item.title}</h4>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#10B981]" />
                      {item.location}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {(item.ai_tags || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => onClaimFoundItem(item)}
                    className="w-full sm:w-auto px-3 py-2 rounded-xl bg-[#00F0FF]/15 border border-[#00F0FF]/45 text-[#00F0FF] text-xs font-semibold hover:bg-[#00F0FF]/25 transition-colors shrink-0"
                  >
                    Claim &amp; Verify
                  </button>
                </motion.div>
              ))
            )}
          </div>
        </section>

        {/* Urgent Lost Signals */}
        <section className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
                <Radio className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Urgent Lost Signals</h3>
                <p className="text-[11px] font-mono text-slate-400">
                  Instant Neural Cross-Matching Ready
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('LostSignals')}
              className="text-xs font-mono text-amber-300 hover:underline flex items-center gap-1"
            >
              All Signals <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {openLost.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 border border-dashed border-white/10 rounded-2xl">
                No active lost signals in this campus zone.
              </div>
            ) : (
              openLost.slice(0, 4).map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-amber-400/45 transition-all flex flex-col sm:flex-row gap-3.5 items-start sm:items-center"
                >
                  <img
                    src={item.image_url || getCategoryFallbackImage(item.category)}
                    onError={(e) => {
                      e.currentTarget.src = getCategoryFallbackImage(item.category);
                    }}
                    alt={item.title}
                    className="w-full sm:w-20 h-28 sm:h-20 rounded-xl object-cover border border-white/10 bg-[#070d1d] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                        LOST SIGNAL · {item.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-white truncate">{item.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-1">{item.description}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      Last seen: {item.location}
                    </p>
                  </div>
                  <button
                    onClick={() => onRunLostMatch(item)}
                    className="w-full sm:w-auto px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-[#00F0FF]/20 border border-[#00F0FF]/45 text-[#00F0FF] text-xs font-semibold hover:from-amber-500/30 hover:to-[#00F0FF]/30 transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Neural Match
                  </button>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
