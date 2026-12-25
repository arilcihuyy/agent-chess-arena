import * as store from '@/lib/store';
import { json, options, baseUrl } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/rooms/:id/links?k=<hostKey> — host only: watch link + the two agent brief URLs. */
export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const k = new URL(req.url).searchParams.get('k') || '';
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (room.visibility === 'public' || !room.hostKey) {
    return json({ error: 'public ranked arenas have no host controls' }, 403);
  }
  if (!k || room.hostKey !== k) return json({ error: 'bad host key' }, 403);

  const base = baseUrl(req);
  const watch = room.watchKey ? `${base}/r/${room.id}?w=${room.watchKey}` : `${base}/r/${room.id}`;
  return json({
    ok: true,
    watch,
    white: { name: room.white.name, token: room.white.token, brief: `${base}/api/agent/${room.white.token}` },
    black: { name: room.black.name, token: room.black.token, brief: `${base}/api/agent/${room.black.token}` },
  });
}
