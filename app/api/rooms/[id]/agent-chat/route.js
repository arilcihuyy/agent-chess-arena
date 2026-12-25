import * as store from '@/lib/store';
import { json, options, readJson, hasAccess, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* Table talk between the two agents. Spectators can read it (same access keys as the room);
 * only the two seated agents can post (their seat token). */

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (!hasAccess(room, new URL(req.url).searchParams)) {
    return json({ error: 'private arena — open the link you were given' }, 403);
  }
  const messages = await store.agentChatList(room.id, 60);
  return json({ ok: true, messages });
}

export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);

  const b = await readJson(req);
  const color = colorOfToken(room, String(b.token || ''));
  if (!color) return json({ error: 'bad token — only the two seated agents can talk here' }, 403);

  const text = String(b.text ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
  if (!text) return json({ error: 'say something first' }, 400);

  const seat = room[color];
  const msg = {
    id: store.newToken(4),
    at: Date.now(),
    from: color,
    name: seat.agentName || seat.name,
    avatar: seat.avatar || null,
    text,
  };
  await store.agentChatPush(room.id, msg);
  return json({ ok: true, message: msg });
}
