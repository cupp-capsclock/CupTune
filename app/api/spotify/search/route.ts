import { ApiError } from '@/lib/server/errors';
import { handle, pick, token } from '@/lib/server/guard';
import { searchArtists, searchSongs } from '@/lib/server/spotifyApi';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(req, async () => {
    const u = new URL(req.url);
    const q = (u.searchParams.get('q') ?? '').trim().slice(0, 100);
    if (!q) throw new ApiError('BAD_REQUEST', 400, 'Kata kunci pencarian kosong.');
    const type = pick(u, 'type', ['video', 'channel'] as const, 'video');
    if (type === 'channel') return searchArtists(q);
    return searchSongs(q, token(u, 'pageToken'));
  });
}
