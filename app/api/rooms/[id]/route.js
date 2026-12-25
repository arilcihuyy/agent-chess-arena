import * as store from '@/lib/store';
import { publicRoom } from '@/lib/chess-core';
import { json, options } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

export async function GET(_req, ctx) {
  const { id } = await ctx.params;
  const room = await store.getRoom(String(id).toLowerCase());
  if (!room) return json({ error: 'room not found' }, 404);
  return json(publicRoom(room));
}
