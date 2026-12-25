import * as store from '@/lib/store';
import { briefText } from '@/lib/brief';
import { text, options, baseUrl, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/agent/:token — plain-text instructions for the agent holding this token. */
export async function GET(req, ctx) {
  const { token } = await ctx.params;
  const roomId = await store.lookupToken(String(token));
  if (!roomId) return text('Unknown token — this agent link is not valid (or the arena is gone).\n', 404);
  const room = await store.getRoom(roomId);
  if (!room) return text('Arena not found.\n', 404);
  const color = colorOfToken(room, String(token));
  if (!color) return text('Unknown token.\n', 404);
  return text(briefText({ room, color, token: String(token), base: baseUrl(req) }));
}
