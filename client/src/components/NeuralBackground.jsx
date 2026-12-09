import React, { memo } from 'react';
import { motion } from 'framer-motion';

function NeuralBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#050811]"
    >
      {/* Neural grid overlay */}
      <div className="absolute inset-0 cyber-grid-bg opacity-80" />

      {/* Radial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, transparent 0%, rgba(5, 8, 17, 0.65) 65%, #050811 100%)',
        }}
      />

      {/* Ambient Cyan Glow Orb */}
      <motion.div
        className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full blur-[130px] bg-[#00F0FF]/15"
        animate={{
          x: [0, 60, -20, 0],
          y: [0, 40, 80, 0],
          scale: [1, 1.12, 0.96, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Ambient Emerald Glow Orb */}
      <motion.div
        className="absolute -bottom-36 -right-24 w-[520px] h-[520px] rounded-full blur-[140px] bg-[#10B981]/14"
        animate={{
          x: [0, -70, 30, 0],
          y: [0, -50, 30, 0],
          scale: [1, 0.94, 1.1, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Subtle mid-screen accent */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full blur-[160px] bg-[#00F0FF]/5"
        animate={{ opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

export default memo(NeuralBackground);
