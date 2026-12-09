import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  Info,
  BellRing,
  Volume2,
  ShieldAlert,
  MapPin,
  RotateCcw,
  Eye,
  Cpu,
  Lock,
  Database,
  Copy,
  Sparkles,
  Phone,
  MessageCircle,
  Code2,
  ExternalLink,
} from 'lucide-react';
import { CAMPUS_ZONES } from '../lib/constants';

const GRANT_SQL = `GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.items, public.verifications TO anon, authenticated, service_role;`;

export default function SettingsAbout({
  settings,
  onUpdateSettings,
  onResetDemo,
  seeding,
  dbMode,
  addToast,
}) {
  const [subTab, setSubTab] = useState('settings'); // 'settings' | 'about'

  const toggleSetting = (key) => {
    const next = { ...settings, [key]: !settings[key] };
    onUpdateSettings(next);
    addToast({
      type: 'info',
      title: 'Preference Updated',
      message: `${key} set to ${next[key] ? 'Enabled' : 'Disabled'}.`,
    });
  };

  const agents = [
    {
      num: 'AGENT 01',
      title: 'Vision Profiler',
      subtitle: 'Multimodal Optical Extraction',
      icon: Eye,
      color: 'text-[#00F0FF]',
      border: 'border-[#00F0FF]/40',
      bg: 'bg-[#00F0FF]/10',
      desc: 'Inspects uploaded item photos via Gemini Vision JSON mode to synthesize structured titles, searchable tags, and 2–3 concealed secret_clues (scratches, stickers, charms, serial marks).',
    },
    {
      num: 'AGENT 02',
      title: 'Spatial-Temporal Matcher',
      subtitle: 'Cross-Vault Neural Correlation',
      icon: Cpu,
      color: 'text-violet-400',
      border: 'border-violet-400/40',
      bg: 'bg-violet-400/10',
      desc: 'Compares incoming lost distress beacons against every active Found Vault item across BESTIU zones, computing ranked similarity scores (>=45%) without exposing finder details.',
    },
    {
      num: 'AGENT 03',
      title: 'Zero-Knowledge Interrogator',
      subtitle: 'Privacy-First Custody Guard',
      icon: Lock,
      color: 'text-[#10B981]',
      border: 'border-[#10B981]/40',
      bg: 'bg-[#10B981]/10',
      desc: 'Generates non-leading security questions from secret_clues and adjudicates owner replies fairly. Finder contacts & QR Recovery Passes unlock ONLY after identity verification.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Switcher */}
      <div className="glass-card rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#00F0FF] mb-1">
            <Settings className="w-3.5 h-3.5" />
            Cluon Core Configuration
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            System Settings &amp; Architecture
          </h1>
        </div>

        <div className="inline-flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
          <button
            onClick={() => setSubTab('settings')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              subTab === 'settings'
                ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Settings
          </button>
          <button
            onClick={() => setSubTab('about')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              subTab === 'about'
                ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            About Cluon
          </button>
        </div>
      </div>

      {subTab === 'settings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Toggles */}
          <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-5">
            <h3 className="text-base font-bold text-white">Neural Engine Preferences</h3>

            {[
              {
                key: 'realTimeAlerts',
                title: 'Real-Time Match Alerts',
                desc: 'Receive instant toast & bell alerts whenever Agent-02 finds a vault correlation.',
                icon: BellRing,
              },
              {
                key: 'laserScanFx',
                title: 'Laser Scan Sound & Visual FX',
                desc: 'Enable cyan optical laser sweep audio cues during Drop & Scan ingestion.',
                icon: Volume2,
              },
              {
                key: 'strictVerification',
                title: 'Strict AI Verification Mode',
                desc: 'Instruct Agent-03 to demand exact detail specificity during ownership interrogation.',
                icon: ShieldAlert,
              },
            ].map((item) => {
              const Icon = item.icon;
              const on = Boolean(settings[item.key]);
              return (
                <div
                  key={item.key}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#00F0FF]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggleSetting(item.key)}
                    className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      on ? 'bg-[#10B981]' : 'bg-slate-700'
                    }`}
                    aria-label={item.title}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        on ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {/* Default Campus Zone */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#10B981]" />
                </div>
                <div>
                  <label htmlFor="default-zone-select" className="text-sm font-semibold text-white block">
                    Default Campus Zone
                  </label>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Initial sector filter applied when opening Command Radar.
                  </p>
                </div>
              </div>
              <select
                id="default-zone-select"
                value={settings.defaultZone}
                onChange={(e) => {
                  const next = { ...settings, defaultZone: e.target.value };
                  onUpdateSettings(next);
                  addToast({
                    type: 'info',
                    title: 'Default Zone Saved',
                    message: `Default zone set to ${e.target.value}`,
                  });
                }}
                className="px-3 py-2 rounded-xl bg-[#0a1122] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00F0FF]/60"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Demo Seeding & DB Diagnostics */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Demo Environment Control</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Restore the full BESTIU campus dataset (6 active Found Vault items with hidden clues, 3 Lost Signals, and 1 verified Recovery Pass) for live demonstrations.
              </p>
              <button
                onClick={onResetDemo}
                disabled={seeding}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00F0FF]/20 to-[#10B981]/20 border border-[#00F0FF]/50 text-[#00F0FF] hover:from-[#00F0FF]/30 hover:to-[#10B981]/30 text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <RotateCcw className={`w-4 h-4 ${seeding ? 'animate-spin' : ''}`} />
                {seeding ? 'Resetting & Seeding...' : 'Reset / Seed Demo Data'}
              </button>
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#00F0FF]" />
                  Persistence Layer Status
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    dbMode === 'supabase'
                      ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  }`}
                >
                  {dbMode === 'supabase' ? 'SUPABASE POSTGRES' : 'LOCAL FALLBACK ACTIVE'}
                </span>
              </div>

              {dbMode !== 'supabase' ? (
                <div className="space-y-2.5 text-xs text-slate-300">
                  <p className="text-slate-400 leading-relaxed">
                    Supabase Auth &amp; Storage (<code className="text-[#00F0FF]">cluon-images</code>) are live, while Postgres tables returned <code className="text-amber-300">42501 permission denied</code>. Run this SQL in Supabase SQL Editor to enable direct Postgres persistence:
                  </p>
                  <pre className="p-3 rounded-xl bg-[#04070f] border border-white/10 text-[10px] font-mono text-cyan-200 overflow-x-auto">
                    {GRANT_SQL}
                  </pre>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(GRANT_SQL);
                      addToast({
                        type: 'success',
                        title: 'SQL Copied',
                        message: 'Paste & run in Supabase SQL Editor, then click Reset / Seed Demo Data.',
                      });
                    }}
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#00F0FF] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy SQL Grant Snippet
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Connected directly to Supabase Postgres (<code className="text-[#10B981]">items</code> &amp; <code className="text-[#10B981]">verifications</code>) and <code className="text-[#10B981]">cluon-images</code> bucket.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* About Tab: 3-Agent Autonomous Swarm Architecture */
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 md:p-8 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[11px] font-mono text-[#10B981]">
              <Sparkles className="w-3.5 h-3.5" />
              BUILT FOR PROMPTWARS × BESTIU
            </div>
            <h3 className="text-2xl font-bold text-white">
              Cluon (Clue + Neuron) — 3-Agent Autonomous Swarm
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              Traditional campus lost-and-found boards leak sensitive finder phone numbers and suffer from vague text descriptions, enabling false claims. Cluon replaces manual bulletin boards with a privacy-first 3-agent AI pipeline where finder contact details remain encrypted until ownership is mathematically verified.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {agents.map((ag, idx) => {
              const Icon = ag.icon;
              return (
                <motion.div
                  key={ag.num}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="glass-card glass-card-hover rounded-3xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-mono px-2.5 py-1 rounded-full ${ag.bg} ${ag.color} border ${ag.border}`}>
                      {ag.num}
                    </span>
                    <Icon className={`w-5 h-5 ${ag.color}`} />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-white">{ag.title}</h4>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">{ag.subtitle}</p>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{ag.desc}</p>
                </motion.div>
              );
            })}
          </div>

          {/* Developed By Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24 }}
            className="glass-card rounded-3xl p-6 md:p-7 border border-[#00F0FF]/30 bg-gradient-to-br from-[#00F0FF]/[0.06] via-[#071022]/80 to-[#10B981]/[0.06]"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00F0FF] to-[#10B981] p-[2px] shrink-0 shadow-[0_0_24px_rgba(0,240,255,0.28)]">
                  <div className="w-full h-full rounded-2xl bg-[#050811] flex items-center justify-center font-extrabold text-lg text-[#00F0FF]">
                    VK
                  </div>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#00F0FF]">
                    <Code2 className="w-3.5 h-3.5" />
                    Developed By
                  </div>
                  <h4 className="text-xl font-bold text-white tracking-tight">
                    Vinay Kumar BM
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    B.Tech 1st Year — NxtWave Innovation of Advanced Technologies (NIAT), BESTIU Campus
                  </p>
                  <a
                    href="https://github.com/ramabhanta"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#00F0FF] hover:underline pt-0.5 break-all"
                  >
                    <span>github.com/ramabhanta</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <a
                  href="tel:+918073538499"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(0,240,255,0.35)] hover:opacity-95 transition-opacity"
                >
                  <Phone className="w-4 h-4" />
                  Call Now
                </a>
                <a
                  href="https://wa.me/918073538499?text=Hi%20Vinay%2C%20I%20checked%20out%20your%20Cluon%20AI%20Lost%20%26%20Found%20app!"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl backdrop-blur-xl bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981] hover:bg-[#10B981]/25 text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Message
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
