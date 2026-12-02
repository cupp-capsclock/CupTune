'use client';
import { Loader2, Music2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { thumbOf } from '@/lib/tracks';
import type { Track } from '@/lib/types';

/**
 * Sampul album persegi (1:1) untuk Now Playing: sebesar mungkin di area yang tersedia (lihat .art-square di
 * globals.css), di tengah, tanpa dipotong (object-fit: contain). Menangani loading, error, dan sampul kosong.
 * `slotRef` dipasang di kotak ini: iframe YouTube (transparan) ditempatkan persis di atasnya oleh PlayerEngine.
 */
export default function NowPlayingArt({
  track,
  playing = false,
  busy = false,
  compact = false,
  slotRef,
}: {
  track: Track;
  playing?: boolean;
  busy?: boolean;
  compact?: boolean;
  slotRef?: (el: HTMLElement | null) => void;
}) {
  const src = thumbOf(track, 'high');
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(src ? 'loading' : 'error');
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setState(src ? 'loading' : 'error');
    const el = img.current;
    if (src && el?.complete) setState(el.naturalWidth > 0 ? 'ok' : 'error'); // sudah di-cache
  }, [src]);

  return (
    <div
      ref={slotRef}
      className={`relative overflow-hidden bg-white/5 ring-1 ring-white/10 transition-shadow duration-500 ${
        compact ? 'h-16 w-16 rounded-xl' : 'art-square rounded-3xl'
      }`}
      style={{ boxShadow: compact ? undefined : `0 26px 60px -22px rgb(var(--cover) / ${playing ? 0.7 : 0.4}), 0 8px 24px -12px rgb(0 0 0 / 0.6)` }}
    >
      {state === 'loading' && <span aria-hidden="true" className="skeleton absolute inset-0" />}
      {src && state !== 'error' && (
        <img
          ref={img}
          key={src}
          src={src}
          alt={`Sampul album ${track.album ?? track.title}`}
          decoding="async"
          draggable={false}
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={`absolute inset-0 h-full w-full select-none object-contain transition-[opacity,transform] duration-500 ease-out ${state === 'ok' ? 'scale-100 opacity-100' : 'scale-[0.96] opacity-0'}`}
        />
      )}
      {state === 'error' && (
        <div
          role="img"
          aria-label="Sampul tidak tersedia"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-tone-bg/80"
          style={{ background: 'linear-gradient(145deg, rgb(var(--cover)), rgb(var(--cover2)))' }}
        >
          <Music2 size={compact ? 22 : 72} aria-hidden="true" />
          {!compact && <span className="text-xs font-medium opacity-80">Sampul tidak tersedia</span>}
        </div>
      )}
      {busy && !compact && (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/25">
          <Loader2 size={34} className="animate-spin text-white/90" />
        </span>
      )}
    </div>
  );
}
