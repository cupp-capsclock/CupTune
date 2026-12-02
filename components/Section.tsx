'use client';
import { ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { peekApi, useApi } from '@/lib/api';
import { useInView } from '@/lib/hooks';
import { thumbOf, toTrack } from '@/lib/tracks';
import type { SearchItem, SearchResponse, Track } from '@/lib/types';
import { usePlayer } from '@/stores/player';
import { useSettings } from '@/stores/settings';
import { useUI } from '@/stores/ui';
import MediaCard from './MediaCard';
import { CardSkeleton, ErrorBox } from './States';
import { TrackPages, TrackPagesSkeleton } from './TrackList';

export type Variant = 'list' | 'cards' | 'wide';

/**
 * Bagian beranda: judul lavender + tombol panah bulat + rel horizontal.
 * Rel memakai scroll-snap native (momentum jari alami, tanpa JS per frame).
 * Tombol panah menggeser satu "layar" ke kanan dan nonaktif di ujung.
 */
export function Section({
  title,
  subtitle,
  children,
  kind = 'cards',
  ready = true,
  dots = 0,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  kind?: 'cards' | 'pages' | 'dial';
  ready?: boolean;
  dots?: number; // jumlah halaman untuk indikator titik (kind="dial")
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [page, setPage] = useState(0);
  const raf = useRef(0);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    if (el.clientWidth > 0) setPage(Math.round(el.scrollLeft / el.clientWidth));
  }, []);
  const onScroll = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(measure);
  }, [measure]);
  useEffect(() => {
    measure();
    return () => cancelAnimationFrame(raf.current);
  }, [measure, ready]);

  const next = () => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: el.scrollLeft + el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const rail =
    kind === 'dial'
      ? 'gap-0 scroll-px-0'
      : kind === 'pages'
        ? 'gap-3 -mx-4 px-4 scroll-px-4 md:mx-0 md:px-0 md:scroll-px-0'
        : 'gap-3 -mx-4 px-4 scroll-px-4 md:mx-0 md:px-0 md:scroll-px-0';

  return (
    <section aria-label={title} className="mt-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[22px] font-semibold leading-7 tracking-tight text-lav">{title}</h2>
          {subtitle && <p className="truncate text-[13px] text-ysub">{subtitle}</p>}
        </div>
        <button onClick={next} disabled={atEnd} aria-label={`Geser ${title} ke kanan`} className="y-arrow">
          <ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <div ref={ref} onScroll={onScroll} data-kind={kind} data-ready={ready} className={`y-rail ${rail}`}>
        {children}
      </div>
      {dots > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: dots }, (_, i) => (
            <span key={i} className="y-dot" data-on={i === page} />
          ))}
        </div>
      )}
    </section>
  );
}

export function ItemCard({ item, tracks, wide }: { item: SearchItem; tracks: Track[]; wide?: boolean }) {
  const q = useSettings((s) => s.thumbQ);
  if (item.kind === 'video') {
    const wanted = toTrack(item).id;
    const i = tracks.findIndex((t) => t.id === wanted);
    const tr = tracks[i];
    if (!tr) return null;
    return (
      <MediaCard
        wide={wide}
        title={tr.title}
        subtitle={tr.artist}
        thumb={thumbOf(tr, q)}
        label={`Putar ${tr.title} oleh ${tr.artist}`}
        onClick={() => usePlayer.getState().playTracks(tracks, i)}
        onMenu={() => useUI.getState().openMenu(tr)}
      />
    );
  }
  if (item.kind === 'channel') {
    return <MediaCard round title={item.title} subtitle="Artis" thumb={item.thumb} label={`Cari lagu ${item.title}`} href={`/cari?q=${encodeURIComponent(item.title)}`} />;
  }
  return <MediaCard title={item.title} subtitle={item.subtitle} thumb={item.thumb} label={`Buka playlist ${item.title}`} href={`/yt/${item.id}`} />;
}

export function ApiSection({ title, subtitle, url, from = 0, to, variant = 'cards' }: { title: string; subtitle?: string; url: string; from?: number; to?: number; variant?: Variant }) {
  const [ref, seen] = useInView();
  const warm = peekApi<SearchResponse>(url) !== undefined; // sudah di-cache: tampilkan langsung tanpa menunggu IntersectionObserver
  const { data, error, retry } = useApi<SearchResponse>(url, seen || warm);
  const items = useMemo(() => (data?.items ?? []).slice(from, to), [data, from, to]);
  const tracks = useMemo(() => items.filter((i) => i.kind === 'video').map(toTrack), [items]);

  if (data && items.length === 0) return <div ref={ref} />; // tidak ada data: bagian disembunyikan
  const asList = variant === 'list' && tracks.length > 0;
  return (
    <div ref={ref} className="cv-section">
      <Section title={title} subtitle={subtitle} kind={asList ? 'pages' : 'cards'} ready={!!data}>
        {error ? (
          <div className="w-full">
            <ErrorBox message={error.message} onRetry={retry} />
          </div>
        ) : !data ? (
          variant === 'list' ? (
            <TrackPagesSkeleton />
          ) : (
            Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} wide={variant === 'wide'} />)
          )
        ) : asList ? (
          <TrackPages tracks={tracks} />
        ) : (
          items.map((it) => <ItemCard key={`${it.kind}-${it.id}`} item={it} tracks={tracks} wide={variant === 'wide'} />)
        )}
      </Section>
    </div>
  );
}
