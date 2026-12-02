/**
 * Pencarian lagu Spotify (metadata saja) lewat spotmp3.net.
 * Port dari scraper "Spotify Search" by Razeerh: tanpa axios/cheerio, murni fetch,
 * dengan retry terbatas supaya muat di batas waktu serverless (Vercel).
 *
 * CATATAN: ini API internal pihak ketiga, bukan API resmi Spotify. Strukturnya bisa
 * berubah kapan saja. Karena itu rute pencarian punya fallback ke YouTube.
 */
import type { SearchItem, SearchResponse } from '@/lib/types';

const BASE = 'https://spotmp3.net';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const TIMEOUT_MS = 5000;
const ATTEMPTS = 2;
const COOKIE_TTL = 10 * 60_000;
const CACHE_TTL = 30 * 60_000;
const MAX_CACHE = 300;

type Json = Record<string, unknown>;
const isRec = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class SpotifyError extends Error {}

// ---- cookie jar sederhana ----
const jar = new Map<string, string>();
let warmedAt = 0;

function storeCookies(res: Response) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const line of list) {
    const pair = line.split(';')[0];
    const eq = pair.indexOf('=');
    if (eq > 0) {
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (value) jar.set(name, value);
    }
  }
}

function headers(accept: string): Record<string, string> {
  const h: Record<string, string> = {
    'User-Agent': UA,
    Accept: accept,
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: `${BASE}/`,
    Origin: BASE,
  };
  if (jar.size) h.Cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  return h;
}

async function timedFetch(url: string, accept: string): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { headers: headers(accept), signal: ctrl.signal, cache: 'no-store', redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function warm(force = false) {
  if (!force && Date.now() - warmedAt < COOKIE_TTL) return;
  try {
    const res = await timedFetch(`${BASE}/`, 'text/html,application/xhtml+xml,*/*;q=0.8');
    storeCookies(res);
  } catch {
    /* lanjut tanpa cookie: API sering tetap menjawab 200 */
  }
  warmedAt = Date.now();
}

// ---- cache ----
const cache = new Map<string, { exp: number; data: SearchResponse }>();

// ---- request ----
async function rawSearch(q: string, offset: number): Promise<Json> {
  const params = new URLSearchParams({ q });
  if (offset > 0) params.set('offset', String(offset));
  const url = `${BASE}/api/v1/search?${params.toString()}`;

  let last: Error = new SpotifyError('Pencarian Spotify gagal.');
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      await warm(attempt > 1);
      const res = await timedFetch(url, 'application/json, text/plain, */*');
      storeCookies(res);
      const type = res.headers.get('content-type') ?? '';
      if (res.status === 403 || res.status === 429 || res.status >= 500 || type.includes('text/html')) {
        throw new SpotifyError(`HTTP ${res.status}`);
      }
      if (!res.ok) throw new SpotifyError(`HTTP ${res.status}`);
      const body: unknown = await res.json();
      if (!isRec(body) || (!('sections' in body) && !('items' in body))) throw new SpotifyError('Respons tidak dikenali.');
      return body;
    } catch (e) {
      last = e instanceof Error ? e : new SpotifyError('Pencarian Spotify gagal.');
      if (attempt < ATTEMPTS) await sleep(400);
    }
  }
  throw last;
}

// ---- mapping ----
function firstArtist(subtitle: string): string {
  return subtitle.split(/[·•]/).map((s) => s.trim()).filter(Boolean)[0] ?? '';
}

function toItem(raw: unknown): SearchItem | null {
  if (!isRec(raw)) return null;
  const id = str(raw.id);
  const title = str(raw.title).trim();
  if (!id || !title) return null;
  const ms = Number(raw.duration_ms);
  return {
    kind: 'video',
    src: 'spotify',
    id,
    title,
    subtitle: firstArtist(str(raw.subtitle)) || 'Artis tidak diketahui',
    thumb: str(raw.cover) || str(raw.thumbnail),
    durationSec: Number.isFinite(ms) && ms > 0 ? Math.round(ms / 1000) : undefined,
  };
}

/** Cari lagu (section "track"). pageToken = offset numerik dari halaman sebelumnya. */
export async function searchTracks(q: string, pageToken?: string): Promise<SearchResponse> {
  const offset = pageToken && /^\d+$/.test(pageToken) ? Number(pageToken) : 0;
  const ck = `${q.toLowerCase()}|${offset}`;
  const hit = cache.get(ck);
  if (hit && hit.exp > Date.now()) return hit.data;

  const data = await rawSearch(q, offset);
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const sec = sections.find((s) => isRec(s) && s.type === 'track');
  const rows: unknown[] = isRec(sec) && Array.isArray(sec.items) ? sec.items : Array.isArray(data.items) ? data.items : [];

  const seen = new Set<string>();
  const items: SearchItem[] = [];
  for (const r of rows) {
    const it = toItem(r);
    if (it && !seen.has(it.id)) {
      seen.add(it.id);
      items.push(it);
    }
  }
  if (!items.length) throw new SpotifyError('Tidak ada hasil dari Spotify.');

  const nextRaw = isRec(sec) ? sec.next_offset : undefined;
  const next = typeof nextRaw === 'number' || (typeof nextRaw === 'string' && /^\d+$/.test(nextRaw)) ? String(nextRaw) : undefined;
  const out: SearchResponse = { items, nextPageToken: next };

  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(ck, { exp: Date.now() + CACHE_TTL, data: out });
  return out;
}
