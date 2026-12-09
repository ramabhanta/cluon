import React from 'react';
import { motion } from 'framer-motion';
import {
  Radar,
  Shield,
  Radio,
  TicketCheck,
  UserCheck,
  Settings,
  LogOut,
} from 'lucide-react';
import CluonLogo from './CluonLogo';

export const NAV_ITEMS = [
  { id: 'Dashboard', label: 'Command Radar', short: 'Radar', icon: Radar },
  { id: 'FoundVault', label: 'Found Vault', short: 'Vault', icon: Shield },
  { id: 'LostSignals', label: 'Lost Signals', short: 'Signals', icon: Radio },
  { id: 'Recoveries', label: 'Recoveries & Passes', short: 'Passes', icon: TicketCheck },
  { id: 'Profile', label: 'Agent Profile', short: 'Profile', icon: UserCheck },
  { id: 'SettingsAbout', label: 'Settings & About', short: 'System', icon: Settings },
];

export default function SidebarNav({
  activeTab,
  onSelectTab,
  counts = {},
  user,
  userProfile,
  onLogout,
}) {
  const displayName =
    userProfile?.fullName ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Vinay Kumar';
  const displayRole = userProfile?.role || user?.user_metadata?.role || 'Student';

  return (
    <>
      {/* Desktop Left Rail */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/10 bg-[#060a16]/85 backdrop-blur-2xl min-h-screen sticky top-0 z-40">
        <div className="p-5 border-b border-white/10">
          <CluonLogo size={38} />
        </div>

        <nav aria-label="Primary desktop navigation" className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          <p className="px-3 pt-1 pb-2 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">
            Operations Grid
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge = counts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'text-[#00F0FF] bg-[#00F0FF]/12 border border-[#00F0FF]/35 shadow-[0_0_20px_rgba(0,240,255,0.12)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-[#00F0FF]/25 text-[#00F0FF]'
                        : 'bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#00F0FF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Agent Status Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00F0FF] to-[#10B981] text-[#050811] font-bold text-xs flex items-center justify-center shrink-0">
              {displayName
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{displayName}</p>
              <p className="text-[10px] font-mono text-[#10B981] truncate">
                {displayRole} · TRUST 98%
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Disconnect Session
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-2xl bg-[#050811]/95 border-t border-white/10 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#00F0FF] bg-[#00F0FF]/10' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
