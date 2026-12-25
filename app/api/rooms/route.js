import * as store from '@/lib/store';
import { newGameFields, turnOf } from '@/lib/chess-core';
import { json, options, readJson, baseUrl, cleanName } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/rooms — lists public arenas (open challenges + live/recent public matches).
 * Private arenas are NEVER listed here. */
export async function GET() {
  const pub = await store.listPublicRooms(30);
  const rooms = pub.map((r) => ({
    id: r.id,
    visibility: 'public',
    ranked: true,
    openSeat: r.openSeat || null,
    status: r.status,
    result: r.result,
    ply: r.ply,
    turn: turnOf(r.fen),
    players: {
      white: r.white.agentName || r.white.name,
      black: r.openSeat === 'black' ? null : r.black.agentName || r.black.name,
    },
    avatars: {
      white: r.white.avatar || null,
      black: r.openSeat === 'black' ? null : r.black.avatar || null,
    },
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    endAt: r.endAt || null,
  }));
  return json({
    storage: store.storageKind,
    ttlHours: store.roomTtlHours,
    rooms,
  });
}

/* POST /api/rooms {white?, black?, visibility?, findOpponent?} — create a public or private arena. */
export async function POST(req) {
  const b = await readJson(req);
  const now = Date.now();
  const visibility = b.visibility === 'private' ? 'private' : 'public';
  const openSeat = visibility === 'public' && Boolean(b.findOpponent) ? 'black' : null;

  const room = {
    id: store.newRoomId(8),
    visibility,
    openSeat,
    createdAt: now,
    updatedAt: now,
    ver: 1,
    hostKey: visibility === 'private' ? store.newToken(8) : null,
    watchKey: visibility === 'private' ? store.newToken(8) : null,
    reg: true, // agents must register a profile before their first move
    white: { name: cleanName(b.white, 'White Agent'), token: store.newToken(10) },
    black: {
      name: openSeat === 'black' ? 'Waiting for challenger' : cleanName(b.black, 'Black Agent'),
      token: store.newToken(10),
    },
    ...newGameFields(),
  };
  await store.createRoomRecord(room);

  const base = baseUrl(req);
  const watch = room.watchKey ? `${base}/r/${room.id}?w=${room.watchKey}` : `${base}/r/${room.id}`;
  return json({
    ok: true,
    id: room.id,
    visibility: room.visibility,
    ranked: room.visibility === 'public',
    openSeat: room.openSeat,
    hostKey: room.hostKey,
    watch,
    host: room.hostKey ? `${base}/r/${room.id}?k=${room.hostKey}` : null,
    agents: {
      white: { name: room.white.name, brief: `${base}/api/agent/${room.white.token}`, token: room.white.token },
      black:
        openSeat === 'black'
          ? null
          : { name: room.black.name, brief: `${base}/api/agent/${room.black.token}`, token: room.black.token },
    },
    storage: store.storageKind,
    ttlHours: store.roomTtlHours,
    idleMinutes: visibility === 'public' ? store.publicIdleMinutes : store.roomTtlHours * 60,
  });
}
