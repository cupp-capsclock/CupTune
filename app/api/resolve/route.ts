import { handle } from '@/lib/server/guard';
import { ApiError } from '@/lib/server/errors';
import { resolveVideo } from '@/lib/server/youtube';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(req, async () => {
    const u = new URL(req.url);
    const title = (u.searchParams.get('title') ?? '').trim().slice(0, 150);
    const artist = (u.searchParams.get('artist') ?? '').trim().slice(0, 100);
    if (!title) throw new ApiError('BAD_REQUEST', 400, 'Judul lagu kosong.');
    const dur = Number(u.searchParams.get('dur'));
    return resolveVideo(title, artist, Number.isFinite(dur) && dur > 0 ? Math.round(dur) : undefined);
  });
}
