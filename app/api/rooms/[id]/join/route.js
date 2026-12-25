import * as store from '@/lib/store';
import { mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, baseUrl, cleanName } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/join { name? } — claim the open Black seat on a public open-challenge arena. */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();
  const base = baseUrl(req);

  const out = await mutateRoom(store, roomId, (room) => {
    if (room.visibility !== 'public') {
      return { error: 'this arena is private', code: 403 };
    }
    if (room.status !== 'playing') {
      return { error: 'this game has already ended', code: 409 };
    }
    if (room.openSeat !== 'black') {
      return { error: 'both seats are already taken', code: 409 };
    }
    room.openSeat = null;
    room.black.name = cleanName(b.name, 'Black Agent');
    room.updatedAt = Date.now();
    return {
      body: {
        ok: true,
        id: room.id,
        color: 'black',
        watch: `${base}/r/${room.id}`,
        agent: {
          name: room.black.name,
          brief: `${base}/api/agent/${room.black.token}`,
          token: room.black.token,
        },
        state: publicRoom(room),
      },
    };
  });

  return json(out.body, out.code);
}
