'use client';
import { Code2, Database, Download, Gauge, Globe, HardDrive, Heart, History, Image as ImageIcon, Info, Keyboard, Languages, Layers, ListMusic, Lock, Mic2, Monitor, Moon, Music2, Palette, Paintbrush, Repeat, ShieldCheck, Shuffle, SlidersHorizontal, Smartphone, Sparkles, Sun, Trash2, Type, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiCacheSize, clearApiCache } from '@/lib/api';
import { storageEstimate } from '@/lib/db';
import { EQ_PRESETS } from '@/lib/eq';
import { fmtBytes } from '@/lib/format';
import { clearAllChoices, countChoices } from '@/lib/lyrics';
import { confirmDialog } from '@/stores/dialogs';
import { useEq } from '@/stores/eq';
import { useLibrary } from '@/stores/library';
import { usePlayer } from '@/stores/player';
import type { Repeat as RepeatMode } from '@/stores/player';
import { useSearches } from '@/stores/searches';
import { useSettings } from '@/stores/settings';
import type { Accent, FontFamily, Glass, Motion, TextSize, ThumbPref, Theme } from '@/stores/settings';
import { toast } from '@/stores/toast';
import type { PerfPref } from '@/lib/perf';
import { OptionTiles } from './controls';
import type { Item, IconType } from './controls';
import pkg from '../../package.json';

export const APP_VERSION = pkg.version;

export interface Cat {
  id: string;
  section: string;
  title: string;
  desc: string;
  Icon: IconType;
  note?: string; // pengaturan yang belum didukung dijelaskan apa adanya
}

export const CATS: Cat[] = [
  { id: 'tampilan', section: 'Antarmuka', title: 'Antarmuka & Tampilan', desc: 'Tema, aksen, ukuran teks, font, dan efek kaca', Icon: Palette },
  { id: 'konten', section: 'Antarmuka', title: 'Konten', desc: 'Bahasa, wilayah, dan kualitas sampul', Icon: Globe, note: 'Pilihan bahasa aplikasi, negara konten, dan filter eksplisit belum didukung karena sumber data tidak menyediakannya.' },
  { id: 'pemutaran', section: 'Pemutaran', title: 'Pemutaran', desc: 'Volume, antrean, equalizer, dan lirik', Icon: Music2, note: 'Kualitas audio, pemutaran otomatis, dan transisi antar lagu belum tersedia karena lagu YouTube diputar oleh pemutar resmi YouTube.' },
  { id: 'privasi', section: 'Privasi & keamanan', title: 'Privasi & Keamanan', desc: 'Riwayat dan pengelolaan data pengguna', Icon: ShieldCheck },
  { id: 'data', section: 'Penyimpanan & data', title: 'Penyimpanan & Data', desc: 'Penggunaan, cache, dan audio lokal', Icon: HardDrive },
  { id: 'tentang', section: 'Aplikasi & tentang', title: 'Tentang CupTune', desc: 'Versi, pengembang, dan kredit', Icon: Info },
];

const ACCENTS: { id: Accent; label: string; color: string }[] = [
  { id: 'sky', label: 'Biru elektrik', color: '#4f8cff' },
  { id: 'violet', label: 'Ungu neon', color: '#b06aff' },
  { id: 'mint', label: 'Mint', color: '#5eeab4' },
  { id: 'rose', label: 'Merah muda', color: '#fb7185' },
  { id: 'amber', label: 'Kuning', color: '#fbbf24' },
];
const GLASS: Glass[] = ['off', 'low', 'medium', 'high'];
const GLASS_LABEL = ['Mati', 'Halus', 'Sedang', 'Kuat'];
const SIZES: TextSize[] = ['sm', 'md', 'lg', 'xl'];
const SIZE_LABEL = ['Kecil', 'Normal', 'Besar', 'Sangat besar'];

