import React from 'react';
import { motion } from 'framer-motion';
import {
  TicketCheck,
  ShieldCheck,
  MapPin,
  Phone,
  Sparkles,
  Copy,
  CheckCircle2,
  Download,
  Printer,
} from 'lucide-react';
import QrCodeSvg from './QrCodeSvg';
import {
  formatTimeAgo,
  getCategoryFallbackImage,
  extractPhoneNumber,
} from '../lib/constants';
import { downloadRecoveryReceipt } from '../lib/receipt';

export default function Recoveries({ verifications = [], addToast }) {
  const verifiedPasses = verifications.filter((v) => v.is_verified);

  const handleCopyToken = (token) => {
    navigator.clipboard?.writeText(token);
    addToast({
      type: 'success',
      title: 'Token Copied',
      message: `Recovery Pass ${token} copied to clipboard.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#10B981] mb-1">
            <TicketCheck className="w-3.5 h-3.5" />
            Unlocked Custody Releases
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            My Recoveries &amp; Digital Passes ({verifiedPasses.length})
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Present your encrypted CLN recovery QR pass &amp; Receipt ID at the designated Campus Safe-Zone pickup desk.
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/35 flex items-center gap-2 text-xs font-mono text-[#10B981]">
          <ShieldCheck className="w-4 h-4" />
          ZERO-KNOWLEDGE VERIFIED
        </div>
      </div>

      {verifiedPasses.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-white">No recovery passes yet</p>
          <p className="text-xs text-slate-400">
            Verify ownership of a matching item in Found Vault or Lost Signals to unlock your Campus Safe-Zone Recovery Pass.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {verifiedPasses.map((pass, idx) => {
            const item = pass.found_item || {};
            const token = pass.recovery_code || 'CLN-849201';
            const receiptId = pass.receipt_id || 'RCP-410829';
            const mode = pass.mode || 'standard';
            const confidence = pass.confidence || pass.match_score || 95;
            const pickup = pass.pickup_location || item.location || 'Campus Security Desk';
            const contact =
              pass.finder_contact ||
              item.finder_contact ||
              'Campus Security Desk - Block A (9876543210)';
            const spotRule =
              pass.spot_instructions ||
              (mode === 'spot_verification'
                ? 'Unlock your device (e.g., enter laptop password) in front of the Identifier to complete handover.'
                : 'Present this Recovery Pass QR & Campus ID at the pickup desk.');

            const modeBadge =
              pass.pass_status ||
              (mode === 'document_proof'
                ? 'DOCUMENT PROOF VERIFIED'
                : mode === 'spot_verification'
                ? 'SPOT VERIFICATION PASS'
                : mode === 'photo_match'
                ? 'PHOTO PROOF VERIFIED'
                : 'CLUE VERIFIED PASS');

            return (
              <motion.div
                key={pass.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="glass-card rounded-3xl overflow-hidden border border-[#10B981]/35 shadow-[0_0_32px_rgba(16,185,129,0.12)]"
              >
                {/* Pass Header */}
                <div className="px-5 py-3 bg-gradient-to-r from-[#10B981]/20 via-[#00F0FF]/10 to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                      {modeBadge}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                      {receiptId}
                    </span>
                    <span className="text-slate-300">{formatTimeAgo(pass.created_at)}</span>
                  </div>
                </div>

                <div className="p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-stretch">
                  {/* Left: Item Photo & Details */}
                  <div className="flex-1 space-y-3.5 w-full">
                    <div className="flex items-start gap-3.5">
                      <img
                        src={item.image_url || getCategoryFallbackImage(item.category)}
                        onError={(e) => {
                          e.currentTarget.src = getCategoryFallbackImage(item.category);
                        }}
                        alt={item.title || 'Recovered Item'}
                        className="w-20 h-20 rounded-2xl object-cover border border-white/15 bg-[#070d1d] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                          {item.category || 'Verified Asset'}
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1 leading-snug">
                          {item.title || 'Verified Campus Item'}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-[#10B981] mt-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          Verification Confidence: {confidence}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-[#00F0FF] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[10px] font-mono uppercase text-slate-400">
                            Spot / Pickup Safe-Zone
                          </p>
                          <p className="font-semibold text-white">{pickup}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-mono uppercase text-slate-400">
                              Finder / Custodian Contact
                            </p>
                            <p className="font-bold text-white">
                              {pass.finder_name || item.finder_name || 'Campus Custodian'}{' '}
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] ml-1">
                                {pass.finder_role || item.finder_role || 'Custodian'}
                              </span>
                            </p>
                            <p className="text-xs font-mono text-emerald-200">
                              {pass.finder_phone ||
                                item.finder_phone ||
                                extractPhoneNumber(contact)}
                            </p>
                          </div>

                          <a
                            href={`tel:${extractPhoneNumber(
                              pass.finder_phone || item.finder_phone || contact
                            )}`}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:opacity-95 shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Call Finder Now
                          </a>
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-white/5 text-[11px] text-cyan-100/90">
                        <span className="font-mono text-[10px] uppercase text-[#00F0FF] block">
                          Handover Rule
                        </span>
                        {spotRule}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          downloadRecoveryReceipt({
                            receiptId,
                            recoveryCode: token,
                            mode,
                            tier: pass.tier || 'everyday',
                            passStatus: pass.pass_status || modeBadge,
                            itemTitle: item.title,
                            category: item.category,
                            pickupLocation: pickup,
                            finderContact: contact,
                            confidence,
                            spotInstructions: spotRule,
                            timestamp: pass.created_at,
                          });
                          addToast({
                            type: 'success',
                            title: 'Receipt Downloaded',
                            message: `Saved Cluon-Receipt-${receiptId}.html`,
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50 inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-[#00F0FF]" />
                        Download Receipt
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/15 text-xs font-semibold text-white hover:border-[#10B981]/50 inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#10B981]" />
                        Print Pass
                      </button>
                    </div>
                  </div>

                  {/* Right: QR Code & Token */}
                  <div className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl bg-[#070e1f]/90 border border-white/10 shrink-0">
                    <QrCodeSvg value={token} size={118} />
                    <button
                      onClick={() => handleCopyToken(token)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 text-xs font-mono font-bold text-[#10B981] hover:bg-[#10B981]/25 transition-colors"
                    >
                      <span>{token}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
