import React, { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, Cpu, X } from 'lucide-react';

const ICON_MAP = {
  success: { icon: CheckCircle2, color: 'text-[#10B981]', border: 'border-[#10B981]/40', glow: 'shadow-[0_0_24px_rgba(16,185,129,0.2)]' },
  error: { icon: AlertTriangle, color: 'text-rose-400', border: 'border-rose-500/40', glow: 'shadow-[0_0_24px_rgba(244,63,94,0.2)]' },
  ai: { icon: Cpu, color: 'text-[#00F0FF]', border: 'border-[#00F0FF]/40', glow: 'shadow-[0_0_24px_rgba(0,240,255,0.2)]' },
  info: { icon: Info, color: 'text-sky-300', border: 'border-sky-400/35', glow: 'shadow-[0_0_20px_rgba(56,189,248,0.18)]' },
};

function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="System notifications"
      className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = ICON_MAP[toast.type] || ICON_MAP.info;
          const Icon = cfg.icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 40, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              className={`pointer-events-auto backdrop-blur-xl bg-[#0a1020]/90 border ${cfg.border} ${cfg.glow} rounded-xl px-4 py-3 flex items-start gap-3`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${cfg.color}`} />
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
                    {toast.title}
                  </p>
                )}
                <p className="text-xs text-slate-300 leading-relaxed">{toast.message}</p>
              </div>
              <button
                onClick={() => onDismiss(toast.id)}
                className="text-slate-500 hover:text-slate-200 transition-colors"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default memo(ToastContainer);
