'use client';
import { MoreVertical } from 'lucide-react';
import { useMemo } from 'react';
import { fmtTime } from '@/lib/format';
import type { Track } from '@/lib/types';
import { usePlayer } from '@/stores/player';
import { useUI } from '@/stores/ui';
import type { MenuAction } from '@/stores/ui';
import Artwork from './Artwork';
import { NowBars } from './TrackRow';

const PER_PAGE = 4;
const PAGE = 'w-[calc(100%-2.5rem)] shrink-0 md:w-[26rem]';

/** Baris lagu compact: sampul 48px, judul, artis • durasi, menu tiga titik. Tanpa kotak per lagu. */
export function CompactRow({ track, onPlay, extra }: { track: Track; onPlay: () => void; extra?: MenuAction[] }) {
  const active = usePlayer((s) => s.queue[s.index]?.id === track.id);
  const playing = usePlayer((s) => s.status === 'playing');
  return (
    <div className="flex h-14 items-center">
      <button onClick={onPlay} aria-label={`Putar ${track.title} oleh ${track.artist}`} className="y-press flex min-w-0 flex-1 items-center gap-3 text-left">
        <Artwork track={track} size={48} className="!rounded-md" />
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[15px] font-medium leading-5 ${active ? 'text-lav' : 'text-ytext'}`}>{track.title}</span>
          <span className="block truncate text-[13px] leading-[18px] text-ysub">
            {track.artist}
            {track.durationSec ? ` • ${fmtTime(track.durationSec)}` : ''}
          </span>
        </span>
        {active && playing && <NowBars />}
      </button>
      <button onClick={() => useUI.getState().openMenu(track, extra)} aria-label={`Menu untuk ${track.title}`} className="y-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ysub">
        <MoreVertical size={20} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Daftar vertikal per halaman (4 baris), halaman berikutnya mengintip dari kanan dan bisa digeser. */
export function TrackPages({ tracks }: { tracks: Track[] }) {
  const pages = useMemo(() => {
    const out: { t: Track; i: number }[][] = [];
    tracks.forEach((t, i) => {
      if (i % PER_PAGE === 0) out.push([]);
      out[out.length - 1].push({ t, i });
    });
    return out;
  }, [tracks]);
  return (
    <>
      {pages.map((rows, p) => (
        <div key={p} className={PAGE}>
          {rows.map(({ t, i }) => (
            <CompactRow key={t.id} track={t} onPlay={() => usePlayer.getState().playTracks(tracks, i)} />
          ))}
        </div>
      ))}
    </>
  );
}

export function TrackPagesSkeleton() {
  return (
    <div className={PAGE} aria-hidden="true">
      {Array.from({ length: PER_PAGE }, (_, i) => (
        <div key={i} className="flex h-14 items-center gap-3">
          <div className="y-skel h-12 w-12 rounded-md" />
          <div className="flex-1 space-y-2">
            <div className="y-skel h-3 w-3/5 rounded-full" />
            <div className="y-skel h-3 w-2/5 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
