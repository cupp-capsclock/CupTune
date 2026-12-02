/**
 * Sumber data utama CupTune: Spotify Anonymous API (repo "spotify-api").
 * Hanya METADATA (judul, artis, sampul, playlist). Audio tetap diputar lewat YouTube
 * (lihat /api/resolve).
 *
 * Alamat server API diatur lewat env SPOTIFY_API_URL. Sangat disarankan deploy sendiri
 * (Vercel/Docker) supaya tidak bergantung pada instance milik orang lain.
 *
 * CATATAN: API ini tidak resmi (token anonim web-player). Bisa berhenti bekerja kapan saja,
 * karena itu pencarian punya fallback ke scraper spotmp3 (lib/server/spotify.ts).
 */
import type { PlaylistResponse, SearchItem, SearchResponse } from '@/lib/types';
import { ApiError } from './errors';
import { searchTracks as searchViaSpotmp3 } from './spotify';

const BASE = (process.env.SPOTIFY_API_URL || 'https://spotify-api-lime-xi.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 9000;
const ATTEMPTS = 2;
const MIN = 60_000;
const MAX_CACHE = 300;
const MAX_PLAYLIST = 300;

type Json = Record<string, unknown>;
const isRec = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const cache = new Map<string, { exp: number; data: unknown }>();
function remember<T>(key: string, data: T, ttlMs: number): T {
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, { exp: Date.now() + ttlMs, data });
  return data;
}
function recall<T>(key: string): T | undefined {
  const hit = cache.get(key);
  return hit && hit.exp > Date.now() ? (hit.data as T) : undefined;
}

async function upstream(path: string, params: Record<string, string>, ttlMs: number): Promise<Json> {
  const qs = new URLSearchParams(params).toString();
  const url = `${BASE}${path}?${qs}`;
  const hit = recall<Json>(url);
  if (hit) return hit;

  let last: ApiError = new ApiError('UPSTREAM', 502, 'Layanan Spotify sedang bermasalah. Coba lagi.');
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store', headers: { Accept: 'application/json' } });
      if (res.status === 404) throw new ApiError('NOT_FOUND', 404, 'Konten tidak ditemukan atau tidak tersedia.');
      if (res.status === 429) throw new ApiError('RATE_LIMIT', 429, 'Spotify sedang membatasi permintaan. Coba lagi sebentar.');
      if (!res.ok) throw new ApiError('UPSTREAM', 502, 'Layanan Spotify sedang bermasalah. Coba lagi.');
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        throw new ApiError('BAD_RESPONSE', 502, 'Respons dari Spotify tidak valid.');
      }
      if (!isRec(body)) throw new ApiError('BAD_RESPONSE', 502, 'Respons dari Spotify tidak valid.');
      return remember(url, body, ttlMs);
    } catch (e) {
      if (e instanceof ApiError) {
        last = e;
        if (e.code === 'NOT_FOUND') throw e;
      } else if ((e as Error).name === 'AbortError') {
        last = new ApiError('TIMEOUT', 504, 'Spotify terlalu lama merespons. Coba lagi.');
      } else {
        last = new ApiError('UPSTREAM', 502, 'Tidak dapat menghubungi Spotify.');
      }
      if (attempt < ATTEMPTS) await sleep(350);
    } finally {
      clearTimeout(timer);
    }
  }
  throw last;
}

// ---- mapping ----
const leadArtist = (author: string) => author.split(',').map((s) => s.trim()).filter(Boolean)[0] ?? '';

function toItem(raw: unknown): SearchItem | null {
  if (!isRec(raw)) return null;
  const id = str(raw.identifier);
  const title = str(raw.title).trim();
  if (!id || !title) return null;
  const ms = Number(raw.duration);
  return {
    kind: 'video',
    src: 'spotify',
    id,
    title,
    subtitle: leadArtist(str(raw.author)) || 'Artis tidak diketahui',
    album: str(raw.albumName).trim() || undefined,
    thumb: str(raw.artworkUrl),
    durationSec: Number.isFinite(ms) && ms > 0 ? Math.round(ms / 1000) : undefined,
  };
}

