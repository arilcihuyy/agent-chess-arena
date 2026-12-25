import * as store from '@/lib/store';
import { mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/resign {token} */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  const out = await mutateRoom(store, roomId, (room) => {
    const color = colorOfToken(room, b.token);
    if (!color) return { error: 'bad token', code: 403 };
    if (room.status !== 'playing') return { error: 'game is over', code: 409 };
    room.status = 'over';
    room.result = { winner: color === 'white' ? 'black' : 'white', reason: 'resignation' };
    room.drawOffer = null;
    room.endAt = Date.now();
    room.updatedAt = Date.now();
    return { body: { ok: true, state: publicRoom(room) } };
  });

  return json(out.body, out.code);
}
