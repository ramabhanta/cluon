import React, { memo } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  FileCheck2,
  MapPin,
  Phone,
  Download,
  Printer,
} from 'lucide-react';
import { extractPhoneNumber } from '../../lib/constants';
import QrCodeSvg from '../QrCodeSvg';

/**
 * Displays the unlocked Recovery Receipt, QR Pass, direct Finder Call CTA, and role guidance.
 */
function VerificationPassView({ result, onDownloadReceipt, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-4"
    >
      <motion.div
        initial={{ scale: 1.2, rotate: -3, opacity: 0 }}
        animate={{ scale: 1, rotate: -1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        className={`mx-auto w-fit px-4 py-2.5 rounded-xl border-2 font-mono font-extrabold tracking-wide text-xs md:text-sm text-center flex items-center gap-2 ${
          result.requires_spot_check
            ? 'border-amber-400 bg-amber-500/15 text-amber-200 shadow-[0_0_28px_rgba(245,158,11,0.3)]'
            : 'border-[#10B981] bg-[#10B981]/15 text-[#10B981] shadow-[0_0_28px_rgba(16,185,129,0.35)]'
        }`}
      >
        <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{result.pass_status || `IDENTITY VERIFIED (${result.confidence}%)`}</span>
      </motion.div>

      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#10B981]/12 via-[#071126] to-[#00F0FF]/10 border border-[#10B981]/45 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            <span className="text-xs font-mono font-bold text-[#10B981] uppercase">
              Recovery Receipt &amp; Spot Pass
            </span>
          </div>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/35">
            RECEIPT: {result.receipt_id || 'RCP-000000'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <QrCodeSvg value={result.recovery_code} size={120} />
            <span className="text-xs font-mono font-extrabold text-[#10B981]">
              {result.recovery_code}
            </span>
          </div>

          <div className="flex-1 space-y-2.5 text-xs w-full">
            <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              <p className="text-[10px] font-mono uppercase text-slate-400">
                Designated Campus Spot Location
              </p>
              <p className="font-semibold text-white mt-0.5 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00F0FF] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{result.pickup_location}</span>
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.04] border border-[#10B981]/35 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-400">
                    Finder / Custodian Contact
                  </p>
                  <p className="font-bold text-white mt-0.5">
                    {result.finder_name || 'Campus Custodian'}{' '}
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] ml-1">
                      {result.finder_role || 'Custodian'}
                    </span>
                  </p>
                  <p className="text-xs font-mono text-emerald-200 mt-0.5">
                    {result.finder_phone || extractPhoneNumber(result.finder_contact)}
                  </p>
                </div>

                <a
                  href={`tel:${extractPhoneNumber(result.finder_phone || result.finder_contact)}`}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] font-bold text-xs flex items-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.45)] hover:opacity-95 transition-opacity shrink-0"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  Call Finder Now
                </a>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-xl border leading-relaxed ${
                result.requires_spot_check
                  ? 'bg-amber-500/12 border-amber-400/40 text-amber-100'
                  : 'bg-[#00F0FF]/10 border-[#00F0FF]/30 text-cyan-100'
              }`}
            >
              <span
                className={`block text-[10px] font-mono uppercase mb-0.5 ${
                  result.requires_spot_check ? 'text-amber-300' : 'text-[#00F0FF]'
                }`}
              >
                {result.requires_spot_check ? 'Mandatory Handover Rule' : 'Pickup Instructions'}
              </span>
              {result.spot_instructions}
              {result.guidance && (
                <p className="mt-1.5 pt-1.5 border-t border-white/10 text-[11px] text-cyan-200">
                  {result.guidance}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onDownloadReceipt}
          className="min-h-[44px] py-2.5 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50 flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-[#00F0FF]" aria-hidden="true" />
          Download Receipt
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] py-2.5 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50 flex items-center justify-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
          Print Pass
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] font-bold text-xs flex items-center justify-center"
        >
          Done · View in Passes
        </button>
      </div>
    </motion.div>
  );
}

export default memo(VerificationPassView);
