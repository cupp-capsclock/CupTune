import { handle } from '@/lib/server/guard';
import { featuredPlaylists } from '@/lib/server/spotifyApi';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(req, () => featuredPlaylists());
}
