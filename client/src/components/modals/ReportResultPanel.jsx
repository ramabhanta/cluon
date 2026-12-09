import React, { memo } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  MapPin,
  ArrowRight,
  Radio,
  Shield,
  Mail,
  UserCheck,
  Download,
} from 'lucide-react';
import { downloadRecoveryReceipt } from '../../lib/receipt';
import ItemCardImage from '../ItemCardImage';

/**
 * Renders instant cross-check results right inside ReportModal for both Lost and Found flows.
 */
function ReportResultPanel({
  mode, // 'lost' | 'found'
  matches = [],
  createdItem,
  handoverReceipt,
  connectingLostId,
  onConnectOwner,
  onClaimMatchedItem,
  onClose,
}) {
  if (mode === 'lost') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Lost Report Saved', sub: 'Status: Active' },
            { label: 'Agent-02 Vault Scan', sub: 'Cross-Checked' },
            {
              label: matches.length > 0 ? 'Match Ready' : 'Queued in Signals',
              sub: `${matches.length} Candidate(s)`,
            },
          ].map((s, idx) => (
            <div
              key={idx}
              className="p-3 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 text-center"
            >
              <CheckCircle2 className="w-4 h-4 text-[#10B981] mx-auto mb-1" aria-hidden="true" />
              <p className="text-xs font-bold text-white">{s.label}</p>
              <p className="text-[10px] font-mono text-[#10B981]">{s.sub}</p>
            </div>
          ))}
        </div>

        {matches.length > 0 ? (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/45 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[#00F0FF]">
                  Instant Match Found in Vault!
                </p>
                <p className="text-xs text-slate-300">
                  Matching item(s) are already in custody. Assign &amp; verify ownership right now.
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#00F0FF]/20 text-[#00F0FF]">
                {matches.length} FOUND
              </span>
            </div>

            {matches.map((m) => (
              <div
                key={m.found_item_id}
                className="p-4 rounded-2xl bg-white/[0.04] border border-[#00F0FF]/45 flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <ItemCardImage
                  src={m.found_item?.image_url}
                  title={m.found_item?.title}
                  category={m.found_item?.category}
                  type="found"
                  className="w-20 h-20 rounded-xl object-cover border border-white/10 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white truncate">
                      {m.found_item?.title}
                    </h4>
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40">
                      {m.match_score}% MATCH
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{m.reason}</p>
                  <p className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
                    {m.found_item?.location}
                    {m.context_signals?.zone_match && ` · ${m.context_signals.zone_match}`}
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#00F0FF] to-[#10B981]"
                      style={{ width: `${m.match_score}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onClaimMatchedItem({
                      foundItem: m.found_item,
                      lostItem: createdItem,
                      questions: m.questions,
                      matchScore: m.match_score,
                    });
                  }}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(0,240,255,0.3)] shrink-0"
                >
                  Assign / Claim This Item Now
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-center space-y-2">
            <Radio className="w-7 h-7 text-amber-300 mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-white">
              No matching found item yet — added to Lost Signals list
            </p>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              As soon as someone reports it found, Cluon&apos;s neural matcher will correlate it and alert you immediately.
            </p>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50"
          >
            Done
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Found Vault Saved', sub: 'Clues Encrypted' },
          { label: 'Lost Signals Scan', sub: 'Cross-Checked' },
          {
            label: matches.length > 0 ? 'Owner Located!' : 'Safe in Vault',
            sub: `${matches.length} Signal(s)`,
          },
        ].map((s, idx) => (
          <div
            key={idx}
            className="p-3 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 text-center"
          >
            <CheckCircle2 className="w-4 h-4 text-[#10B981] mx-auto mb-1" aria-hidden="true" />
            <p className="text-xs font-bold text-white">{s.label}</p>
            <p className="text-[10px] font-mono text-[#10B981]">{s.sub}</p>
          </div>
        ))}
      </div>

      {handoverReceipt ? (
        <div className="p-5 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/45 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-[#10B981] uppercase flex items-center gap-2">
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              Owner Handover Connected!
            </span>
            <span className="text-xs font-mono text-[#00F0FF]">
              {handoverReceipt.receipt_id} · {handoverReceipt.recovery_code}
            </span>
          </div>
          <p className="text-xs text-slate-200">
            Connected with owner <strong>{handoverReceipt.owner_email}</strong>. Spot handover pass generated for <strong>{handoverReceipt.pickup_location}</strong>.
          </p>
          <button
            type="button"
            onClick={() =>
              downloadRecoveryReceipt({
                receiptId: handoverReceipt.receipt_id,
                recoveryCode: handoverReceipt.recovery_code,
                mode: 'spot_verification',
                tier: handoverReceipt.tier,
                passStatus: handoverReceipt.pass_status,
                itemTitle: createdItem?.title,
                category: createdItem?.category,
                pickupLocation: handoverReceipt.pickup_location,
                finderContact: handoverReceipt.finder_contact,
                confidence: handoverReceipt.confidence,
                spotInstructions: handoverReceipt.spot_instructions,
              })
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00F0FF]/20 border border-[#00F0FF]/45 text-[#00F0FF] text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Handover Receipt
          </button>
        </div>
      ) : matches.length > 0 ? (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/45 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#10B981]">
                Active Lost Owner Found!
              </p>
              <p className="text-xs text-slate-300">
                A student already reported a matching lost item. Connect immediately for fast handover.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#10B981]/20 text-[#10B981]">
              {matches.length} MATCH
            </span>
          </div>

          {matches.map((m) => (
            <div
              key={m.lost_item_id}
              className="p-4 rounded-2xl bg-white/[0.04] border border-[#10B981]/40 flex flex-col sm:flex-row items-start sm:items-center gap-4"
            >
              <ItemCardImage
                src={m.lost_item?.image_url}
                title={m.lost_item?.title}
                category={m.lost_item?.category}
                type="lost"
                className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white truncate">
                    {m.lost_item?.title}
                  </h4>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                    {m.match_score}% MATCH
                  </span>
                </div>
                <p className="text-xs text-slate-300">{m.reason}</p>
                <p className="text-[11px] font-mono text-cyan-200 flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-[#00F0FF]" aria-hidden="true" />
                  Owner: {m.lost_item?.user_email || 'campus.student@bestiu.edu.in'}
                </p>
              </div>

              <button
                type="button"
                disabled={connectingLostId === m.lost_item_id}
                onClick={() => onConnectOwner(m)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {connectingLostId === m.lost_item_id
                  ? 'Connecting...'
                  : 'Connect with Owner / Handover'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/35 text-center space-y-2">
          <Shield className="w-7 h-7 text-[#00F0FF] mx-auto" aria-hidden="true" />
          <p className="text-sm font-bold text-white">
            Stored safely in Found Vault (status: active)
          </p>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            No active lost report matched yet. Your found item and concealed clues are indexed in Found Vault, ready whenever the owner searches or reports it lost.
          </p>
        </div>
      )}

      <div className="flex justify-end pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}

export default memo(ReportResultPanel);
