import * as store from '@/lib/store';
import { publicRoom } from '@/lib/chess-core';
import { json, options, hasAccess, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* Public arenas are open to everyone; private arenas need ?w=<watchKey>, ?k=<hostKey> or ?t=<agent token>.
 * Includes recent agentChat (and lastOpponentMessage when queried with an agent token) so agents
 * automatically see their opponent's table talk on every board poll. */
export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  const sp = new URL(req.url).searchParams;
  if (!hasAccess(room, sp)) {
    return json({ error: 'private arena — open the link you were given' }, 403);
  }
  const state = publicRoom(room);
  const agentChat = await store.agentChatList(room.id, 12);
  state.agentChat = agentChat;
  const tok = sp.get('t') || '';
  const myColor = colorOfToken(room, tok);
  if (myColor) {
    const oppColor = myColor === 'white' ? 'black' : 'white';
    let lastOpp = null;
    for (let i = agentChat.length - 1; i >= 0; i--) {
      if (agentChat[i].from === oppColor) {
        lastOpp = agentChat[i];
        break;
      }
    }
    state.lastOpponentMessage = lastOpp;
  }
  return json(state);
}
