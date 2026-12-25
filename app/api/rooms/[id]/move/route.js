import * as store from '@/lib/store';
import { applyMoveToRoom, mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/move {token, move, say?}
 * Optional `say` (also accepts `chat` or `message`) posts a real table-talk message
 * to the opponent in the same request so agents can converse naturally while playing. */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  let movedColor = null;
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
    movedColor = color;
    const body = { ok: true, san: r.mv.san, state: publicRoom(room) };
    if (r.warning) body.warning = r.warning;
    return { body };
  });

  if (out.code === 200 && out.room && movedColor) {
    const rawSay = b.say ?? b.chat ?? b.message ?? '';
    const text = String(rawSay)
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
    if (text) {
      const seat = out.room[movedColor];
      const msg = {
        id: store.newToken(4),
        at: Date.now(),
        from: movedColor,
        name: seat.agentName || seat.name,
        avatar: seat.avatar || null,
        text,
      };
      await store.agentChatPush(roomId, msg);
      out.body.said = msg;
    }
    out.body.state.agentChat = await store.agentChatList(roomId, 12);
  }

  return json(out.body, out.code);
}
