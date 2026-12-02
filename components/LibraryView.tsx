'use client';
import { Bookmark, Heart, History, ListMusic, Music2, Pencil, Plus, Trash2, Upload, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { addLocalFiles } from '@/lib/localAudio';
import { sortTracks, thumbOf } from '@/lib/tracks';
import type { SortKey } from '@/lib/tracks';
import type { Track } from '@/lib/types';
import { askText, confirmDialog } from '@/stores/dialogs';
import { useLibrary } from '@/stores/library';
import { usePlayer } from '@/stores/player';
import { toast } from '@/stores/toast';
import ListActions from './ListActions';
import { EmptyState } from './States';
import TrackRow from './TrackRow';

const TABS = [
  { id: 'playlist', label: 'Playlist' },
  { id: 'favorit', label: 'Favorit' },
  { id: 'disimpan', label: 'Disimpan' },
  { id: 'lokal', label: 'Audio lokal' },
  { id: 'riwayat', label: 'Riwayat' },
  { id: 'artis', label: 'Artis' },
] as const;
type Tab = (typeof TABS)[number]['id'];

function TrackList({ tracks, empty, extraFor }: { tracks: Track[]; empty: React.ReactNode; extraFor?: (t: Track) => { label: string; danger?: boolean; onClick: () => void }[] }) {
  if (!tracks.length) return <>{empty}</>;
  return (
    <>
      <ListActions tracks={tracks} />
      <ul className="mt-4">
        {tracks.map((t, i) => (
          <li key={t.id}>
            <TrackRow track={t} onPlay={() => usePlayer.getState().playTracks(tracks, i)} extra={extraFor?.(t)} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function LibraryView() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = TABS.some((t) => t.id === raw) ? (raw as Tab) : 'playlist';
  const lib = useLibrary();
  const [sort, setSort] = useState<SortKey>('date');
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const savedYT = useMemo(() => sortTracks(lib.saved.filter((t) => t.source === 'youtube'), sort), [lib.saved, sort]);
  const local = useMemo(() => sortTracks(lib.saved.filter((t) => t.source === 'local'), sort), [lib.saved, sort]);
  const favs = useMemo(() => sortTracks(lib.favorites, sort), [lib.favorites, sort]);

  // Artis diturunkan dari lagu yang sudah ada di perangkat (favorit, tersimpan, riwayat).
  const artists = useMemo(() => {
    const seen = new Set<string>();
    const m = new Map<string, { name: string; n: number; thumb?: string }>();
    for (const t of [...lib.favorites, ...lib.saved, ...lib.recents]) {
      const name = t.artist?.trim();
      if (!name || seen.has(t.id)) continue;
      seen.add(t.id);
      const e = m.get(name) ?? { name, n: 0, thumb: undefined };
      e.n++;
      e.thumb = e.thumb ?? thumbOf(t, 'low');
      m.set(name, e);
    }
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 60);
  }, [lib.favorites, lib.saved, lib.recents]);

  const collections = [
    { id: 'favorit', label: 'Lagu Disukai', n: lib.favorites.length, Icon: Heart },
    { id: 'riwayat', label: 'Baru Diputar', n: lib.recents.length, Icon: History },
    { id: 'disimpan', label: 'Disimpan', n: savedYT.length, Icon: Bookmark },
    { id: 'lokal', label: 'Audio Lokal', n: local.length, Icon: Upload },
  ] as const;

  const newPlaylist = async () => {
    const name = await askText({ title: 'Playlist baru', placeholder: 'Nama playlist', confirmLabel: 'Buat' });
    if (name) {
      const id = lib.createPlaylist(name);
      router.push(`/playlist/${id}`);
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const { added, failed } = await addLocalFiles(Array.from(files));
    setBusy(false);
    if (added.length) {
      lib.addSaved(added);
      toast(`${added.length} berkas ditambahkan`);
    }
    if (failed) toast(`${failed} berkas gagal ditambahkan (bukan audio atau penyimpanan penuh)`, 'err');
    if (fileRef.current) fileRef.current.value = '';
  };

  const deleteLocal = async (t: Track) => {
    if (await confirmDialog({ title: 'Hapus berkas?', message: `“${t.title}” akan dihapus dari penyimpanan perangkat ini, termasuk dari semua playlist.`, confirmLabel: 'Hapus', danger: true })) {
      const s = usePlayer.getState();
      const qi = s.queue.findIndex((x) => x.id === t.id);
      if (qi >= 0) s.removeFromQueue(qi);
      await lib.deleteLocal(t.id);
      toast('Berkas dihapus');
    }
  };

  const sortSel = (
    <label className="ml-auto flex items-center gap-2 text-sm text-muted">
      Urutkan
      <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="glass-input rounded-full px-3 py-2">
        <option value="date">Terbaru ditambahkan</option>
        <option value="title">Judul</option>
        <option value="artist">Artis</option>
      </select>
    </label>
  );

  return (
    <div className="pt-2">
      <h1 className="mb-4 text-3xl font-bold tracking-tight">Pustaka</h1>
      {!lib.storageOk && <p role="alert" className="glass mb-3 rounded-2xl !border-red-400/40 p-3 text-sm text-red-300">Penyimpanan lokal tidak tersedia, jadi pustaka tidak akan tersimpan.</p>}
      <div role="tablist" aria-label="Bagian pustaka" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => router.replace(`/pustaka?tab=${t.id}`, { scroll: false })} className="pill glass">
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'playlist' && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3">
            {collections.map(({ id, label, n, Icon }) => (
              <button key={id} onClick={() => router.replace(`/pustaka?tab=${id}`, { scroll: false })} className="glass-card flex items-center gap-3 p-3 text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent shadow-[0_0_22px_-6px_rgb(var(--accent)/0.7)]">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{label}</span>
                  <span className="text-xs text-muted">{n} lagu</span>
                </span>
              </button>
            ))}
          </div>
          <button onClick={newPlaylist} className="glass-btn-primary mb-4 h-11 gap-2 px-5 text-sm">
            <Plus size={18} aria-hidden="true" /> Playlist baru
          </button>
          {lib.playlists.length === 0 ? (
            <EmptyState icon={<ListMusic size={32} aria-hidden="true" />} title="Belum ada playlist" text="Buat playlist untuk mengelompokkan lagu favoritmu." />
          ) : (
            <ul className="space-y-2">
              {lib.playlists.map((p) => (
                <li key={p.id} className="glass-card flex items-center gap-1 !rounded-2xl">
                  <Link href={`/playlist/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-2">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 text-accent ring-1 ring-white/15">
                      {p.tracks[0] && thumbOf(p.tracks[0], 'low') ? <img src={thumbOf(p.tracks[0], 'low')} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ListMusic size={22} aria-hidden="true" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block text-xs text-muted">{p.tracks.length} lagu</span>
                    </span>
                  </Link>
                  <button
                    aria-label={`Ubah nama ${p.name}`}
                    onClick={async () => {
                      const n = await askText({ title: 'Ubah nama playlist', initial: p.name, confirmLabel: 'Simpan' });
                      if (n) lib.renamePlaylist(p.id, n);
                    }}
                    className="glass-btn !border-transparent !bg-transparent !shadow-none h-10 w-10 text-muted"
                  >
                    <Pencil size={17} aria-hidden="true" />
                  </button>
                  <button
                    aria-label={`Hapus ${p.name}`}
                    onClick={async () => {
                      if (await confirmDialog({ title: 'Hapus playlist?', message: `“${p.name}” berisi ${p.tracks.length} lagu. Playlist ini akan dihapus dari perangkat.`, confirmLabel: 'Hapus', danger: true })) {
                        lib.deletePlaylist(p.id);
                        toast('Playlist dihapus');
                      }
                    }}
                    className="glass-btn !border-transparent !bg-transparent !shadow-none h-10 w-10 text-muted"
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === 'favorit' && (
        <>
          <div className="mb-3 flex">{sortSel}</div>
          <TrackList tracks={favs} empty={<EmptyState icon={<Heart size={32} aria-hidden="true" />} title="Belum ada favorit" text="Tekan ikon hati di pemutar atau menu lagu untuk menyimpan favorit." />} />
        </>
      )}

      {tab === 'disimpan' && (
        <>
          <div className="mb-3 flex">{sortSel}</div>
          <TrackList tracks={savedYT} empty={<EmptyState icon={<Music2 size={32} aria-hidden="true" />} title="Belum ada lagu tersimpan" text="Pilih “Simpan ke pustaka” dari menu lagu." />} />
        </>
      )}

      {tab === 'lokal' && (
        <>
          <p className="mb-3 text-sm text-muted">Berkas audio milikmu sendiri. Disimpan di browser perangkat ini dan tidak diunggah ke server.</p>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={(e) => void onFiles(e.target.files)} />
            <button disabled={busy} onClick={() => fileRef.current?.click()} className="glass-btn-primary h-11 gap-2 px-5 text-sm">
              <Upload size={16} aria-hidden="true" /> {busy ? 'Menambahkan…' : 'Tambah berkas audio'}
            </button>
            {sortSel}
          </div>
          <TrackList
            tracks={local}
            empty={<EmptyState icon={<Upload size={32} aria-hidden="true" />} title="Belum ada audio lokal" text="Tambahkan berkas MP3, M4A, atau format audio lain dari perangkatmu." />}
            extraFor={(t) => [{ label: 'Hapus berkas', danger: true, onClick: () => void deleteLocal(t) }]}
          />
        </>
      )}

      {tab === 'artis' && (
        artists.length === 0 ? (
          <EmptyState icon={<Users size={30} aria-hidden="true" />} title="Belum ada artis" text="Artis dari lagu yang kamu sukai, simpan, atau putar akan muncul di sini." />
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {artists.map((a) => (
              <li key={a.name}>
                <Link href={`/cari?q=${encodeURIComponent(a.name)}`} className="glass-card group flex flex-col items-center gap-2 p-3 text-center">
                  <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                    {a.thumb ? <img src={a.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Users size={26} className="text-muted" aria-hidden="true" />}
                  </span>
                  <span className="w-full truncate text-xs font-medium">{a.name}</span>
                  <span className="-mt-1.5 text-[11px] text-muted">{a.n} lagu</span>
                </Link>
              </li>
            ))}
          </ul>
        )
      )}

      {tab === 'riwayat' && (
        <>
          {lib.recents.length > 0 && (
            <button
              onClick={async () => {
                if (await confirmDialog({ title: 'Hapus riwayat pemutaran?', message: 'Daftar “Baru Diputar” akan dikosongkan.', confirmLabel: 'Hapus', danger: true })) {
                  lib.clearRecents();
                  toast('Riwayat dihapus');
                }
              }}
              className="glass-btn mb-3 h-11 px-5 text-sm font-medium"
            >
              Hapus riwayat
            </button>
          )}
          <TrackList tracks={lib.recents} empty={<EmptyState icon={<History size={32} aria-hidden="true" />} title="Belum ada riwayat" text="Lagu yang kamu putar akan tercatat di sini." />} />
        </>
      )}
    </div>
  );
}
