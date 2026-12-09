import React, { memo } from 'react';

function CluonLogo({ size = 40, showText = true }) {
  const height = Math.max(28, size);

  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src="/logo.png"
        alt="ClueOn — Autonomous Campus Lost & Found"
        style={{ height: `${height}px` }}
        className="w-auto object-contain mix-blend-screen drop-shadow-[0_0_12px_rgba(0,240,255,0.4)]"
      />
      {showText && (
        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30 shrink-0">
          v2.6
        </span>
      )}
    </div>
  );
}

export default memo(CluonLogo);
