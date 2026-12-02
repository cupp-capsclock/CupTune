import { create } from 'zustand';

// Tempat iframe YouTube ditampilkan: slot mini-player atau slot player penuh.
// art = true: Now Playing menampilkan sampul album (iframe tetap dirender di bawahnya, transparan,
// supaya pemutaran tidak terganggu).
export const useSlot = create<{
  mini: HTMLElement | null;
  full: HTMLElement | null;
  art: boolean;
  moving: boolean; // pemutar penuh sedang beranimasi / digeser: iframe harus mengikuti posisi slot tiap frame
  set: (k: 'mini' | 'full', el: HTMLElement | null) => void;
  setArt: (v: boolean) => void;
  setMoving: (v: boolean) => void;
}>((set) => ({
  mini: null,
  full: null,
  art: false,
  moving: false,
  set: (k, el) => set({ [k]: el } as { mini: HTMLElement | null } | { full: HTMLElement | null }),
  setArt: (v) => set((s) => (s.art === v ? s : { art: v })),
  setMoving: (v) => set((s) => (s.moving === v ? s : { moving: v })),
}));
