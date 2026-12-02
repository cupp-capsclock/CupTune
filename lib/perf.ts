// Deteksi kemampuan perangkat + pemantau FPS ringan. Hasilnya hanya mengubah atribut data-perf pada <html>;
// CSS yang menentukan efek mana yang dimatikan. Tidak bergantung pada user-agent.
export type PerfPref = 'auto' | 'full' | 'lite';
export const AUTO_KEY = 'cuptune:perf-auto'; // diisi 'lite' bila pemantau FPS menurunkan mode

export function supportsBackdrop(): boolean {
  return typeof CSS !== 'undefined' && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));
}

/** Petunjuk awal dari kemampuan yang dilaporkan browser (bukan dari user-agent). */
export function deviceHint(): 'full' | 'lite' {
  const n = navigator as Navigator & { deviceMemory?: number };
  if (!supportsBackdrop()) return 'lite';
  if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return 'lite';
  if (n.deviceMemory !== undefined && n.deviceMemory <= 2) return 'lite';
  if (n.hardwareConcurrency !== undefined && n.hardwareConcurrency <= 2) return 'lite';
  return 'full';
}

export function resolvePerf(pref: PerfPref): 'full' | 'lite' {
  if (pref !== 'auto') return pref;
  try {
    if (localStorage.getItem(AUTO_KEY) === 'lite') return 'lite';
  } catch {
    /* penyimpanan diblokir */
  }
  return deviceHint();
}

/**
 * Pantau FPS hanya selama ada interaksi (scroll/sentuh), lalu berhenti sendiri saat idle,
 * jadi tidak ada loop rAF permanen. Bila 3 jendela 1,5 dtk berturut-turut di bawah 40 fps, panggil onLow().
 */
export function startFpsGuard(onLow: () => void): () => void {
  let raf = 0;
  let activeUntil = 0;
  let winStart = 0;
  let frames = 0;
  let bad = 0;
  let done = false;

  const loop = (t: number) => {
    if (done) return;
    if (t > activeUntil || document.hidden) {
      raf = 0;
      winStart = 0;
      return;
    }
    if (!winStart) {
      winStart = t;
      frames = 0;
    }
    frames++;
    if (t - winStart >= 1500) {
      const fps = (frames * 1000) / (t - winStart);
      bad = fps < 40 ? bad + 1 : 0;
      frames = 0;
      winStart = t;
      if (bad >= 3) {
        done = true;
        stop();
        onLow();
        return;
      }
    }
    raf = requestAnimationFrame(loop);
  };
  const bump = () => {
    activeUntil = performance.now() + 4000;
    if (!raf && !done && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const opts: AddEventListenerOptions = { passive: true, capture: true };
  const events = ['scroll', 'touchmove', 'pointerdown'] as const;
  events.forEach((e) => window.addEventListener(e, bump, opts));
  function stop() {
    done = true;
    cancelAnimationFrame(raf);
    events.forEach((e) => window.removeEventListener(e, bump, opts));
  }
  bump();
  return stop;
}
