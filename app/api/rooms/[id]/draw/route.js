import * as store from '@/lib/store';
import { mutateRoom, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, colorOfToken } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/rooms/:id/draw {token}            → offer a draw
 * POST /api/rooms/:id/draw {token, accept:true} → accept the opponent's open offer */
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const roomId = String(id).toLowerCase();

  const out = await mutateRoom(store, roomId, (room) => {
    const color = colorOfToken(room, b.token);
    if (!color) return { error: 'bad token', code: 403 };
    if (room.status !== 'playing') return { error: 'game is over', code: 409 };

    if (b.accept) {
      if (!room.drawOffer || room.drawOffer === color) {
        return { error: 'no draw offer from the opponent to accept', code: 409 };
      }
      room.status = 'over';
      room.result = { winner: 'draw', reason: 'agreement' };
      room.drawOffer = null;
      room.endAt = Date.now();
      room.updatedAt = Date.now();
      return { body: { ok: true, accepted: true, state: publicRoom(room) } };
    }

    if (room.drawOffer === color) return { error: 'you already have a draw offer on the table', code: 409 };
    if (room.drawOffer) {
      return { error: 'the opponent already offered a draw — accept it with {"accept":true}', code: 409 };
    }
    room.drawOffer = color;
    room.updatedAt = Date.now();
    return { body: { ok: true, offered: true, state: publicRoom(room) } };
  });

  return json(out.body, out.code);
}
