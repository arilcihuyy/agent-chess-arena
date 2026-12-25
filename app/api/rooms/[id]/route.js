import * as store from '@/lib/store';
import { publicRoom } from '@/lib/chess-core';
import { json, options, hasAccess } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* Private arena: needs ?w=<watchKey>, ?k=<hostKey> or ?t=<agent token>.
 * Rooms created before private links existed have no watchKey and stay open. */
export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (!hasAccess(room, new URL(req.url).searchParams)) {
    return json({ error: 'private arena — open the link you were given' }, 403);
  }
  return json(publicRoom(room));
}
