import React from 'react';
import { motion } from 'framer-motion';
import {
  UserCheck,
  Award,
  ShieldCheck,
  Eye,
  Zap,
  MapPin,
  Clock,
  Mail,
  Phone,
  Briefcase,
  BadgeCheck,
  LogOut,
} from 'lucide-react';
import { formatTimeAgo, getCategoryFallbackImage } from '../lib/constants';
import FinderAlertBanner from './FinderAlertBanner';

export default function Profile({
  user,
  userProfile,
  items = [],
  verifications = [],
  finderAlerts = [],
  onLogout,
}) {
  const fullName =
    userProfile?.fullName ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Vinay Kumar';
  const campusId = userProfile?.campusId || user?.user_metadata?.campus_id || 'BESTIU-2026';
  const email = userProfile?.email || user?.email || 'demo.judge@bestiu.edu.in';
  const phone = userProfile?.phone || user?.user_metadata?.phone || '+91 9876543210';
  const role = userProfile?.role || user?.user_metadata?.role || 'Student';

  const initials = fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const myItems = items.filter(
    (i) => i.user_email === email || email === 'demo.judge@bestiu.edu.in'
  );
  const myVerifiedCount = verifications.filter((v) => v.is_verified).length;

  const badges = [
    {
      name: 'Eagle-Eye Spotter',
      desc: 'Submitted clear optical scans aiding rapid vault indexing',
      icon: Eye,
      color: 'text-[#00F0FF]',
      border: 'border-[#00F0FF]/40',
      bg: 'bg-[#00F0FF]/10',
    },
    {
      name: 'Verified Owner',
      desc: 'Passed zero-knowledge Agent-03 interrogation checks',
      icon: ShieldCheck,
      color: 'text-[#10B981]',
      border: 'border-[#10B981]/40',
      bg: 'bg-[#10B981]/10',
    },
    {
      name: 'Fast Responder',
      desc: 'Sub-5 minute pickup handoff coordination on campus',
      icon: Zap,
      color: 'text-amber-400',
      border: 'border-amber-400/40',
      bg: 'bg-amber-400/10',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Identity Card */}
      <div className="glass-card rounded-3xl p-6 md:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#00F0FF] to-[#10B981] p-[2px] shadow-[0_0_30px_rgba(0,240,255,0.3)]">
              <div className="w-full h-full rounded-2xl bg-[#050811] flex items-center justify-center text-2xl font-extrabold text-white">
                {initials}
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#10B981] text-[#050811] flex items-center justify-center border-2 border-[#050811]">
              <BadgeCheck className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#00F0FF]">
              <UserCheck className="w-3.5 h-3.5" />
              Detective Rank · Tier-S Citizen
            </div>
            <h2 className="text-2xl font-bold text-white">{fullName}</h2>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-slate-400">
              <span className="px-2 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/35 flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {role}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/[0.05] text-cyan-200 border border-white/10">
                ID: {campusId}
              </span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#10B981]" />
                {phone}
              </span>
              <span className="flex items-center gap-1 break-all">
                <Mail className="w-3.5 h-3.5 text-[#00F0FF]" />
                {email}
              </span>
            </div>
          </div>
        </div>

        {/* Citizen Detective Trust Score + Logout */}
        <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.03] border border-[#10B981]/35">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Citizen Detective Trust Score
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl font-extrabold text-[#10B981]">98%</span>
                <span className="text-xs font-mono text-emerald-300/80">EXEMPLARY</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {myVerifiedCount} verified recoveries · 0 false claims
              </p>
            </div>
            <Award className="w-10 h-10 text-[#10B981] shrink-0" />
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-rose-500/15 border border-rose-500/45 text-rose-300 hover:bg-rose-500/25 hover:text-rose-200 text-xs font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(244,63,94,0.16)] transition-all shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Finder Alerts for User's Found Items */}
      <FinderAlertBanner alerts={finderAlerts} />

      {/* Reputation Badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {badges.map((b, i) => {
          const Icon = b.icon;
          return (
            <motion.div
              key={b.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="glass-card glass-card-hover rounded-2xl p-5 flex items-start gap-3.5"
            >
              <div className={`w-11 h-11 rounded-xl ${b.bg} border ${b.border} flex items-center justify-center shrink-0`}>
                <Icon className={`w-5 h-5 ${b.color}`} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{b.name}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{b.desc}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Personal Activity History */}
      <div className="glass-card rounded-3xl p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Personal Activity History</h3>
            <p className="text-xs text-slate-400">
              Items reported, tracked, or recovered under your detective profile
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-white/[0.05] text-slate-300 border border-white/10">
            {myItems.length} records
          </span>
        </div>

        <div className="space-y-2.5">
          {myItems.slice(0, 8).map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={item.image_url || getCategoryFallbackImage(item.category)}
                  onError={(e) => {
                    e.currentTarget.src = getCategoryFallbackImage(item.category);
                  }}
                  alt={item.title}
                  className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        item.type === 'found'
                          ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="text-sm font-semibold text-white truncate">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 mt-0.5">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#10B981]" />
                      {item.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(item.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full border shrink-0 ${
                  item.status === 'recovered'
                    ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/40'
                    : 'bg-white/[0.05] text-slate-300 border-white/15'
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
