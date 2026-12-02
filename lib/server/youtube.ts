/**
 * Pencocokan lagu Spotify -> video YouTube yang bisa diputar (audio diputar lewat YouTube IFrame).
 *
 * TANPA API key: memakai endpoint pencarian web YouTube (InnerTube) yang tidak resmi.
 * Strukturnya bisa berubah kapan saja; jika gagal, pemutaran menampilkan pesan "tidak ditemukan".
 */
import { ApiError } from './errors';

const TIMEOUT_MS = 8000;
const MIN = 60_000;
const MAX_CACHE = 500;

type Json = Record<string, unknown>;
const isRec = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

interface Candidate {
  id: string;
  title: string;
  channel: string;
  durationSec?: number;
}

const cache = new Map<string, { exp: number; data: { videoId: string } }>();

async function timed(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

/** "3:45" / "1:02:03" -> detik */
function parseClock(s: string): number | undefined {
  if (!/^\d+(:\d{1,2}){1,2}$/.test(s)) return undefined;
  const n = s.split(':').map(Number);
  return n.reduce((acc, v) => acc * 60 + v, 0) || undefined;
}

const runsText = (v: unknown): string => {
  if (!isRec(v)) return '';
  if (typeof v.simpleText === 'string') return v.simpleText;
  return Array.isArray(v.runs) ? v.runs.map((r) => (isRec(r) ? str(r.text) : '')).join('') : '';
};

/** Kumpulkan semua videoRenderer dari JSON hasil pencarian (struktur bersarang dalam). */
function collect(node: unknown, out: Candidate[], depth = 0): void {
  if (depth > 12 || out.length >= 20) return;
  if (Array.isArray(node)) {
    for (const x of node) collect(x, out, depth + 1);
    return;
  }
  if (!isRec(node)) return;
  const vr = node.videoRenderer;
  if (isRec(vr)) {
    const id = str(vr.videoId);
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      out.push({
        id,
        title: runsText(vr.title),
        channel: runsText(vr.ownerText) || runsText(vr.longBylineText),
        durationSec: parseClock(runsText(vr.lengthText)),
      });
    }
    return;
  }
  for (const k of Object.keys(node)) collect(node[k], out, depth + 1);
}

async function searchVideos(q: string): Promise<Candidate[]> {
  const res = await timed('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' },
    body: JSON.stringify({
      context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'id', gl: 'ID' } },
      query: q,
      params: 'EgIQAQ%3D%3D', // filter: hanya video
    }),
  });
  if (!res.ok) throw new ApiError('UPSTREAM', 502, 'Tidak dapat mencari versi yang bisa diputar.');
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiError('BAD_RESPONSE', 502, 'Respons pencarian tidak valid.');
  }
  const out: Candidate[] = [];
  collect(body, out);
  return out;
}

/** Video boleh disematkan? oEmbed menjawab 401/403 jika pemilik melarang embed. */
async function embeddable(id: string): Promise<boolean> {
  try {
    const res = await timed(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, {});
    return res.ok;
  } catch {
    return true; // tidak bisa memeriksa: biarkan pemutar yang memutuskan
  }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function resolveVideo(title: string, artist: string, durationSec?: number): Promise<{ videoId: string }> {
  const q = `${artist} ${title}`.trim();
  const ck = `${q.toLowerCase()}|${durationSec ?? ''}`;
  const hit = cache.get(ck);
  if (hit && hit.exp > Date.now()) return hit.data;

  const list = await searchVideos(`${q} audio`);
  if (!list.length) throw new ApiError('NOT_FOUND', 404, 'Versi yang bisa diputar tidak ditemukan.');

  const a = norm(artist);
  const t = norm(title);
  const scored = list
    .map((c, i) => {
      let score = i; // urutan asli YouTube = relevansi dasar (kecil = lebih baik)
      if (!c.durationSec) {
        score += 15; // tanpa durasi = kemungkinan siaran live
      } else if (durationSec) {
        const d = Math.abs(c.durationSec - durationSec);
        score += d <= 5 ? -6 : d <= 15 ? -3 : d > 90 ? 12 : d / 10; // hindari klip panjang/loop
      } else if (c.durationSec > 720) {
        score += 8; // durasi lagu tidak diketahui: hindari video sangat panjang
      }
      const ch = norm(c.channel);
      if (/topic$/.test(ch) || (a && ch.includes(a))) score -= 3;
      if (t && norm(c.title).includes(t)) score -= 2;
      return { c, score };
    })
    .sort((x, y) => x.score - y.score)
    .slice(0, 4);

  for (const { c } of scored) {
    if (await embeddable(c.id)) {
      const data = { videoId: c.id };
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
      cache.set(ck, { exp: Date.now() + 24 * 60 * MIN, data });
      return data;
    }
  }
  throw new ApiError('NOT_FOUND', 404, 'Versi yang bisa diputar tidak ditemukan.');
}
