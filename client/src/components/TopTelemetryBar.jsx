import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Bell,
  Activity,
  CheckCircle2,
  Sparkles,
  X,
  Camera,
  Upload,
  MapPin,
  Cpu,
  ArrowRight,
  Image as ImageIcon,
} from 'lucide-react';
import {
  TICKER_MESSAGES,
  formatTimeAgo,
  getCategoryFallbackImage,
  playLaserBeep,
} from '../lib/constants';
import { uploadImageToStorage, visualSearchItems } from '../lib/api';
import CluonLogo from './CluonLogo';

const VISUAL_SAMPLE_QUERIES = [
  { label: 'MacBook Pro', url: 'http://localhost:5000/demo-images/macbook-pro.svg' },
  { label: 'AirPods Case', url: 'http://localhost:5000/demo-images/airpods-pro.svg' },
  { label: 'Hydro Flask', url: 'http://localhost:5000/demo-images/hydro-flask.svg' },
];

export default function TopTelemetryBar({
  searchQuery,
  onSearchChange,
  items = [],
  onSelectSuggestion,
  onOpenReport,
  notifications = [],
  onNavigate,
  dbMode,
  laserFxEnabled = true,
  addToast,
}) {
  const [bellOpen, setBellOpen] = useState(false);
  const [textFocused, setTextFocused] = useState(false);
  const [visualOpen, setVisualOpen] = useState(false);
  const [visualPreview, setVisualPreview] = useState('');
  const [visualScanning, setVisualScanning] = useState(false);
  const [visualQueryLabel, setVisualQueryLabel] = useState('');
  const [visualMatches, setVisualMatches] = useState(null);

  const bellRef = useRef(null);
  const searchWrapRef = useRef(null);
  const visualFileRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setTextFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter((item) => {
        return (
          item.title?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.location?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          (item.ai_tags || []).some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 7);
  }, [items, searchQuery]);

  const executeVisualSearch = async (url) => {
    setVisualPreview(url);
    setVisualScanning(true);
    setVisualMatches(null);
    playLaserBeep(laserFxEnabled);
    try {
      const res = await visualSearchItems(url);
      setVisualQueryLabel(res.detected_query || 'Visual Query');
      setVisualMatches(res.matches || []);
      addToast?.({
        type: 'ai',
        title: 'Visual Search Complete',
        message: `Found ${(res.matches || []).length} visual match(es) across Lost & Found.`,
      });
    } catch (err) {
      addToast?.({
        type: 'error',
        title: 'Visual Search Failed',
        message: err.message,
      });
    } finally {
      setVisualScanning(false);
    }
  };

  const handleVisualFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      addToast?.({
        type: 'error',
        title: 'Invalid File',
        message: 'Select a valid image (PNG, JPG, WebP) for visual search.',
      });
      return;
    }
    setVisualScanning(true);
    try {
      const { url } = await uploadImageToStorage(file);
      await executeVisualSearch(url);
    } catch (err) {
      setVisualScanning(false);
      addToast?.({ type: 'error', title: 'Upload Error', message: err.message });
    }
  };

  const unreadCount = notifications.length;

  return (
    <header className="sticky top-0 z-30 backdrop-blur-2xl bg-[#050811]/85 border-b border-white/10">
      {/* Live Neural Activity Ticker */}
      <div className="border-b border-white/5 bg-[#070d1d]/90 py-1.5 px-4 overflow-hidden flex items-center gap-3">
        <div className="flex items-center gap-1.5 shrink-0 px-2 py-0.5 rounded bg-[#00F0FF]/15 border border-[#00F0FF]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-ping" />
          <span className="text-[10px] font-mono font-semibold text-[#00F0FF] tracking-wider">
            NEURAL STREAM
          </span>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <div className="animate-ticker text-[11px] font-mono text-slate-300/90">
            {[...TICKER_MESSAGES, ...TICKER_MESSAGES].map((msg, i) => (
              <span key={i} className="inline-flex items-center gap-2 mx-6">
                <Activity className="w-3 h-3 text-[#10B981]" />
                <span>{msg}</span>
              </span>
            ))}
          </div>
        </div>

        <span
          className={`hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 ${
            dbMode === 'supabase'
              ? 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          }`}
          title={
            dbMode === 'supabase'
              ? 'Connected to live Supabase Postgres'
              : 'Running on Local Neural Store Fallback'
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              dbMode === 'supabase' ? 'bg-[#10B981]' : 'bg-amber-400'
            }`}
          />
          {dbMode === 'supabase' ? 'SUPABASE LIVE' : 'NEURAL CACHE'}
        </span>
      </div>

      {/* Main Header Controls */}
      <div className="px-4 md:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <CluonLogo size={28} showText={false} />
        </div>

        {/* Smart Multimodal Search Bar (Text Autocomplete + Visual Photo Search) */}
        <div className="relative flex-1 max-w-2xl" ref={searchWrapRef}>
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search lost and found items, tags, or campus locations"
              value={searchQuery}
              onFocus={() => setTextFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setTextFocused(true);
              }}
              placeholder="Search items, tags, locations — or tap camera for visual photo search..."
              className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60 focus:bg-white/[0.06] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-12 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Glowing Visual Photo Search Button */}
            <button
              type="button"
              aria-expanded={visualOpen}
              onClick={() => {
                setVisualOpen((v) => !v);
                setTextFocused(false);
              }}
              title="Visual Photo Search"
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg border transition-all flex items-center gap-1 ${
                visualOpen
                  ? 'bg-[#00F0FF] text-[#050811] border-[#00F0FF] shadow-[0_0_16px_rgba(0,240,255,0.6)]'
                  : 'bg-[#00F0FF]/15 text-[#00F0FF] border-[#00F0FF]/40 hover:bg-[#00F0FF]/25 shadow-[0_0_12px_rgba(0,240,255,0.22)]'
              }`}
              aria-label="Visual Photo Search"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Live Text Autocomplete Dropdown */}
          <AnimatePresence>
            {textFocused && searchQuery.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute left-0 right-0 mt-2 glass-card rounded-2xl bg-[#070d1e]/95 border border-[#00F0FF]/35 p-2 z-50 shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
              >
                <div className="px-2.5 py-1.5 border-b border-white/10 flex items-center justify-between text-[10px] font-mono text-[#00F0FF] uppercase">
                  <span>Live Suggestions ({suggestions.length})</span>
                  <span className="text-slate-400">Click to inspect / claim</span>
                </div>

                {suggestions.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No matching items for &ldquo;{searchQuery}&rdquo;. Try Visual Photo Search with the camera icon!
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/5 mt-1">
                    {suggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTextFocused(false);
                          onSelectSuggestion?.(item);
                        }}
                        className="w-full p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors flex items-center gap-3 text-left"
                      >
                        <img
                          src={item.image_url || getCategoryFallbackImage(item.category)}
                          onError={(e) => {
                            e.currentTarget.src = getCategoryFallbackImage(item.category);
                          }}
                          alt={item.title}
                          className="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0 bg-[#050811]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${
                                item.type === 'found'
                                  ? 'bg-[#00F0FF]/15 text-[#00F0FF] border-[#00F0FF]/35'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                              }`}
                            >
                              {item.type === 'found' ? 'FOUND' : 'LOST'}
                            </span>
                            <span className="text-xs font-semibold text-white truncate">
                              {item.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#10B981]" />
                              {item.location}
                            </span>
                            <span>·</span>
                            <span>{item.category}</span>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#00F0FF] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Visual Photo Search Popover Panel */}
          <AnimatePresence>
            {visualOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                className="absolute left-0 right-0 mt-2 glass-card rounded-2xl bg-[#070d1e]/95 border border-[#00F0FF]/45 p-4 z-50 shadow-[0_20px_60px_rgba(0,0,0,0.75)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase text-[#00F0FF]">
                    <Camera className="w-4 h-4" />
                    <span>Visual Photo Search (Gemini Vision)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVisualOpen(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <input
                  ref={visualFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleVisualFile(f);
                  }}
                />

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleVisualFile(f);
                  }}
                  onClick={() => visualFileRef.current?.click()}
                  className="relative rounded-xl border border-dashed border-[#00F0FF]/45 bg-white/[0.03] hover:bg-[#00F0FF]/5 p-4 text-center cursor-pointer overflow-hidden"
                >
                  {visualPreview ? (
                    <div className="relative h-28 flex items-center justify-center">
                      <img
                        src={visualPreview}
                        alt="Visual query"
                        className="h-full rounded-lg object-contain"
                      />
                      {visualScanning && (
                        <>
                          <motion.div
                            className="absolute inset-x-0 h-0.5 bg-[#00F0FF] shadow-[0_0_16px_4px_rgba(0,240,255,0.9)]"
                            initial={{ top: '0%' }}
                            animate={{ top: ['0%', '95%', '0%'] }}
                            transition={{ duration: 1.4, repeat: Infinity }}
                          />
                          <div className="absolute inset-0 bg-[#050811]/60 flex items-center justify-center">
                            <span className="text-[11px] font-mono text-[#00F0FF] flex items-center gap-1.5">
                              <Cpu className="w-3.5 h-3.5 animate-spin" />
                              SCANNING LOST &amp; FOUND VAULTS...
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-5 h-5 text-[#00F0FF] mx-auto" />
                      <p className="text-xs font-semibold text-white">
                        Drop or click to upload item photo
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Compares against all active Lost &amp; Found items in real time
                      </p>
                    </div>
                  )}
                </div>

                {/* Quick Demo Photo Samples */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3 h-3" /> Quick Visual Test:
                  </span>
                  {VISUAL_SAMPLE_QUERIES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => executeVisualSearch(s.url)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 text-cyan-200 hover:border-[#00F0FF]/50"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Instant Visual Match Results */}
                {visualMatches !== null && !visualScanning && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#10B981] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        {visualMatches.length > 0
                          ? `Instant Visual Match Found! (${visualMatches.length})`
                          : 'No visual matches >= 45% yet'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Query: {visualQueryLabel}
                      </span>
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-2">
                      {visualMatches.map((m) => (
                        <button
                          key={m.item_id}
                          type="button"
                          onClick={() => {
                            setVisualOpen(false);
                            onSelectSuggestion?.(m.item);
                          }}
                          className="w-full p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-[#00F0FF]/30 flex items-center gap-3 text-left transition-colors"
                        >
                          <img
                            src={
                              m.item?.image_url ||
                              getCategoryFallbackImage(m.item?.category)
                            }
                            onError={(e) => {
                              e.currentTarget.src = getCategoryFallbackImage(
                                m.item?.category
                              );
                            }}
                            alt={m.item?.title}
                            className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                    m.item?.type === 'found'
                                      ? 'bg-[#00F0FF]/20 text-[#00F0FF]'
                                      : 'bg-amber-500/20 text-amber-300'
                                  }`}
                                >
                                  {m.item?.type?.toUpperCase()}
                                </span>
                                <span className="text-xs font-bold text-white truncate">
                                  {m.item?.title}
                                </span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-[#10B981] shrink-0">
                                {m.match_score}%
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">
                              {m.reason}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Actions: Report CTA & Notification Bell */}
        <div className="flex items-center gap-2.5">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onOpenReport('found')}
            className="px-3.5 md:px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] font-semibold text-xs md:text-sm flex items-center gap-1.5 shadow-[0_0_24px_rgba(0,240,255,0.35)] hover:shadow-[0_0_32px_rgba(0,240,255,0.55)] transition-shadow"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Report Item</span>
            <span className="sm:hidden">Report</span>
          </motion.button>

          {/* Notification Bell Dropdown */}
          <div className="relative" ref={bellRef}>
            <button
              type="button"
              aria-expanded={bellOpen}
              onClick={() => setBellOpen((o) => !o)}
              className="relative p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-slate-300 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#00F0FF] text-[#050811] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  className="absolute right-0 mt-2 w-80 glass-card rounded-2xl p-3 z-50 bg-[#080e1e]/95 border border-white/15"
                >
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-white/10 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#00F0FF] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Neural Alerts
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {unreadCount} events
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        No recent alerts. Neural swarm is monitoring.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setBellOpen(false);
                            onNavigate(n.targetTab || 'Recoveries');
                          }}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-white/[0.05] transition-colors flex items-start gap-2.5"
                        >
                          <CheckCircle2
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              n.type === 'recovery' ? 'text-[#10B981]' : 'text-[#00F0FF]'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-white truncate">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-400 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="text-[10px] font-mono text-slate-500 mt-1">
                              {formatTimeAgo(n.time)}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
