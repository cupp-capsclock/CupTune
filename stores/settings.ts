import { create } from 'zustand';
import { AUTO_KEY, resolvePerf } from '@/lib/perf';
import type { PerfPref } from '@/lib/perf';
import type { ThumbQ } from '@/lib/tracks';

export type Theme = 'dark' | 'light' | 'system';
export type Glass = 'off' | 'low' | 'medium' | 'high';
export type Accent = 'sky' | 'violet' | 'mint' | 'rose' | 'amber';
export type Motion = 'system' | 'on' | 'off';
export type ThumbPref = 'auto' | 'low' | 'high';
export type TextSize = 'sm' | 'md' | 'lg' | 'xl';
export type FontFamily = 'system' | 'poppins' | 'serif';

interface Persisted {
  theme: Theme;
  glass: Glass;
  accent: Accent;
  motion: Motion;
  thumbPref: ThumbPref;
  keepAwake: boolean;
  perf: PerfPref;
  textSize: TextSize;
  font: FontFamily;
}

const KEY = 'cuptune:settings';
const DEFAULTS: Persisted = { theme: 'dark', glass: 'medium', accent: 'sky', motion: 'system', thumbPref: 'auto', keepAwake: true, perf: 'auto', textSize: 'md', font: 'system' };

function resolveQ(pref: ThumbPref): ThumbQ {
  if (pref !== 'auto') return pref;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || /(^|-)(2g|3g)$/.test(c?.effectiveType ?? '')) return 'low';
  return 'high';
}

function apply(s: Persisted) {
  const d = document.documentElement;
  d.dataset.theme = s.theme === 'system' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : s.theme;
  d.dataset.glass = s.glass;
  d.dataset.accent = s.accent;
  d.dataset.motion = s.motion;
  d.dataset.perf = resolvePerf(s.perf);
  d.dataset.text = s.textSize;
  d.dataset.font = s.font;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', d.dataset.theme === 'light' ? '#F7F8FB' : '#0B0B0F');
}

/** Animasi ringan saat tema berganti: hanya warna, ±0,3 dtk, lalu kelas dilepas. */
let themeTimer: ReturnType<typeof setTimeout> | undefined;
function animateTheme() {
  const d = document.documentElement;
  d.classList.add('theme-anim');
  clearTimeout(themeTimer);
  themeTimer = setTimeout(() => d.classList.remove('theme-anim'), 350);
}

let mq: MediaQueryList | null = null;

export const useSettings = create<Persisted & {
  thumbQ: ThumbQ;
  perfResolved: 'full' | 'lite';
  degrade: () => void;
  hydrate: () => void;
  update: (p: Partial<Persisted>) => void;
}>((set, get) => ({
  ...DEFAULTS,
  thumbQ: 'low',
  perfResolved: 'full',
  degrade: () => {
    try {
      localStorage.setItem(AUTO_KEY, 'lite');
    } catch {
      /* abaikan */
    }
    apply(get());
    set({ perfResolved: 'lite' });
  },
  hydrate: () => {
    let saved: Partial<Persisted> = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Persisted>;
    } catch {
      /* gunakan default */
    }
    const s: Persisted = { ...DEFAULTS, ...saved };
    apply(s);
    set({ ...s, thumbQ: resolveQ(s.thumbPref), perfResolved: resolvePerf(s.perf) });
    // Tema "Ikuti sistem" ikut berubah saat pengaturan OS berubah.
    if (!mq) {
      mq = window.matchMedia('(prefers-color-scheme: light)');
      mq.addEventListener('change', () => {
        if (get().theme === 'system') apply(get());
      });
    }
  },
  update: (p) => {
    if (p.perf !== undefined) {
      try {
        localStorage.removeItem(AUTO_KEY); // pilihan baru → deteksi ulang
      } catch {
        /* abaikan */
      }
    }
    const { theme, glass, accent, motion, thumbPref, keepAwake, perf, textSize, font } = { ...get(), ...p };
    const s: Persisted = { theme, glass, accent, motion, thumbPref, keepAwake, perf, textSize, font };
    if (p.theme !== undefined && p.theme !== get().theme) animateTheme();
    apply(s);
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* penyimpanan penuh/diblokir */
    }
    set({ ...s, thumbQ: resolveQ(s.thumbPref), perfResolved: resolvePerf(s.perf) });
  },
}));
