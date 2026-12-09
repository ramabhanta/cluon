import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Phone, ShieldCheck, Sparkles, MapPin } from 'lucide-react';
import { extractPhoneNumber, formatTimeAgo } from '../lib/constants';

function FinderAlertBanner({ alerts = [], compact = false }) {
  if (!alerts.length) return null;

  return (
    <section aria-label="Owner verified alerts" className="space-y-3">
      {alerts.map((alert, idx) => {
        const item = alert.found_item || {};
        const claimantName = alert.claimant_name || item.claimant_name || 'Verified Owner';
        const claimantRole = alert.claimant_role || item.claimant_role || 'Student';
        const claimantPhone =
          alert.claimant_phone || item.claimant_phone || '+91 98490 55443';
        const itemTitle = item.title || 'Your Found Item';
        const dial = extractPhoneNumber(claimantPhone);

        return (
          <motion.div
            key={alert.id || item.id || idx}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card rounded-2xl border border-[#10B981]/50 bg-gradient-to-r from-[#10B981]/15 via-[#071525] to-[#00F0FF]/10 shadow-[0_0_28px_rgba(16,185,129,0.18)] ${
              compact ? 'p-3.5' : 'p-4 sm:p-5'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#10B981]/20 border border-[#10B981]/45 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#10B981]/25 text-[#10B981] border border-[#10B981]/45">
                      <Sparkles className="w-3 h-3" />
                      Owner Verified Alert!
                    </span>
                    {alert.recovery_code && (
                      <span className="text-[10px] font-mono text-[#00F0FF]">
                        Token: {alert.recovery_code}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-400">
                      {formatTimeAgo(alert.verified_at || alert.created_at)}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    Good news! The rightful owner (
                    <strong className="text-white">{claimantName}</strong> —{' '}
                    <strong className="text-[#00F0FF]">{claimantRole}</strong>) has been verified for your found item (
                    <strong className="text-[#10B981]">{itemTitle}</strong>).
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#00F0FF]" />
                      {item.location || 'Campus Desk'}
                    </span>
                    <span>Phone: {claimantPhone}</span>
                  </div>
                </div>
              </div>

              <a
                href={`tel:${dial}`}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.4)] hover:opacity-95 transition-opacity shrink-0"
              >
                <Phone className="w-4 h-4" />
                Call Verified Owner
              </a>
            </div>
          </motion.div>
        );
      })}
    </section>
  );
}

export default memo(FinderAlertBanner);
