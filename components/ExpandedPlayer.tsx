'use client';
import { AlignCenter, ChevronDown, Heart, ListMusic, Loader2, Maximize, MoreVertical, Moon, Music2, RefreshCw, Repeat, Repeat1, Settings, Shuffle, Rewind, FastForward, Volume1, Volume2, VolumeX } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { thumbOf } from '@/lib/tracks';
import { useLibrary } from '@/stores/library';
import { usePlayer } from '@/stores/player';
import { useSlot } from '@/stores/slot';
import { toast } from '@/stores/toast';
import { useUI } from '@/stores/ui';
import AmbientBg from './AmbientBg';
import Artwork from './Artwork';
import Marquee from './Marquee';
import NowPlayingArt from './NowPlayingArt';
import { PlayPauseButton, SeekBar, VolumeControl, VolumeRow } from './PlayerControls';
import Visualizer from './Visualizer';

const EqualizerPanel = dynamic(() => import('./EqualizerPanel'), { ssr: false });
const LyricsPanel = dynamic(() => import('./LyricsPanel'), { ssr: false });

const SLEEP_MIN = [15, 30, 45, 60];
type Sheet = 'sleep' | 'more' | 'eq' | null;

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SLOP = 8; // ambang px sebelum gerakan dianggap swipe
const OPEN_MS = 400;
const CLOSE_MS = 300;

