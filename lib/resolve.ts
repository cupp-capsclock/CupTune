import { apiGet } from './api';
import { qs } from './format';
import type { Track } from './types';

// Cocokkan lagu Spotify -> videoId YouTube. Hasil disimpan di memori + localStorage
// supaya lagu yang sama tidak memakai kuota YouTube lagi.
const LS_KEY = 'cuptune:resolved:v1';
const MAX = 500;
let mem: Record<string, string> | null = null;

function load(): Record<string, string> {
  if (mem) return mem;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    mem = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
  } catch {
    mem = {};
  }
  return mem;
}

function save(id: string, videoId: string) {
  const m = load();
  m[id] = videoId;
  const keys = Object.keys(m);
  if (keys.length > MAX) for (const k of keys.slice(0, keys.length - MAX)) delete m[k];
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(m));
  } catch {
    /* penyimpanan penuh/diblokir: abaikan */
  }
}

export async function resolveVideoId(t: Track): Promise<string> {
  if (t.videoId) return t.videoId;
  const key = t.spotifyId ?? t.id;
  const hit = load()[key];
  if (hit) return hit;
  const r = await apiGet<{ videoId: string }>(
    '/api/resolve?' + qs({ title: t.title, artist: t.artist, dur: t.durationSec ? String(t.durationSec) : undefined }),
  );
  if (!r?.videoId) throw new Error('Versi yang bisa diputar tidak ditemukan.');
  save(key, r.videoId);
  return r.videoId;
}
