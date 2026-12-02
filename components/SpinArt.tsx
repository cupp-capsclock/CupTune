'use client';
import { Music2 } from 'lucide-react';
import { memo, useState } from 'react';
import { thumbOf } from '@/lib/tracks';
import type { Track } from '@/lib/types';
import { useSettings } from '@/stores/settings';

/**
 * Sampul bulat yang berputar 360° (CSS rotate, linear) saat `playing`. Saat jeda animasi berhenti di sudut terakhir
 * dan berlanjut dari sana. Animasi tidak dibuat ulang saat state berubah (hanya animation-play-state);
 * ganti lagu = elemen baru lewat `key` pemanggil, jadi putaran mulai dari awal.
 */
function SpinArt({ track, playing, size = 44 }: { track: Track; playing: boolean; size?: number }) {
  const q = useSettings((s) => s.thumbQ);
  const [bad, setBad] = useState(false);
  const src = thumbOf(track, q);
  return (
    <span
      data-playing={playing}
      className="spin-art relative block shrink-0 overflow-hidden rounded-full bg-surface2 shadow-[0_0_0_1px_rgb(255_255_255/0.25)]"
      style={{ width: size, height: size }}
    >
      {src && !bad ? (
        <img src={src} alt="" decoding="async" draggable={false} onError={() => setBad(true)} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-muted">
          <Music2 size={Math.round(size * 0.4)} aria-hidden="true" />
        </span>
      )}
    </span>
  );
}

export default memo(SpinArt);