const reducedMotion = () => {
  const m = document.documentElement.dataset.motion;
  return m === 'off' || (m !== 'on' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};
/** Posisi Y (px) elemen saat ini, termasuk yang sedang dianimasikan WAAPI. */
const currentY = (el: HTMLElement) => {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(t).m42;
  } catch {
    return 0;
  }
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Panel anak dimuat lebih awal saat browser idle supaya tombol Lirik / Equalizer langsung responsif.
let warmed = false;
const warm = () => {
  if (warmed || typeof window === 'undefined') return;
  warmed = true;
  const run = () => {
    void import('./LyricsPanel');
    void import('./EqualizerPanel');
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run);
  else setTimeout(run, 1500);
};

/** Tombol kaca di strip kontrol video (volume, lirik/CC, pengaturan, layar penuh). */
function StripBtn({ label, onClick, on, children }: { label: string; onClick: () => void; on?: boolean; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={on} data-tip={label} className="glass-btn h-10 w-10">
      {children}
    </button>
  );
}

export default function ExpandedPlayer() {
  const expanded = usePlayer((s) => s.expanded);
  const track = usePlayer((s) => s.queue[s.index]);
  const index = usePlayer((s) => s.index);
  const total = usePlayer((s) => s.queue.length);
  const status = usePlayer((s) => s.status);
  const error = usePlayer((s) => s.error);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const p = usePlayer.getState;
  const fav = useLibrary((s) => (track ? s.favorites.some((f) => f.id === track.id) : false));
  const slotRef = useCallback((el: HTMLElement | null) => useSlot.getState().set('full', el), []);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [volOpen, setVolOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(false); // lagu bersampul: false = sampul album, true = video YouTube
  const [fsOk, setFsOk] = useState(false);
  const [sleep, setSleep] = useState<{ end: number | null; trackId: string | null } | null>(null);
  const tid = track?.id;

  // `mounted` = DOM pemutar ada (termasuk selama animasi keluar). `expanded` (store) = niat pengguna.
  // Dipisah agar animasi keluar bisa selesai sebelum DOM dibongkar, dan layout tidak berubah di tengah animasi.
  const [mounted, setMounted] = useState(false);
  if (expanded && track && !mounted) setMounted(true);
  const sheetRef = useRef<HTMLDivElement>(null);
  const anim = useRef<Animation | null>(null);
  const shown = useRef(false); // animasi masuk sudah dijalankan untuk sesi buka ini
  const skipExit = useRef(false); // penutupan sudah ditangani gesture drag
  const suppress = useRef(false); // abaikan klik yang menyusul setelah drag
  const g = useRef({ id: -1, x: 0, y: 0, ly: 0, lt: 0, v: 0, on: false, drag: false });

  useEffect(() => {
    if (track) warm();
  }, [track]);

  useEffect(() => {
    if (!track && mounted) {
      shown.current = false;
      setMounted(false);
    }
  }, [track, mounted]);

  useEffect(() => {
    const d = document as Document & { webkitFullscreenEnabled?: boolean };
    setFsOk(!!(d.fullscreenEnabled || d.webkitFullscreenEnabled));
  }, []);

  // Timer tidur: jeda musik setelah N menit, atau begitu lagu berganti ("setelah lagu ini").
  const stopNow = useCallback(() => {
    const s = usePlayer.getState();
    if (s.status === 'playing' || s.status === 'loading') s.toggle();
    setSleep(null);
    toast('Timer tidur: musik dijeda');
  }, []);
  useEffect(() => {
    if (!sleep?.end) return;
    const t = setTimeout(stopNow, Math.max(0, sleep.end - Date.now()));
    return () => clearTimeout(t);
  }, [sleep, stopNow]);
  useEffect(() => {
    if (sleep?.trackId && tid && tid !== sleep.trackId) stopNow();
  }, [tid, sleep, stopNow]);

  // Mode sampul album: lagu YouTube yang punya sampul (Spotify) tampil sebagai kotak 1:1, iframe tetap hidup di bawahnya.
  const artMode = mounted && !!track && track.source === 'youtube' && !!track.thumb && !showVideo;
  useEffect(() => {
    useSlot.getState().setArt(artMode);
    return () => useSlot.getState().setArt(false);
  }, [artMode]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || usePlayer.getState().queueOpen) return;
      if (volOpen) setVolOpen(false);
      else if (sheet) setSheet(null);
      else if (lyricsOpen) setLyricsOpen(false);
      else usePlayer.getState().setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [mounted, lyricsOpen, sheet, volOpen]);

  /**
   * Animasi sheet dengan Web Animations API: hanya `transform` (+ opacity saat membuka) sehingga dijalankan compositor,
   * tidak membebani main thread. `from`/`to` dalam px; dimulai dari posisi jari saat drag dilepas.
   */
  const settle = (from: number, to: number, ms: number, opts?: { fade?: boolean; onEnd?: () => void }) => {
    const el = sheetRef.current;
    if (!el) return;
    anim.current?.cancel();
    anim.current = null;
    const rest = to ? `translate3d(0,${to}px,0)` : '';
    const finish = () => {
      anim.current = null;
      el.style.transform = rest;
      delete el.dataset.moving;
      useSlot.getState().setMoving(false);
      opts?.onEnd?.();
    };
    if (typeof el.animate !== 'function' || reducedMotion() || from === to) return finish();
    el.dataset.moving = '';
    useSlot.getState().setMoving(true);
    el.style.transform = `translate3d(0,${from}px,0)`;
    const frames: Keyframe[] = [
      { transform: `translate3d(0,${from}px,0)`, opacity: opts?.fade ? 0.55 : 1 },
      { transform: `translate3d(0,${to}px,0)`, opacity: 1 },
    ];
    const a = el.animate(frames, { duration: ms, easing: EASE, fill: 'forwards' });
    anim.current = a;
    a.onfinish = () => {
      if (anim.current !== a) return;
      el.style.transform = rest; // pegang posisi akhir sebelum animasi dilepas → tidak ada kedipan
      a.cancel();
      finish();
    };
  };

  const unmount = () => {
    shown.current = false;
    setMounted(false);
  };

  // Masuk: tumbuh dari posisi Mini Player. Keluar (tombol / Esc / judul): turun halus. Buka lagi saat sedang menutup: lanjut dari posisi sekarang.
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!mounted || !el) return;
    const h = window.innerHeight;
    if (expanded) {
      if (shown.current) {
        settle(currentY(el), 0, CLOSE_MS);
      } else {
        shown.current = true;
        useUI.getState().setMiniHidden(false); // Mini Player yang sebelumnya digeser ke bawah kembali ke posisinya saat pemutar ditutup
        const mini = document.querySelector<HTMLElement>('[data-mini-bar]');
        const r = mini?.getBoundingClientRect();
        const top = r && r.height > 0 ? r.top : h; // elemen fixed: offsetParent selalu null, jadi cek lewat ukuran
        settle(clamp(top, h * 0.4, h), 0, OPEN_MS, { fade: true });
      }
    } else if (shown.current) {
      if (skipExit.current) {
        skipExit.current = false; // gesture drag sudah menjalankan animasi keluar
        return;
      }
      settle(currentY(el), h, CLOSE_MS, { onEnd: unmount });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, mounted]);

  // Bersihkan bila dibongkar di tengah animasi.
  useEffect(
    () => () => {
      anim.current?.cancel();
      useSlot.getState().setMoving(false);
    },
    [],
  );

  if (!mounted || !track) return null;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const isYT = track.source === 'youtube';
  const playing = status === 'playing';
  const VolIcon = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  const art = thumbOf(track, 'low');
  const fmtLabel = status === 'loading' ? 'Memuat…' : isYT ? 'CupTune' : 'Lokal';

  const share = async () => {
    if (!isYT || !(track.videoId || track.spotifyId)) return toast('Lagu dari berkas lokal tidak bisa dibagikan', 'err');
    const url = track.videoId ? `https://www.youtube.com/watch?v=${track.videoId}` : `https://open.spotify.com/track/${track.spotifyId}`;
    try {
      if (navigator.share) await navigator.share({ title: track.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Tautan disalin');
      }
    } catch {
      /* dibatalkan pengguna */
    }
  };

  const fullscreen = () => {
    const host = document.getElementById('yt-host') as (HTMLElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!host) return;
    try {
      if (host.requestFullscreen) void host.requestFullscreen();
      else host.webkitRequestFullscreen?.();
    } catch {
      toast('Layar penuh tidak tersedia di perangkat ini', 'err');
    }
  };

  /*
   * Gestur (Pointer Events):
   *  - geser ke bawah (lirik tertutup): sheet mengikuti jari 1:1 lewat transform langsung (tanpa React state / re-render);
   *    dilepas → selesai ke bawah (tutup) atau kembali ke atas, berdasarkan jarak & kecepatan.
   *  - geser ke bawah (lirik terbuka): tutup lirik.   - geser ke atas (lirik tertutup): buka lirik.
   */
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    const t = e.target as HTMLElement;
    if (!e.currentTarget.contains(t)) return; // event dari portal (backdrop sheet) ikut menggelembung lewat React: abaikan
    if (t.closest('input,[data-lyrics],[data-noswipe]')) return;
    Object.assign(g.current, { id: e.pointerId, x: e.clientX, y: e.clientY, ly: e.clientY, lt: e.timeStamp, v: 0, on: false, drag: false });
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy)) return void (s.id = -1); // gerak horizontal: bukan gestur ini
      if (Math.abs(dy) < SLOP) return;
      s.on = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* pointer sudah tidak aktif */
      }
    }
    const dt = e.timeStamp - s.lt;
    if (dt > 0) s.v = (e.clientY - s.ly) / dt; // px/ms, + = ke bawah
    s.ly = e.clientY;
    s.lt = e.timeStamp;
    if (lyricsOpen || dy <= SLOP) return; // yang mengikuti jari hanya penutupan pemutar
    const el = sheetRef.current;
    if (!el) return;
    if (!s.drag) {
      s.drag = true;
      anim.current?.cancel();
      anim.current = null;
      el.dataset.moving = '';
      useSlot.getState().setMoving(true);
    }
    el.style.transform = `translate3d(0,${dy - SLOP}px,0)`;
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    s.id = -1;
    if (!s.on) return;
    s.on = false;
    suppress.current = true;
    setTimeout(() => (suppress.current = false), 80);
    const dy = e.clientY - s.y;
    const el = sheetRef.current;
    if (s.drag && el) {
      s.drag = false;
      const y = Math.max(0, dy - SLOP);
      const h = window.innerHeight;
      if (y > h * 0.2 || (s.v > 0.55 && y > 24)) {
        // Lanjutkan ke bawah dengan kecepatan jari; store diperbarui lebih dulu supaya Mini Player & state lain sinkron.
        skipExit.current = true;
        p().setExpanded(false);
        settle(y, h, clamp((h - y) / Math.max(s.v, 0.9), 200, 340), { onEnd: unmount });
      } else {
        settle(y, 0, CLOSE_MS);
      }
      return;
    }
    if (Math.abs(dy) < 70 || Math.abs(dy) < Math.abs(e.clientX - s.x) * 1.5) return;
    if (dy < 0 && !lyricsOpen) setLyricsOpen(true);
    else if (dy > 0 && lyricsOpen) setLyricsOpen(false);
  };
  const onCancel = () => {
    const s = g.current;
    const el = sheetRef.current;
    if (s.drag && el) settle(currentY(el), 0, CLOSE_MS);
    s.id = -1;
    s.on = false;
    s.drag = false;
  };

  const likeBtn = (cls: string) => (
    <button onClick={() => useLibrary.getState().toggleFavorite(track)} aria-label={fav ? 'Hapus dari favorit' : 'Tambah ke favorit'} aria-pressed={fav} data-tip={fav ? 'Hapus favorit' : 'Favorit'} className={`lg-btn ${cls}`}>
      <Heart key={String(fav)} size={22} fill={fav ? 'currentColor' : 'none'} className={fav ? 'animate-heart' : ''} aria-hidden="true" />
    </button>
  );

  const sheetRow = 'glass-row';

  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="false"
      aria-label="Sedang diputar"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onClickCapture={(e) => {
        if (suppress.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{ touchAction: 'none' }}
      className="player-dark player-sheet fixed inset-0 z-[60] overflow-hidden overscroll-none bg-tone-bg text-tone-on"
    >
      {/* Latar dinamis: sampul kecil diperbesar lewat transform (halus tanpa filter blur) + gradien warna dominan */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {art && <AmbientBg src={art} />}
        <div
          key={`g-${track.id}`}
          className="absolute inset-0 animate-fade"
          style={{ background: 'radial-gradient(110% 40% at 50% -5%, rgb(var(--cover) / 0.18), transparent 70%), linear-gradient(180deg, rgb(0 0 0 / 0.5) 0%, rgb(0 0 0 / 0.68) 45%, rgb(0 0 0 / 0.82) 100%)' }}
        />
      </div>

      <div className="relative mx-auto flex h-full max-w-md flex-col px-[23px] pb-[calc(env(safe-area-inset-bottom,0px)+1.6rem)] pt-[calc(max(env(safe-area-inset-top,0px),2.5rem)+0.875rem)] md:max-w-lg">
        {/* ───── A. Header: teks saja di tengah (ketuk judul = perkecil pemutar) ───── */}
        <header className="text-center">
          <button onClick={() => p().setExpanded(false)} aria-label="Perkecil pemutar" className="block w-full">
            <h1 className="truncate text-[26px] font-normal leading-[1.2]">{lyricsOpen ? 'Lirik' : 'Sedang Diputar'}</h1>
            <p className="truncate text-[21px] leading-[1.3] text-white/60">Antrean · {index + 1} dari {total}</p>
          </button>
        </header>

        {/* ───── B. Video / sampul + C. info lagu ───── */}
        <div className={lyricsOpen ? 'mt-3 flex items-center gap-3' : `flex min-h-0 flex-1 flex-col ${artMode ? '' : 'justify-center'} gap-[30px] py-[30px] short:gap-2 short:py-2`}>
          {artMode ? (
            lyricsOpen ? (
              <div className="shrink-0">
                <NowPlayingArt track={track} compact slotRef={slotRef} />
              </div>
            ) : (
              <div className="art-stage min-h-0 flex-1">
                <NowPlayingArt track={track} playing={playing} busy={status === 'loading'} slotRef={slotRef} />
              </div>
            )
          ) : isYT ? (
            <div className={lyricsOpen ? 'shrink-0' : 'relative w-full'}>
              <div className={`lg overflow-hidden ${lyricsOpen ? 'rounded-2xl p-1' : `rounded-[1.9rem] p-1.5 ${playing ? 'shadow-[0_0_36px_-10px_rgb(var(--cover)/0.55)]' : ''}`}`}>
                {/* Slot: iframe YouTube ditempatkan persis di atas elemen ini oleh PlayerEngine */}
                <div ref={slotRef} className={`overflow-hidden bg-black/50 ${lyricsOpen ? 'aspect-video w-28 rounded-xl' : 'aspect-video w-full rounded-[1.5rem]'}`}>
                  <Artwork track={track} size={448} className="!h-full !w-full !rounded-none" />
                </div>
                {!lyricsOpen && (
                  <div className="relative flex items-center justify-between gap-1 px-1 pb-0.5 pt-1.5">
                    <StripBtn label={muted ? 'Aktifkan suara' : 'Volume'} on={volOpen} onClick={() => setVolOpen((v) => !v)}>
                      <VolIcon size={19} aria-hidden="true" />
                    </StripBtn>
                    <div className="flex items-center gap-1">
                      <StripBtn label={lyricsOpen ? 'Sembunyikan lirik' : 'Lirik / subtitle'} on={lyricsOpen} onClick={() => setLyricsOpen(true)}>
                        <AlignCenter size={19} aria-hidden="true" />
                      </StripBtn>
                      <StripBtn label="Pengaturan pemutar" onClick={() => setSheet('more')}>
                        <Settings size={19} aria-hidden="true" />
                      </StripBtn>
                      {fsOk && (
                        <StripBtn label="Layar penuh" onClick={fullscreen}>
                          <Maximize size={19} aria-hidden="true" />
                        </StripBtn>
                      )}
                    </div>
                    {volOpen && (
                      <>
                        <button aria-label="Tutup volume" className="fixed inset-0 z-10 cursor-default" onClick={() => setVolOpen(false)} />
                        <div data-noswipe className="glass-pop absolute left-1 top-full z-20 mt-2 w-60 p-2" style={{ transformOrigin: 'top left' }}>
                          <VolumeControl />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={lyricsOpen ? 'shrink-0' : 'mx-auto w-full max-w-[320px] short:max-w-[200px]'}>
              <div className={`lg ${lyricsOpen ? 'rounded-2xl p-1' : `rounded-[2rem] p-2 ${playing ? 'shadow-[0_0_36px_-10px_rgb(var(--cover)/0.55)]' : ''}`}`}>
                <div
                  className={`relative flex aspect-square items-center justify-center overflow-hidden text-tone-bg/80 ${lyricsOpen ? 'w-14 rounded-xl' : 'w-full rounded-[1.5rem]'}`}
                  style={{ background: 'linear-gradient(145deg, rgb(var(--cover)), rgb(var(--cover2)))' }}
                >
                  <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_80%_at_15%_-10%,rgb(255_255_255/0.4),transparent_55%)]" />
                  <Music2 size={lyricsOpen ? 24 : 88} aria-hidden="true" />
                </div>
              </div>
            </div>
          )}
          {!isYT && !lyricsOpen && <Visualizer />}

          {/* Info lagu: judul berjalan + artis di kiri; opsi & favorit di kanan */}
          <div className={`flex min-w-0 items-center gap-3.5 ${lyricsOpen ? 'flex-1' : ''}`}>
            <div key={track.id} className={`min-w-0 flex-1 ${lyricsOpen ? '' : 'animate-rise'}`}>
              {lyricsOpen ? (
                <h2 className="line-clamp-1 text-sm font-semibold leading-tight">{track.title}</h2>
              ) : (
                <Marquee text={track.title} className="text-[25px] font-semibold leading-[1.3]" />
              )}
              <p className={`truncate ${lyricsOpen ? 'text-xs text-white/80' : 'text-[22px] leading-[1.3] text-white/90'}`}>{track.artist}</p>
            </div>
            <button onClick={() => setSheet('more')} aria-label="Opsi lainnya" data-tip="Lainnya" className={`lg-btn ${lyricsOpen ? '!h-10 !w-10' : '!h-[45px] !w-[45px]'}`}>
              <MoreVertical size={lyricsOpen ? 18 : 20} aria-hidden="true" />
            </button>
            {likeBtn(lyricsOpen ? '!h-10 !w-10' : '!h-[45px] !w-[45px]')}
          </div>
        </div>

        {lyricsOpen && <LyricsPanel onClose={() => setLyricsOpen(false)} />}

        {status === 'error' && error && (
          <div role="alert" className="lg mb-2 flex items-center justify-between gap-3 rounded-2xl !border-red-400/40 p-3 text-sm">
            <span className="text-red-300">{error}</span>
            <button onClick={() => p().retry()} className="glass-btn h-9 shrink-0 gap-1.5 px-3 font-medium">
              <RefreshCw size={14} aria-hidden="true" /> Ulangi
            </button>
          </div>
        )}

        {/* ───── D. Progres + waktu ───── */}
        <div className={lyricsOpen ? 'mt-2' : '-mx-0.5 -mt-3 short:mt-0'}>
          <SeekBar
            flat
            middle={
              <span className="lg inline-flex h-[29px] items-center gap-1.5 rounded-md px-3 text-[15px] text-white/80">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2" />
                </svg>
                {fmtLabel}
              </span>
            }
          />
        </div>

        {/* ───── E. Kontrol utama ───── */}
        <div className="mt-3 flex items-center justify-center gap-[27px] short:mt-0">
          <button onClick={() => p().prev()} aria-label="Lagu sebelumnya" className="flex h-20 w-20 items-center justify-center text-white transition-transform active:scale-90">
            <Rewind size={34} fill="currentColor" aria-hidden="true" />
          </button>
          <PlayPauseButton size="plain" />
          <button onClick={() => p().next()} aria-label="Lagu berikutnya" className="flex h-20 w-20 items-center justify-center text-white transition-transform active:scale-90">
            <FastForward size={34} fill="currentColor" aria-hidden="true" />
          </button>
        </div>

        {status === 'error' && error && (
          <div role="alert" className="lg mt-2 flex items-center justify-between gap-3 rounded-2xl !border-red-400/40 p-3 text-sm">
            <span className="text-red-300">{error}</span>
            <button onClick={() => p().retry()} className="glass-btn h-9 shrink-0 gap-1.5 px-3 font-medium">
              <RefreshCw size={14} aria-hidden="true" /> Ulangi
            </button>
          </div>
        )}

        {/* ───── F. Volume ───── */}
        {!lyricsOpen && (
          <div className="mt-1 short:mt-0">
            <VolumeRow />
          </div>
        )}

        {/* ───── G. Toolbar: antrean · lirik · timer tidur  |  kapsul acak + ulangi ───── */}
        <div className="-mx-1 mt-[18px] flex items-center justify-between short:mt-1">
          <div className="flex items-center gap-1">
            <button onClick={() => p().setQueueOpen(true)} aria-label={`Buka antrean, ${total} lagu`} data-tip="Antrean" data-tip-up className="lg-btn !h-10 !w-10">
              <ListMusic size={19} aria-hidden="true" />
            </button>
            <button onClick={() => setLyricsOpen((v) => !v)} aria-label={lyricsOpen ? 'Sembunyikan lirik' : 'Tampilkan lirik'} aria-pressed={lyricsOpen} data-tip="Lirik" data-tip-up className="lg-btn !h-10 !w-10">
              <AlignCenter size={19} aria-hidden="true" />
            </button>
            <button onClick={() => setSheet('sleep')} aria-label={sleep ? 'Timer tidur aktif' : 'Timer tidur'} aria-pressed={!!sleep} data-tip="Timer tidur" data-tip-up className="lg-btn !h-10 !w-10">
              <Moon size={19} aria-hidden="true" />
            </button>
          </div>
          <div className="lg flex h-10 items-center rounded-full px-1 text-white">
            <button onClick={() => p().toggleShuffle()} aria-label="Acak" aria-pressed={shuffle} data-tip="Acak" data-tip-up className="flex h-10 w-14 items-center justify-center rounded-full transition-transform active:scale-90 aria-pressed:text-accent">
              <Shuffle size={19} aria-hidden="true" />
            </button>
            <button
              onClick={() => p().cycleRepeat()}
              aria-label={repeat === 'off' ? 'Ulangi: mati' : repeat === 'all' ? 'Ulangi: semua' : 'Ulangi: satu lagu'}
              aria-pressed={repeat !== 'off'}
              data-tip="Ulangi"
              data-tip-up
              className="flex h-10 w-14 items-center justify-center rounded-full transition-transform active:scale-90 aria-pressed:text-accent"
            >
              <RepeatIcon size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Sheet dirender lewat portal agar selalu di atas iframe YouTube (z-70) */}
      {sheet &&
        createPortal(
          <div className="fixed inset-0 z-[85] flex animate-fade items-end justify-center bg-black/50 md:items-center" onClick={() => setSheet(null)}>
            <div
              data-noswipe
              role="dialog"
              aria-modal="true"
              aria-label={sheet === 'sleep' ? 'Timer tidur' : sheet === 'eq' ? 'Equalizer' : 'Pengaturan pemutar'}
              onClick={(e) => e.stopPropagation()}
              className="glass-sheet no-scrollbar max-h-[88dvh] w-full max-w-md animate-sheet-up overflow-y-auto rounded-t-[2rem] p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-fg md:animate-pop md:rounded-[2rem]"
            >
              {sheet === 'eq' ? (
                <EqualizerPanel isLocal={!isYT} />
              ) : sheet === 'sleep' ? (
                <>
                  <h3 className="mb-1 text-lg font-semibold">Timer tidur</h3>
                  <p className="mb-4 text-sm text-muted">
                    {sleep ? (sleep.end ? `Musik dijeda pukul ${new Date(sleep.end).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}.` : 'Musik dijeda setelah lagu ini.') : 'Jeda musik otomatis setelah waktu yang dipilih.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {SLEEP_MIN.map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          setSleep({ end: Date.now() + m * 60_000, trackId: null });
                          setSheet(null);
                          toast(`Timer tidur ${m} menit aktif`);
                        }}
                        className="glass-btn h-12 !rounded-2xl font-medium"
                      >
                        {m} menit
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setSleep({ end: null, trackId: track.id });
                        setSheet(null);
                        toast('Musik dijeda setelah lagu ini');
                      }}
                      className="glass-btn col-span-2 h-12 !rounded-2xl font-medium"
                    >
                      Setelah lagu ini
                    </button>
                    {sleep && (
                      <button
                        onClick={() => {
                          setSleep(null);
                          setSheet(null);
                          toast('Timer tidur dimatikan');
                        }}
                        className="glass-btn col-span-2 h-12 !rounded-2xl font-medium text-red-300"
                      >
                        Matikan timer
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h3 className="mb-3 text-lg font-semibold">Pengaturan pemutar</h3>
                  <div className="glass mb-3 rounded-2xl px-3 py-1">
                    <VolumeControl />
                  </div>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => {
                        setSheet(null);
                        void share();
                      }}
                      className={sheetRow}
                    >
                      Bagikan
                    </button>
                    <button
                      onClick={() => {
                        setSheet(null);
                        setLyricsOpen(true);
                      }}
                      className={sheetRow}
                    >
                      Lirik
                    </button>
                    <button onClick={() => setSheet('eq')} className={sheetRow}>
                      Equalizer
                    </button>
                    <button onClick={() => setSheet('sleep')} className={sheetRow}>
                      Timer tidur{sleep ? ' · aktif' : ''}
                    </button>
                    {isYT && !!track.thumb && (
                      <button
                        onClick={() => {
                          setShowVideo((v) => !v);
                          setSheet(null);
                        }}
                        className={sheetRow}
                      >
                        {showVideo ? 'Tampilkan sampul album' : 'Tampilkan video'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSheet(null);
                        useUI.getState().openAddTo(track);
                      }}
                      className={sheetRow}
                    >
                      Tambah ke playlist
                    </button>
                    <button
                      onClick={() => {
                        setSheet(null);
                        useUI.getState().openMenu(track);
                      }}
                      className={sheetRow}
                    >
                      Menu lagu lainnya
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
