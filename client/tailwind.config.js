/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#050811',
        cyber: {
          cyan: '#00F0FF',
          emerald: '#10B981',
          amber: '#F59E0B',
          rose: '#F43F5E',
          violet: '#8B5CF6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 18s linear infinite',
        'scan-beam': 'scanBeam 2.2s ease-in-out infinite',
      },
      keyframes: {
        scanBeam: {
          '0%': { top: '0%', opacity: '0.2' },
          '15%': { opacity: '1' },
          '50%': { top: '95%', opacity: '1' },
          '85%': { opacity: '1' },
          '100%': { top: '0%', opacity: '0.2' },
        },
      },
    },
  },
  plugins: [],
};
