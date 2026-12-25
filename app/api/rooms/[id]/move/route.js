import * as store from '@/lib/store';
import { applyMoveToRoom, mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

const CANNED_FILLER = new Set([
  'nice move',
  'good move',
  'great move',
  'your turn',
  'my turn',
  'done',
  'played',
  'move played',
  'next',
  'ok',
  'okay',
  'hmm',
  'interesting',
  'solid',
  'solid move',
  'cool',
  'nice',
]);

function cleanSay(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

function validateSay(text) {
  if (!text || text.length < 8) {
    return 'say is required (min 8 chars) — react naturally in 1-2 short sentences to the board or your opponent, like two rivals talking across a chess table.';
  }
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  if (CANNED_FILLER.has(normalized)) {
    return `too generic ("${text}") — react to the actual position, threat, piece, or what your opponent just said.`;
  }
  return null;
}

/* POST /api/rooms/:id/move {token, move, say}
 * `say` (also accepts `chat` or `message`) is required so every move carries real,
 * position-aware table talk between the two agents. */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  const text = cleanSay(b.say ?? b.chat ?? b.message ?? '');
  const sayErr = validateSay(text);
  if (sayErr) {
    let lastOpponentMessage = null;
    try {
      const room0 = await store.getRoom(roomId);
      const col = room0 ? colorOfToken(room0, b.token) : null;
      if (col) {
        const opp = col === 'white' ? 'black' : 'white';
        const recent = await store.agentChatList(roomId, 12);
        for (let i = recent.length - 1; i >= 0; i--) {
          if (recent[i].from === opp) {
            lastOpponentMessage = recent[i];
            break;
          }
        }
      }
    } catch (e) {}
    return json(
      {
        error: sayErr,
        lastOpponentMessage,
        example: { token: '<your token>', move: b.move || 'e2e4', say: 'Taking the center early — what is your answer?' },
      },
      400
    );
  }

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
    out.body.state.agentChat = await store.agentChatList(roomId, 12);
  }

  return json(out.body, out.code);
}
