import React, { useMemo, memo } from 'react';

/**
 * Deterministic crisp SVG QR matrix rendered from recovery token string.
 */
function QrCodeSvg({ value = 'CLN-849201', size = 128 }) {
  const grid = useMemo(() => {
    const dim = 21;
    const matrix = Array.from({ length: dim }, () => Array(dim).fill(false));

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, dim - 7);
    drawFinder(dim - 7, 0);

    // Timing patterns
    for (let i = 8; i < dim - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Seeded pseudo-random payload cells from token string
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= dim - 8) ||
          (r >= dim - 8 && c < 8);
        if (inFinder || r === 6 || c === 6) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash >>> 0) % 100 < 52;
      }
    }
    return matrix;
  }, [value]);

  const dim = grid.length;
  const cell = 100 / dim;

  return (
    <div
      role="img"
      aria-label={`Recovery QR Pass for token ${value}`}
      className="p-2.5 rounded-xl bg-white shadow-[0_0_24px_rgba(16,185,129,0.28)] inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
        <rect width="100" height="100" fill="#ffffff" />
        {grid.map((row, r) =>
          row.map((on, c) =>
            on ? (
              <rect
                key={`${r}-${c}`}
                x={c * cell}
                y={r * cell}
                width={cell + 0.15}
                height={cell + 0.15}
                fill="#050811"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}

export default memo(QrCodeSvg);
