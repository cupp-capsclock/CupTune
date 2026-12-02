import type { Config } from 'tailwindcss';

const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: { short: { raw: '(max-height: 700px)' }, tall: { raw: '(min-height: 820px)' } },
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        surface2: v('surface2'),
        line: v('line'),
        fg: v('fg'),
        muted: v('muted'),
        accent: v('accent'),
        'accent-fg': v('accent-fg'),
        ybg: v('y-bg'),
        ysurface: v('y-surface'),
        ytile: v('y-tile'),
        ytext: v('y-text'),
        ysub: v('y-sub'),
        lav: v('y-lav'),
        'lav-fg': v('y-lav-fg'),
        'tone-bg': v('tone-bg'),
        'tone-card': v('tone-card'),
        'tone-on': v('tone-on'),
        'tone-mute': v('tone-mute'),
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'sans-serif'],
      },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        sheet: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        eq: { '0%,100%': { transform: 'scaleY(.3)' }, '50%': { transform: 'scaleY(1)' } },
        glow: {
          '0%,100%': { boxShadow: '0 0 50px -8px rgb(var(--cover) / 0.35)' },
          '50%': { boxShadow: '0 0 80px -6px rgb(var(--cover) / 0.65)' },
        },
        rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pop: { from: { opacity: '0', transform: 'translateY(6px) scale(.94)' }, to: { opacity: '1', transform: 'translateY(0) scale(1)' } },
        'sheet-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'slide-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'orb-in': { from: { opacity: '0', transform: 'scale(.4) translateY(20px)' }, to: { opacity: '1', transform: 'scale(1) translateY(0)' } },
        heart: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.35)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        fade: 'fade .18s ease-out',
        sheet: 'sheet .22s ease-out',
        eq: 'eq .9s ease-in-out infinite',
        glow: 'glow 3.2s ease-in-out infinite',
        rise: 'rise .35s ease-out both',
        pop: 'pop .18s cubic-bezier(.2,.9,.3,1.2) both',
        'sheet-up': 'sheet-up .32s cubic-bezier(.22,1,.36,1) both',
        'slide-in': 'slide-in .32s cubic-bezier(.22,1,.36,1) both',
        'orb-in': 'orb-in .35s cubic-bezier(.34,1.56,.64,1) both',
        heart: 'heart .4s ease-out',
      },
    },
  },
  plugins: [],
};
export default config;
