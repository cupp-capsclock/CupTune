'use client';
import { Music2, SkipBack, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { usePlayer } from '@/stores/player';
import { useSlot } from '@/stores/slot';
import { useUI } from '@/stores/ui';
import SpinArt from './SpinArt';
import { PlayPauseButton, ProgressLine, VolumeControl } from './PlayerControls';
import { NowBars } from './TrackRow';

const SLOP = 8; // ambang px sebelum gerakan dianggap swipe
const DISMISS = 56; // jarak geser ke bawah untuk menyembunyikan / ke atas untuk membuka

export default function MiniPlayer() {
  const track = usePlayer((s) => s.queue[s.index]);
  const status = usePlayer((s) => s.status);
  const error = usePlayer((s) => s.error);
  const setExpanded = usePlayer((s) => s.setExpanded);
  const next = usePlayer((s) => s.next);
  const prev = usePlayer((s) => s.prev);
  const slotRef = useCallback((el: HTMLElement | null) => useSlot.getState().set('mini', el), []);

  const bar = useRef<HTMLDivElement>(null);
  const g = useRef({ id: -1, x: 0, y: 0, on: false });
  const suppress = useRef(false);
  // Geser ke bawah = sembunyikan (musik tetap diputar). Disimpan di store agar bertahan saat komponen dilepas (Pengaturan).
  const hidden = useUI((s) => s.miniHidden);
  const setHidden = useUI((s) => s.setMiniHidden);
  const trackId = track?.id;
  const prevTrack = useRef(trackId);
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevTrack.current !== trackId) setHidden(false); // lagu baru → tampil lagi
    prevTrack.current = trackId;
  }, [trackId, setHidden]);
  useEffect(() => {
    if (prevStatus.current !== 'loading' && status === 'loading') setHidden(false); // mulai memutar lagi → tampil lagi
    prevStatus.current = status;
  }, [status, setHidden]);

  if (!track) return null;
  const sub = status === 'error' && error ? error : status === 'loading' ? 'Memuat…' : track.artist;
  const playing = status === 'playing';

  const reset = () => {
    const el = bar.current;
    if (!el) return;
    el.style.transition = 'transform .35s var(--ease-liquid), opacity .35s ease';
    el.style.transform = '';
    el.style.opacity = '';
  };

  /* Swipe vertikal (Pointer Events): hanya aktif setelah melewati ambang, jadi ketukan tombol tetap normal. */
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return; // desktop tidak memakai swipe
    Object.assign(g.current, { id: e.pointerId, x: e.clientX, y: e.clientY, on: false });
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy)) return void (s.id = -1);
      if (Math.abs(dy) < SLOP) return;
      s.on = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* pointer sudah tidak aktif */
      }
      if (bar.current) bar.current.style.transition = 'none';
    }
    const el = bar.current;
    if (!el) return;
    const y = dy > 0 ? dy : dy * 0.35; // ke atas lebih berat (membuka pemutar penuh)
    el.style.transform = `translateY(${y}px)`;
    el.style.opacity = String(dy > 0 ? Math.max(0.35, 1 - dy / 160) : 1);
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    s.id = -1;
    if (!s.on) return;
    s.on = false;
    suppress.current = true;
    setTimeout(() => (suppress.current = false), 60);
    const dy = e.clientY - s.y;
    reset();
    if (dy > DISMISS) setHidden(true);
    else if (dy < -DISMISS) setExpanded(true);
  };
  const onCancel = () => {
    if (g.current.on) reset();
    g.current.id = -1;
    g.current.on = false;
  };

  return (
    <>
      <div
        data-mini-bar
        aria-hidden={hidden || undefined}
        className={`fixed inset-x-3 mx-auto max-w-md bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] z-40 transition-[transform,opacity,visibility] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:bottom-4 md:left-[15.5rem] md:right-4 md:max-w-none ${
          hidden ? 'pointer-events-none invisible translate-y-[calc(100%+6rem)] opacity-0 md:pointer-events-auto md:visible md:translate-y-0 md:opacity-100' : ''
        }`}
      >
        <div
          ref={bar}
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
          className="glass-strong relative flex h-[60px] items-center gap-1 rounded-full pl-1.5 pr-2"
        >
          <ProgressLine />
          <button onClick={() => setExpanded(true)} aria-label={`Buka pemutar: ${track.title}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-full p-1 text-left">
            {/* Slot iframe YouTube (opacity 0 di mini) berada di bawah sampul; sampul bulat berputar saat diputar */}
            <span ref={track.source === 'youtube' ? slotRef : undefined} className="relative block h-11 w-11 shrink-0 rounded-full">
              <SpinArt key={track.id} track={track} playing={playing} size={44} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{track.title}</span>
              <span className={`block truncate text-xs ${status === 'error' ? 'text-red-400' : 'text-muted'}`}>{sub}</span>
            </span>
          </button>
          <button onClick={() => prev()} aria-label="Lagu sebelumnya" className="glass-btn !border-transparent !bg-transparent !shadow-none hidden h-10 w-10 md:inline-flex">
            <SkipBack size={20} fill="currentColor" aria-hidden="true" />
          </button>
          <PlayPauseButton size="sm" />
          <button onClick={() => next()} aria-label="Lagu berikutnya" className="glass-btn !border-transparent !bg-transparent !shadow-none h-10 w-10">
            <SkipForward size={20} fill="currentColor" aria-hidden="true" />
          </button>
          <VolumeControl className="ml-2 hidden w-36 lg:flex" />
        </div>
      </div>

      {/* Tombol pemulih: muncul setelah Mini Player digeser ke bawah. Musik tetap berjalan. */}
      {hidden && (
        <button
          onClick={() => setHidden(false)}
          aria-label={`Tampilkan kembali pemutar mini: ${track.title}`}
          data-tip="Tampilkan pemutar"
          data-tip-up
          className="glass-btn animate-orb-in fixed bottom-[calc(4rem+env(safe-area-inset-bottom)+1.25rem)] right-4 z-40 h-12 w-12 shadow-[0_0_26px_-4px_rgb(var(--cover)/0.7),inset_0_1px_0_rgb(255_255_255/0.4)] md:hidden"
        >
          {playing ? <NowBars /> : <Music2 size={20} aria-hidden="true" />}
        </button>
      )}
    </>
  );
}
