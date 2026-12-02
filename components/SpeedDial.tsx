'use client';
import { Music2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { thumbOf, shuffled } from '@/lib/tracks';
import type { Track } from '@/lib/types';
import { useLibrary } from '@/stores/library';
import { usePlayer } from '@/stores/player';
import { useSettings } from '@/stores/settings';
import { Section } from './Section';

type Cell =
  | { kind: 'item'; key: string; title: string; thumbs: string[]; href?: string; onClick?: () => void; label: string }
  | { kind: 'dice' };

const PER_PAGE = 9; // grid 3 x 3
const MAX_RECENT = 24;

function Cover({ thumbs, title }: { thumbs: string[]; title: string }) {
  const [bad, setBad] = useState<Record<number, boolean>>({});
  const list = thumbs.filter((_, i) => !bad[i]);
  if (list.length === 0) {
    return (
      <span className="flex h-full w-full items-center justify-center text-ysub">
        <Music2 size={26} aria-hidden="true" />
      </span>
    );
  }
  const four = thumbs.length >= 4;
  return (
    <span className={`grid h-full w-full ${four ? 'grid-cols-2 grid-rows-2' : ''}`}>
      {(four ? thumbs.slice(0, 4) : thumbs.slice(0, 1)).map((src, i) => (
        <img key={i} src={src} alt={i === 0 ? `Sampul ${title}` : ''} loading="lazy" decoding="async" onError={() => setBad((b) => ({ ...b, [i]: true }))} className="h-full w-full object-cover" />
      ))}
    </span>
  );
}

/** Speed dial: grid 3 kolom, sampul persegi membulat, bisa digeser per halaman dengan indikator titik. */
export default function SpeedDial() {
  const recents = useLibrary((s) => s.recents);
  const playlists = useLibrary((s) => s.playlists);
  const q = useSettings((s) => s.thumbQ);

  const cells = useMemo<Cell[]>(() => {
    const out: Cell[] = [];
    for (const p of playlists) {
      out.push({
        kind: 'item',
        key: `pl-${p.id}`,
        title: p.name,
        thumbs: p.tracks.map((t) => thumbOf(t, q)).filter((x): x is string => !!x),
        href: `/playlist/${p.id}`,
        label: `Buka playlist ${p.name}`,
      });
    }
    const rec = recents.slice(0, MAX_RECENT);
    rec.forEach((t, i) => {
      out.push({
        kind: 'item',
        key: `rc-${t.id}`,
        title: t.title,
        thumbs: [thumbOf(t, q)].filter((x): x is string => !!x),
        onClick: () => usePlayer.getState().playTracks(rec, i),
        label: `Putar ${t.title} oleh ${t.artist}`,
      });
    });
    if (out.length > 0) out.push({ kind: 'dice' });
    return out;
  }, [playlists, recents, q]);

  const pool = useMemo<Track[]>(() => {
    const seen = new Set<string>();
    return [...recents, ...playlists.flatMap((p) => p.tracks)].filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
  }, [recents, playlists]);

  if (cells.length === 0) {
    return (
      <section aria-label="Speed dial" className="mt-5">
        <h2 className="mb-3 text-[22px] font-semibold leading-7 tracking-tight text-lav">Speed dial</h2>
        <p className="rounded-xl bg-ysurface px-4 py-4 text-sm text-ysub">Lagu yang kamu putar dan playlist buatanmu akan muncul di sini.</p>
      </section>
    );
  }

  const pages: Cell[][] = [];
  cells.forEach((c, i) => {
    if (i % PER_PAGE === 0) pages.push([]);
    pages[pages.length - 1].push(c);
  });

  return (
    <Section title="Speed dial" kind="dial" dots={pages.length}>
      {pages.map((page, p) => (
        <div key={p} className="grid w-full shrink-0 grid-cols-3 content-start gap-2">
          {page.map((c) => {
            if (c.kind === 'dice') {
              return (
                <button key="dice" onClick={() => pool.length && usePlayer.getState().playTracks(shuffled(pool), 0)} aria-label="Putar acak dari speed dial" className="y-press flex aspect-square items-center justify-center rounded-xl bg-ytile">
                  <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" className="fill-ytext/90">
                    {[[11, 11], [33, 11], [22, 22], [11, 33], [33, 33]].map(([x, y]) => (
                      <circle key={`${x}${y}`} cx={x} cy={y} r="4.2" />
                    ))}
                  </svg>
                </button>
              );
            }
            const inner = (
              <>
                <Cover thumbs={c.thumbs} title={c.title} />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate px-2 pb-1.5 text-[14px] font-semibold leading-5 text-white">{c.title}</span>
              </>
            );
            const cls = 'y-press relative block aspect-square overflow-hidden rounded-xl bg-ytile text-left';
            return c.href ? (
              <Link key={c.key} href={c.href} aria-label={c.label} className={cls}>
                {inner}
              </Link>
            ) : (
              <button key={c.key} onClick={c.onClick} aria-label={c.label} className={cls}>
                {inner}
              </button>
            );
          })}
        </div>
      ))}
    </Section>
  );
}
