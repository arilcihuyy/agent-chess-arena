import * as store from '@/lib/store';
import { json, options, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/delete {k} — host only: remove the arena (and its agent tokens) now. */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (room.visibility === 'public' || !room.hostKey) {
    return json({ error: 'public ranked arenas have no host controls — idle rooms auto-expire after 10 minutes' }, 403);
  }
  if (!b.k || room.hostKey !== b.k) return json({ error: 'bad host key' }, 403);
  await store.deleteRoom(room);
  return json({ ok: true, deleted: room.id });
}
