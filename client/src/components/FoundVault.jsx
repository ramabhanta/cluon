import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  MapPin,
  Clock,
  Lock,
  CheckCircle2,
  Filter,
  Sparkles,
  Phone,
} from 'lucide-react';
import {
  ITEM_CATEGORIES,
  CAMPUS_ZONES,
  formatTimeAgo,
  getCategoryFallbackImage,
  extractPhoneNumber,
} from '../lib/constants';
import FinderAlertBanner from './FinderAlertBanner';

export default function FoundVault({
  items = [],
  finderAlerts = [],
  userEmail,
  searchQuery,
  selectedZone,
  onSelectZone,
  onClaimFoundItem,
  loadingItemId,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('active'); // 'active' | 'recovered' | 'all'

  const foundItems = useMemo(() => {
    return items.filter((item) => {
      if (item.type !== 'found') return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedZone !== 'All Zones' && item.location !== selectedZone) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const hit =
          item.title?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          item.location?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          (item.ai_tags || []).some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, statusFilter, selectedCategory, selectedZone, searchQuery]);

  return (
    <div className="space-y-6">
      <FinderAlertBanner alerts={finderAlerts} compact />

      {/* Header & Filters */}
      <div className="glass-card rounded-3xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#00F0FF] mb-1">
              <Shield className="w-3.5 h-3.5" />
              Zero-Knowledge Custody Vault
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Found Vault ({foundItems.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="inline-flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
              {[
                { id: 'active', label: 'Active' },
                { id: 'recovered', label: 'Recovered' },
                { id: 'all', label: 'All' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                    statusFilter === st.id
                      ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Campus Zone Dropdown */}
            <div className="relative">
              <select
                value={selectedZone}
                onChange={(e) => onSelectZone(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#0a1122] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-[#00F0FF]/60"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
          {ITEM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                  active
                    ? 'bg-[#00F0FF]/20 text-[#00F0FF] border-[#00F0FF]/55 shadow-[0_0_16px_rgba(0,240,255,0.18)]'
                    : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Item Grid */}
      {foundItems.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-white">No matching found items</p>
          <p className="text-xs text-slate-400">
            Try switching the category, zone, or status filter above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {foundItems.map((item, idx) => {
            const isRecovered = item.status === 'recovered';
            const isLoading = loadingItemId === item.id;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                whileHover={{ y: -4 }}
                className="glass-card glass-card-hover rounded-3xl overflow-hidden flex flex-col"
              >
                {/* Photo Header */}
                <div className="relative h-48 bg-[#070d1d] overflow-hidden">
                  <img
                    src={item.image_url || getCategoryFallbackImage(item.category)}
                    onError={(e) => {
                      e.currentTarget.src = getCategoryFallbackImage(item.category);
                    }}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-[#050811]/85 text-[#00F0FF] border border-[#00F0FF]/40 backdrop-blur-md">
                      {item.category}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    {isRecovered ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-[#10B981]/25 text-[#10B981] border border-[#10B981]/50 backdrop-blur-md">
                        <CheckCircle2 className="w-3 h-3" />
                        Recovered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-[#050811]/85 text-emerald-300 border border-emerald-400/35 backdrop-blur-md">
                        <Lock className="w-3 h-3" />
                        Clue-Locked
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
                        {item.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(item.ai_tags || []).slice(0, 5).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/[0.05] text-cyan-200/80 border border-white/5"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isRecovered ? (
                    item.user_email === userEmail && item.claimant_name ? (
                      <div className="p-3 rounded-xl bg-[#10B981]/12 border border-[#10B981]/40 space-y-2">
                        <p className="text-[11px] text-emerald-100 leading-snug">
                          Owner verified: <strong>{item.claimant_name}</strong> ({item.claimant_role || 'Student'})
                        </p>
                        <a
                          href={`tel:${extractPhoneNumber(item.claimant_phone)}`}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call Verified Owner
                        </a>
                      </div>
                    ) : (
                      <div className="w-full py-2.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 text-[#10B981] text-xs font-mono text-center">
                        RETURNED TO VERIFIED OWNER
                      </div>
                    )
                  ) : (
                    <button
                      onClick={() => onClaimFoundItem(item)}
                      disabled={isLoading}
                      className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF]/20 to-[#10B981]/20 border border-[#00F0FF]/55 text-[#00F0FF] hover:from-[#00F0FF]/30 hover:to-[#10B981]/30 text-xs font-semibold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,240,255,0.16)] transition-all disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isLoading
                        ? 'Agent-03 Generating Clues...'
                        : 'Claim & Verify Ownership'}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
