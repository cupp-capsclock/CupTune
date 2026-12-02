'use client';
import { useMemo, useState } from 'react';
import { qs } from '@/lib/format';
import { GENRES, GROUPS } from '@/lib/homeGroups';
import { MOODS } from '@/lib/moods';
import { useLibrary } from '@/stores/library';
import CategoryGrid from './CategoryGrid';
import { ApiSection } from './Section';
import SpeedDial from './SpeedDial';

const CHART = '/api/spotify/chart';
const FEATURED = '/api/spotify/featured';
const search = (q: string, extra: Record<string, string> = {}) => '/api/spotify/search?' + qs({ q, ...extra });

const CATEGORIES = [...MOODS.map((m) => ({ id: m.id, label: m.label })), ...GENRES];

export default function HomeView() {
  const [mood, setMood] = useState<string | null>(null);
  const recents = useLibrary((s) => s.recents);
  const m = MOODS.find((x) => x.id === mood) ?? null;

  const lastArtist = useMemo(() => recents.find((r) => r.source === 'youtube')?.artist, [recents]);

  return (
    <div className="pt-1">
      <SpeedDial />

      <ApiSection title={m ? `Pilihan cepat · ${m.label}` : 'Lagu trending untuk kamu'} url={m ? search(m.q) : CHART} from={0} to={12} variant="list" />
      <ApiSection title="Playlist trending komunitas" url={FEATURED} />
      <ApiSection title="Trending" url={CHART} from={12} to={32} variant="list" />
      <ApiSection title="Video musik terbaru" url={search('video musik terbaru indonesia')} variant="wide" />
      <ApiSection title="Rilisan terbaru" url={search('rilis terbaru indonesia 2026')} />

      <CategoryGrid
        title="Jenis musik & suasana"
        subtitle={m ? undefined : 'Pilih suasana untuk menyesuaikan rekomendasi'}
        items={CATEGORIES}
        selected={mood}
        onSelect={(id) => setMood((cur) => (cur === id ? null : id))}
      />
      {m && <ApiSection title={`Berdasarkan mood · ${m.label}`} subtitle="Lagu yang cocok dengan moodmu" url={search(`${m.q} terbaru`)} />}

      <ApiSection
        title="Rekomendasi untukmu"
        subtitle={lastArtist ? `Karena kamu baru mendengarkan ${lastArtist}` : undefined}
        url={search(lastArtist ? lastArtist : 'lagu terbaik indonesia')}
      />
      <ApiSection title="Pop Indonesia" url={search('lagu pop indonesia')} variant="list" />
      <ApiSection title="Rock Indonesia" url={search('lagu rock indonesia')} />
      <ApiSection title="Indie Indonesia" url={search('lagu indie indonesia')} variant="list" />
      <ApiSection title="Musik nostalgia" url={search('lagu nostalgia indonesia 2000an')} />
      <ApiSection title="Temukan artis" url={search('hits indonesia', { type: 'channel' })} />
      <ApiSection title="Hasil populer" url={CHART} from={32} to={52} variant="list" />

      {GROUPS.map((g) => (
        <div key={g.title}>
          {g.rows.some((r) => r.title !== g.title) && (
            <h2 className="mt-10 border-t border-ytext/10 pt-6 text-[26px] font-semibold leading-8 tracking-tight text-ytext">{g.title}</h2>
          )}
          {g.rows.map((r) => (
            <ApiSection key={r.title} title={r.title} url={search(r.q)} variant={r.kind} />
          ))}
        </div>
      ))}
    </div>
  );
}