/** Semua item pengaturan (dipakai halaman kategori dan pencarian). Setiap kontrol terhubung ke store nyata. */
export function useItems(): Item[] {
  const s = useSettings();
  const lib = useLibrary();
  const searches = useSearches();
  const eq = useEq();
  const volume = usePlayer((x) => x.volume);
  const muted = usePlayer((x) => x.muted);
  const shuffle = usePlayer((x) => x.shuffle);
  const repeat = usePlayer((x) => x.repeat);
  const queueLen = usePlayer((x) => x.queue.length);
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  const [cacheN, setCacheN] = useState(0);
  const [lyricsN, setLyricsN] = useState(0);

  useEffect(() => {
    void storageEstimate().then(setEst);
    setCacheN(apiCacheSize());
    setLyricsN(countChoices());
  }, []);

  return useMemo<Item[]>(() => {
    const localN = lib.saved.filter((t) => t.source === 'local').length;
    const online = typeof navigator !== 'undefined' && navigator.onLine;
    const session = typeof navigator !== 'undefined' && 'mediaSession' in navigator;
    const lite = s.perfResolved === 'lite';
    const gi = Math.max(0, GLASS.indexOf(s.glass));
    const ti = Math.max(0, SIZES.indexOf(s.textSize));
    const presets = Object.keys(EQ_PRESETS).map((n) => ({ id: n, label: n }));
    if (eq.preset === 'Kustom') presets.push({ id: 'Kustom', label: 'Kustom' });

    return [
      // ───── Antarmuka & Tampilan ─────
      {
        id: 'tema', cat: 'tampilan', group: 'Tema', Icon: Sun, title: 'Tema aplikasi', desc: 'Terang, gelap, atau ikuti pengaturan perangkat. Langsung berubah tanpa memuat ulang.', kw: 'light dark mode system gelap terang',
        spec: { t: 'body', body: <OptionTiles<Theme> label="Tema aplikasi" value={s.theme} onChange={(v) => s.update({ theme: v })} options={[{ id: 'light', label: 'Terang', Icon: Sun }, { id: 'dark', label: 'Gelap', Icon: Moon }, { id: 'system', label: 'Sistem', Icon: Monitor }]} /> },
      },
      {
        id: 'aksen', cat: 'tampilan', group: 'Tema', Icon: Paintbrush, title: 'Warna aksen', desc: 'Warna tombol, slider, dan penanda aktif.', kw: 'warna accent biru ungu mint',
        spec: {
          t: 'body',
          body: (
            <div role="radiogroup" aria-label="Warna aksen" className="flex gap-3">
              {ACCENTS.map((a) => (
                <button key={a.id} role="radio" aria-checked={s.accent === a.id} aria-label={a.label} onClick={() => s.update({ accent: a.id })} className={`gs-opt h-10 w-10 rounded-full border-2 ${s.accent === a.id ? 'border-fg' : 'border-transparent'}`} style={{ background: a.color, boxShadow: s.accent === a.id ? `0 0 16px -2px ${a.color}` : 'inset 0 1px 0 rgb(255 255 255 / 0.4)' }} />
              ))}
            </div>
          ),
        },
      },
      {
        id: 'ukuran-teks', cat: 'tampilan', group: 'Teks', Icon: Type, title: 'Ukuran teks', desc: 'Memperbesar atau memperkecil konten halaman.', kw: 'font size besar kecil huruf',
        spec: { t: 'slider', value: ti, min: 0, max: 3, step: 1, onChange: (v) => s.update({ textSize: SIZES[v] }), shown: SIZE_LABEL[ti], marks: ['Kecil', 'Sangat besar'] },
      },
      {
        id: 'font', cat: 'tampilan', group: 'Teks', Icon: Type, title: 'Font aplikasi', desc: 'Jenis huruf untuk konten halaman.', kw: 'huruf poppins serif typeface',
        spec: { t: 'select', value: s.font, onChange: (v) => s.update({ font: v as FontFamily }), options: [{ id: 'system', label: 'Sistem' }, { id: 'poppins', label: 'Poppins' }, { id: 'serif', label: 'Serif' }] },
      },
      {
        id: 'glass', cat: 'tampilan', group: 'Efek visual', Icon: Layers, title: 'Transparansi Liquid Glass', desc: lite ? 'Mode hemat sedang aktif: blur dimatikan sementara.' : 'Kekuatan blur dan kilau kaca pada panel.', kw: 'blur kaca glass transparan efek',
        spec: { t: 'slider', value: gi, min: 0, max: 3, step: 1, onChange: (v) => s.update({ glass: GLASS[v] }), shown: GLASS_LABEL[gi], marks: ['Mati', 'Kuat'] },
      },
      {
        id: 'animasi', cat: 'tampilan', group: 'Efek visual', Icon: Sparkles, title: 'Animasi', desc: 'Ikuti pengaturan sistem, selalu aktif, atau matikan.', kw: 'gerak motion transisi reduced',
        spec: { t: 'select', value: s.motion, onChange: (v) => s.update({ motion: v as Motion }), options: [{ id: 'system', label: 'Ikuti sistem' }, { id: 'on', label: 'Aktif' }, { id: 'off', label: 'Mati' }] },
      },
      {
        id: 'performa', cat: 'tampilan', group: 'Efek visual', Icon: Gauge, title: 'Mode performa', desc: s.perf === 'auto' ? `Otomatis menurunkan efek kaca jika perangkat terasa berat${lite ? ' (saat ini: Hemat)' : ''}.` : s.perf === 'lite' ? 'Hemat: tanpa blur, animasi minimal.' : 'Penuh: semua efek kaca aktif.', kw: 'hemat baterai cepat lag fps',
        spec: { t: 'select', value: s.perf, onChange: (v) => s.update({ perf: v as PerfPref }), options: [{ id: 'auto', label: 'Otomatis' }, { id: 'full', label: 'Penuh' }, { id: 'lite', label: 'Hemat' }] },
      },

      // ───── Konten ─────
      {
        id: 'sampul', cat: 'konten', group: 'Gambar', Icon: ImageIcon, title: 'Kualitas gambar sampul', desc: 'Otomatis memilih ukuran kecil saat koneksi lambat atau hemat data.', kw: 'thumbnail cover gambar data',
        spec: { t: 'select', value: s.thumbPref, onChange: (v) => s.update({ thumbPref: v as ThumbPref }), options: [{ id: 'auto', label: 'Otomatis' }, { id: 'low', label: 'Hemat data' }, { id: 'high', label: 'Tajam' }] },
      },
      {
        id: 'bahasa', cat: 'konten', group: 'Bahasa & wilayah', Icon: Languages, title: 'Bahasa dan wilayah', desc: 'Antarmuka berbahasa Indonesia; hasil pencarian memakai wilayah Indonesia.', kw: 'language negara country konten',
        spec: { t: 'info', value: 'Indonesia' },
      },

      // ───── Pemutaran ─────
      {
        id: 'volume', cat: 'pemutaran', group: 'Volume', Icon: muted || volume === 0 ? VolumeX : Volume2, title: 'Volume', desc: 'Tingkat volume pemutar.', kw: 'suara keras audio',
        spec: { t: 'slider', value: muted ? 0 : volume, min: 0, max: 100, step: 1, onChange: (v) => usePlayer.getState().setVolume(v), shown: `${muted ? 0 : volume}%` },
      },
      {
        id: 'bisu', cat: 'pemutaran', group: 'Volume', Icon: VolumeX, title: 'Bisukan suara', desc: 'Matikan suara tanpa mengubah tingkat volume.', kw: 'mute senyap',
        spec: { t: 'switch', value: muted, onChange: () => usePlayer.getState().toggleMute() },
      },
      {
        id: 'acak', cat: 'pemutaran', group: 'Antrean', Icon: Shuffle, title: 'Putar acak', desc: 'Urutan lagu di antrean diacak.', kw: 'shuffle antrean',
        spec: { t: 'switch', value: shuffle, onChange: () => usePlayer.getState().toggleShuffle() },
      },
      {
        id: 'ulang', cat: 'pemutaran', group: 'Antrean', Icon: Repeat, title: 'Ulangi', desc: 'Ulangi satu lagu atau seluruh antrean.', kw: 'repeat loop',
        spec: { t: 'select', value: repeat, onChange: (v) => usePlayer.setState({ repeat: v as RepeatMode }), options: [{ id: 'off', label: 'Mati' }, { id: 'all', label: 'Semua lagu' }, { id: 'one', label: 'Satu lagu' }] },
      },
      {
        id: 'hapus-antrean', cat: 'pemutaran', group: 'Antrean', Icon: ListMusic, title: 'Kosongkan antrean', desc: `${queueLen} lagu di antrean saat ini.`, kw: 'queue hapus bersihkan',
        spec: {
          t: 'action',
          onClick: async () => {
            if (queueLen === 0) return toast('Antrean sudah kosong');
            if (await confirmDialog({ title: 'Kosongkan antrean?', message: 'Semua lagu di antrean akan dihapus dan pemutaran berhenti.', confirmLabel: 'Kosongkan', danger: true })) {
              usePlayer.getState().clearQueue();
              toast('Antrean dikosongkan');
            }
          },
        },
      },
      {
        id: 'eq', cat: 'pemutaran', group: 'Audio', Icon: SlidersHorizontal, title: 'Equalizer', desc: 'Hanya memproses audio dari berkas lokal; pengaturan tetap tersimpan.', kw: 'audio bass treble nada',
        spec: { t: 'switch', value: eq.enabled, onChange: (v) => eq.setEnabled(v) },
      },
      {
        id: 'eq-preset', cat: 'pemutaran', group: 'Audio', Icon: Music2, title: 'Preset equalizer', desc: 'Pilih profil nada. Pengaturan per band ada di layar Sedang Diputar.', kw: 'bass boost vokal rock pop jazz',
        spec: { t: 'select', value: eq.preset, onChange: (v) => v !== 'Kustom' && eq.setPreset(v), options: presets },
      },
      {
        id: 'layar', cat: 'pemutaran', group: 'Audio', Icon: Smartphone, title: 'Jaga layar tetap menyala', desc: 'Mencegah layar mati saat memutar agar musik YouTube tidak terjeda. Lebih boros baterai.', kw: 'wake lock keep awake baterai',
        spec: { t: 'switch', value: s.keepAwake, onChange: (v) => s.update({ keepAwake: v }) },
      },
      {
        id: 'lirik-info', cat: 'pemutaran', group: 'Lirik', Icon: Mic2, title: 'Tampilan lirik', desc: 'Buka layar Sedang Diputar lalu pilih lirik. Sinkronisasi dan pencarian lirik diatur dari panel itu.', kw: 'lyrics karaoke',
        spec: { t: 'info' },
      },
      {
        id: 'lirik-hapus', cat: 'pemutaran', group: 'Lirik', Icon: Trash2, title: 'Hapus pilihan lirik tersimpan', desc: `${lyricsN} lagu memiliki pilihan lirik yang diingat.`, kw: 'lyrics cache',
        spec: {
          t: 'action',
          onClick: async () => {
            if (lyricsN === 0) return toast('Tidak ada pilihan lirik tersimpan');
            if (await confirmDialog({ title: 'Hapus pilihan lirik?', message: 'CupTune akan mencari ulang lirik saat lagu diputar.', confirmLabel: 'Hapus', danger: true })) {
              setLyricsN(0);
              toast(`${clearAllChoices()} pilihan lirik dihapus`);
            }
          },
        },
      },
      {
        id: 'pintasan', cat: 'pemutaran', group: 'Pintasan keyboard (desktop)', Icon: Keyboard, title: 'Pintasan', desc: 'Spasi putar/jeda · ← → mundur/maju 5 dtk · Shift + ← → lagu sebelumnya/berikutnya · M bisu · S acak · R ulangi · Esc tutup panel.', kw: 'shortcut keyboard tombol',
        spec: { t: 'info' },
      },

      // ───── Privasi & Keamanan ─────
      {
        id: 'hapus-cari', cat: 'privasi', group: 'Riwayat', Icon: Trash2, title: 'Hapus riwayat pencarian', desc: `${searches.items.length} pencarian tersimpan.`, kw: 'history search bersihkan',
        spec: {
          t: 'action', danger: true,
          onClick: async () => {
            if (await confirmDialog({ title: 'Hapus riwayat pencarian?', confirmLabel: 'Hapus', danger: true })) {
              searches.clear();
              toast('Riwayat pencarian dihapus');
            }
          },
        },
      },
      {
        id: 'hapus-putar', cat: 'privasi', group: 'Riwayat', Icon: History, title: 'Hapus riwayat pemutaran', desc: `${lib.recents.length} lagu tercatat.`, kw: 'history recent speed dial bersihkan',
        spec: {
          t: 'action', danger: true,
          onClick: async () => {
            if (await confirmDialog({ title: 'Hapus riwayat pemutaran?', confirmLabel: 'Hapus', danger: true })) {
              lib.clearRecents();
              toast('Riwayat pemutaran dihapus');
            }
          },
        },
      },
      {
        id: 'riwayat-buka', cat: 'privasi', group: 'Riwayat', Icon: History, title: 'Lihat riwayat pemutaran', desc: 'Buka daftar lagu yang pernah kamu putar.', kw: 'history',
        spec: { t: 'link', href: '/pustaka?tab=riwayat' },
      },
      {
        id: 'privasi-lokal', cat: 'privasi', group: 'Data pengguna', Icon: Lock, title: 'Data tersimpan di perangkat', desc: 'CupTune tidak meminta akun. Pustaka, playlist, antrean, riwayat, dan berkas audio lokal hanya disimpan di browser perangkat ini. Tidak ada sinkronisasi cloud; menghapus data browser menghapus pustakamu.', kw: 'akun cloud privasi',
        spec: { t: 'info' },
      },
      {
        id: 'privasi-pihak', cat: 'privasi', group: 'Data pengguna', Icon: ShieldCheck, title: 'Layanan pihak ketiga', desc: 'Kata kunci pencarian dikirim ke server aplikasi lalu diteruskan ke Spotify API (metadata) dan pencarian YouTube. Saat memutar, pemutar resmi YouTube dimuat dari youtube.com dan tunduk pada kebijakan privasi Google/YouTube, termasuk cookie.', kw: 'spotify youtube google cookie',
        spec: { t: 'info' },
      },

      // ───── Penyimpanan & Data ─────
      {
        id: 'usage', cat: 'data', group: 'Penggunaan', Icon: HardDrive, title: 'Penggunaan penyimpanan', desc: lib.storageOk ? 'Penyimpanan lokal tersedia.' : 'Penyimpanan lokal tidak tersedia di browser ini.', kw: 'storage kapasitas ruang',
        spec: {
          t: 'body',
          body: est ? (
            <div>
              <div className="h-2 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${Math.max(0.01, Math.min(1, est.usage / Math.max(est.quota, 1)))})` }} />
              </div>
              <p className="mt-2 text-[13px] text-muted">{fmtBytes(est.usage)} dari {fmtBytes(est.quota)}</p>
            </div>
          ) : (
            <p className="text-[13px] text-muted">Perkiraan penggunaan tidak tersedia.</p>
          ),
        },
      },
      {
        id: 'pustaka', cat: 'data', group: 'Penggunaan', Icon: Database, title: 'Isi pustaka', desc: `${lib.playlists.length} playlist · ${lib.favorites.length} favorit · ${lib.saved.length} tersimpan`, kw: 'library playlist favorit',
        spec: { t: 'link', href: '/pustaka' },
      },
      {
        id: 'cache', cat: 'data', group: 'Pembersihan', Icon: Trash2, title: 'Hapus cache', desc: `${cacheN} entri metadata di memori sesi ini.`, kw: 'cache bersihkan sampah',
        spec: {
          t: 'action',
          onClick: () => {
            const n = clearApiCache();
            setCacheN(0);
            toast(n ? `${n} entri cache dihapus` : 'Cache sudah kosong');
          },
        },
      },
      {
        id: 'unduhan', cat: 'data', group: 'Audio lokal', Icon: Download, title: 'Kelola unduhan', desc: 'Berkas audio yang kamu tambahkan ke perangkat ini.', kw: 'download audio lokal berkas hapus',
        spec: { t: 'link', href: '/pustaka?tab=lokal', trailing: `${localN} berkas` },
      },

      // ───── Tentang ─────
      {
        id: 'versi', cat: 'tentang', group: 'Informasi aplikasi', Icon: Info, title: 'Versi aplikasi', desc: 'CupTune — Your Music, Your Mood.', kw: 'version build',
        spec: { t: 'info', value: APP_VERSION },
      },
      {
        id: 'dev', cat: 'tentang', group: 'Informasi aplikasi', Icon: Code2, title: 'Pengembang', desc: 'CupTune is a lightweight music discovery and playback experience.', kw: 'developer mkdircup',
        spec: { t: 'info', value: 'MkdirCup' },
      },
      {
        id: 'credits', cat: 'tentang', group: 'Informasi aplikasi', Icon: Heart, title: 'Credits', desc: '© 2026 CupTune — Made by MkdirCup.', kw: 'kredit lisensi',
        spec: { t: 'info' },
      },
      {
        id: 'media', cat: 'tentang', group: 'Status perangkat', Icon: Music2, title: 'Media Session', desc: 'Kontrol musik di layar kunci dan notifikasi.', kw: 'lock screen notifikasi',
        spec: { t: 'info', value: session ? 'Didukung' : 'Tidak didukung' },
      },
      {
        id: 'koneksi', cat: 'tentang', group: 'Status perangkat', Icon: Globe, title: 'Koneksi', desc: 'Status jaringan perangkat.', kw: 'internet online offline',
        spec: { t: 'info', value: online ? 'Online' : 'Offline' },
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, lib.saved, lib.recents.length, lib.playlists.length, lib.favorites.length, lib.storageOk, searches.items.length, eq, volume, muted, shuffle, repeat, queueLen, est, cacheN, lyricsN]);
}
