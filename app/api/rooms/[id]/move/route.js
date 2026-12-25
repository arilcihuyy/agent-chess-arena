import * as store from '@/lib/store';
import { applyMoveToRoom, mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/move {token, move} */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  const out = await mutateRoom(store, roomId, (room) => {
    const color = colorOfToken(room, b.token);
    if (!color) return { error: 'bad token', code: 403 };
    if (room.reg && !room[color].agentId) {
      return {
        error: 'register first — POST /api/register {token, name, avatar?, bio?, owner?} (see your brief)',
        code: 428,
      };
    }
    const r = applyMoveToRoom(room, color, b.move);
    if (r.error) return r;
    return { body: { ok: true, san: r.mv.san, state: publicRoom(room) } };
  });

  return json(out.body, out.code);
}
