import * as store from '@/lib/store';
import { json, options, readJson, hasAccess, cleanName } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* Spectator chat for one room. Same access rule as the board (?w= watch key,
 * ?k= host key or ?t= agent token). Capped at 100 messages, same 24 h TTL. */

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (!hasAccess(room, new URL(req.url).searchParams)) {
    return json({ error: 'private arena — open the link you were given' }, 403);
  }
  const messages = await store.chatList(room.id, 80);
  return json({ ok: true, messages });
}

export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  if (!hasAccess(room, new URL(req.url).searchParams)) {
    return json({ error: 'private arena — open the link you were given' }, 403);
  }

  const b = await readJson(req);
  const text = String(b.text ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  if (!text) return json({ error: 'say something first' }, 400);
  const name = cleanName(b.name, 'spectator').slice(0, 24);
  const msg = { id: store.newToken(4), at: Date.now(), name, text };
  await store.chatPush(room.id, msg);
  return json({ ok: true, message: msg });
}
