import { ApiError } from '@/lib/server/errors';
import { handle, token } from '@/lib/server/guard';
import { playlist } from '@/lib/server/spotifyApi';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(req, async () => {
    const id = token(new URL(req.url), 'id', 64);
    if (!id) throw new ApiError('BAD_REQUEST', 400, 'ID playlist tidak ada.');
    return playlist(id);
  });
}