function dedupe(items: SearchItem[]): SearchItem[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

// ---- lagu ----
async function upstreamTracks(q: string): Promise<SearchItem[]> {
  const data = await upstream('/api/search', { query: q }, 30 * MIN);
  const items = dedupe(arr(data.tracks).map(toItem).filter((x): x is SearchItem => !!x));
  if (!items.length) throw new ApiError('NOT_FOUND', 404, 'Tidak ada hasil dari Spotify.');
  return items;
}

/** Cari lagu. Utama: Spotify API (maks. 10 hasil). Cadangan: spotmp3 (bisa halaman berikutnya). */
export async function searchSongs(q: string, pageToken?: string): Promise<SearchResponse> {
  if (!pageToken) {
    try {
      return { items: await upstreamTracks(q) };
    } catch (e) {
      if (e instanceof ApiError && e.code === 'RATE_LIMIT') throw e;
      /* lanjut ke cadangan */
    }
  }
  try {
    return await searchViaSpotmp3(q, pageToken);
  } catch {
    throw new ApiError('UPSTREAM', 502, 'Pencarian Spotify sedang bermasalah. Coba lagi nanti.');
  }
}

/** Artis diturunkan dari hasil pencarian lagu (API tidak punya pencarian artis). */
export async function searchArtists(q: string): Promise<SearchResponse> {
  const { items } = await searchSongs(q);
  const out: SearchItem[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    const name = it.subtitle;
    const key = name.toLowerCase();
    if (!name || name === 'Artis tidak diketahui' || seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'channel', id: key, title: name, subtitle: 'Artis', thumb: it.thumb });
  }
  return { items: out };
}

const CHART_QUERIES = ['top hits indonesia', 'lagu viral indonesia', 'lagu terpopuler indonesia', 'lagu terbaru indonesia', 'top 50 indonesia'];

/** "Chart" = gabungan beberapa pencarian (API tidak punya endpoint chart). Hingga ~50 lagu. */
export async function chart(): Promise<SearchResponse> {
  const ck = 'chart:id';
  const hit = recall<SearchResponse>(ck);
  if (hit) return hit;
  const results = await Promise.allSettled(CHART_QUERIES.map((q) => upstreamTracks(q)));
  const merged = dedupe(results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
  if (!merged.length) return searchSongs('lagu hits indonesia terbaru');
  return remember(ck, { items: merged }, 120 * MIN);
}

// ---- playlist ----
export async function playlist(id: string): Promise<PlaylistResponse> {
  const data = await upstream('/api/playlist', { url: `https://open.spotify.com/playlist/${id}` }, 30 * MIN);
  const items = dedupe(arr(data.tracks).map(toItem).filter((x): x is SearchItem => !!x)).slice(0, MAX_PLAYLIST);
  if (!items.length) throw new ApiError('NOT_FOUND', 404, 'Playlist tidak ditemukan atau bersifat privat.');
  return {
    id,
    title: str(data.name) || 'Playlist Spotify',
    description: '',
    channel: '',
    thumb: items.find((i) => i.thumb)?.thumb ?? '',
    items,
  };
}

/** Playlist pilihan dari beranda Spotify. Gagal = daftar kosong (bagian disembunyikan). */
export async function featuredPlaylists(): Promise<SearchResponse> {
  const ck = 'featured';
  const hit = recall<SearchResponse>(ck);
  if (hit) return hit;
  try {
    const data = await upstream('/api/home', { timeZone: 'Asia/Jakarta' }, 120 * MIN);
    const items: SearchItem[] = [];
    const seen = new Set<string>();
    for (const sec of arr(data.sections)) {
      if (!isRec(sec)) continue;
      for (const raw of arr(sec.items)) {
        if (!isRec(raw) || str(raw.type).toLowerCase() !== 'playlist') continue;
        const id = str(raw.identifier);
        const title = str(raw.title).trim();
        if (!id || !title || seen.has(id) || !/^[A-Za-z0-9]+$/.test(id)) continue;
        seen.add(id);
        items.push({ kind: 'playlist', src: 'spotify', id, title, subtitle: 'Spotify', thumb: str(raw.artworkUrl) });
      }
    }
    return remember(ck, { items: items.slice(0, 20) }, 120 * MIN);
  } catch {
    return { items: [] };
  }
}
