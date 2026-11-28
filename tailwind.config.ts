import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        aureli: {
          bg: '#090D1C',
          bgSecondary: '#0D1326',
          sidebar: '#10162B',
          header: '#0D1326',
          chat: '#12182E',
          card: '#12182E',
          cardElevated: '#171E37',
          input: '#151C34',
          purple: '#783BFF',
          purpleHover: '#6B2FE6',
          purpleSec: '#8E4BFF',
          lavender: '#C4A3FF',
          border: '#303858',
          borderSubtle: '#252D48',
          textPrimary: '#F8F7FF',
          textSecondary: '#A6ADC5',
          textMuted: '#77809C',
          success: '#10D99A',
          warning: '#F59E0B',
          error: '#EF4444',
        }
      },
      boxShadow: {
        glowPurple: '0 0 20px rgba(120, 59, 255, 0.35)',
        glowSubtle: '0 0 14px rgba(142, 75, 255, 0.18)',
        cardDeep: '0 12px 35px rgba(0, 0, 0, 0.45)',
        composer: '0 8px 25px rgba(0, 0, 0, 0.35), 0 0 12px rgba(120, 59, 255, 0.10)',
        nav: '0 2px 10px rgba(0, 0, 0, 0.35)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'Consolas', 'monospace'],
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.35', transform: 'scale(1)' },
          '50%': { opacity: '0.7', transform: 'scale(1.06)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.2', transform: 'scale(0.8)' },
          '50%': { opacity: '1', transform: 'scale(1.25)' },
        },
        twinkleSlow: {
          '0%, 100%': { opacity: '0.15', transform: 'scale(0.85)' },
          '50%': { opacity: '0.85', transform: 'scale(1.15)' },
        },
        drift: {
          '0%': { transform: 'translate(0, 0)' },
          '50%': { transform: 'translate(10px, -15px)' },
          '100%': { transform: 'translate(0, 0)' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 2s infinite',
        float: 'float 6s ease-in-out infinite',
        pulseGlow: 'pulseGlow 4s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite',
        twinkleSlow: 'twinkleSlow 5.5s ease-in-out infinite',
        drift: 'drift 20s ease-in-out infinite',
        spinSlow: 'spinSlow 35s linear infinite',
      },
    }
  },
  plugins: []
};

export default config;
