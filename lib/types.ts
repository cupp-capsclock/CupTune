export type Source = 'youtube' | 'local';

export interface Track {
  id: string; // "yt:<videoId>", "sp:<spotifyId>" atau "local:<uuid>"
  source: Source;
  videoId?: string; // id video YouTube (diisi saat lagu Spotify sudah dicocokkan)
  spotifyId?: string; // lagu dari pencarian Spotify: videoId dicari saat diputar
  thumb?: string; // sampul langsung (Spotify)
  title: string;
  artist: string;
  album?: string;
  durationSec?: number;
  addedAt?: number;
}

export type ItemKind = 'video' | 'channel' | 'playlist';

export interface SearchItem {
  kind: ItemKind;
  src?: 'spotify'; // asal data; kosong = YouTube
  id: string;
  title: string;
  subtitle: string;
  album?: string; // nama album (dari Spotify)
  thumb: string;
  durationSec?: number;
}

export interface SearchResponse {
  items: SearchItem[];
  nextPageToken?: string;
}

export interface PlaylistResponse {
  id: string;
  title: string;
  description: string;
  channel: string;
  thumb: string;
  items: SearchItem[];
  nextPageToken?: string;
}

export type ErrorCode =
  | 'NO_KEY' | 'INVALID_KEY' | 'QUOTA' | 'RATE_LIMIT' | 'TIMEOUT'
  | 'BAD_RESPONSE' | 'NOT_FOUND' | 'BAD_REQUEST' | 'UPSTREAM' | 'NETWORK';

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  tracks: Track[];
}
