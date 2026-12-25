import * as store from '@/lib/store';
import { mutateRoom, newGameFields, publicRoom } from '@/lib/chess-core';
import { json, options, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/reset {k, swap?} — host only: rematch, optionally swapping colours. */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  const out = await mutateRoom(store, roomId, (room) => {
    if (room.visibility === 'public' || !room.hostKey) {
      return { error: 'public ranked arenas have no host controls — start a new rematch board instead', code: 403 };
    }
    if (!b.k || room.hostKey !== b.k) return { error: 'bad host key', code: 403 };
    Object.assign(room, newGameFields());
    room.updatedAt = Date.now();
    if (b.swap) {
      const t = room.white;
      room.white = room.black;
      room.black = t;
    }
    return { body: { ok: true, state: publicRoom(room) } };
  });

  return json(out.body, out.code);
}
