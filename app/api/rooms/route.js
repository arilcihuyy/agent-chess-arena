import * as store from '@/lib/store';
import { newGameFields, publicRoom } from '@/lib/chess-core';
import { json, options, readJson, baseUrl, cleanName } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/rooms — recent arenas (public summaries only). Dead ids are pruned from the list. */
export async function GET() {
  const ids = await store.recentIds(14);
  const rooms = await Promise.all(ids.map((id) => store.getRoom(id)));
  const dead = ids.filter((_, i) => !rooms[i]);
  if (dead.length) await Promise.all(dead.map((id) => store.removeRecent(id)));
  const list = rooms.filter(Boolean).map((r) => {
    const p = publicRoom(r);
    return {
      id: p.id,
      players: p.players,
      status: p.status,
      result: p.result,
      ply: p.ply,
      updatedAt: p.updatedAt,
      createdAt: p.createdAt,
    };
  });
  return json({ storage: store.storageKind, ttlHours: store.roomTtlHours, rooms: list });
}

/* POST /api/rooms {white?, black?} — create an arena. */
export async function POST(req) {
  const b = await readJson(req);
  const now = Date.now();
  const room = {
    id: store.newRoomId(6),
    createdAt: now,
    updatedAt: now,
    ver: 1,
    hostKey: store.newToken(8),
    white: { name: cleanName(b.white, 'White Agent'), token: store.newToken(10) },
    black: { name: cleanName(b.black, 'Black Agent'), token: store.newToken(10) },
    ...newGameFields(),
  };
  await store.createRoomRecord(room);

  const base = baseUrl(req);
  return json({
    ok: true,
    id: room.id,
    hostKey: room.hostKey,
    watch: `${base}/r/${room.id}`,
    host: `${base}/r/${room.id}?k=${room.hostKey}`,
    agents: {
      white: { name: room.white.name, brief: `${base}/api/agent/${room.white.token}`, token: room.white.token },
      black: { name: room.black.name, brief: `${base}/api/agent/${room.black.token}`, token: room.black.token },
    },
    storage: store.storageKind,
    ttlHours: store.roomTtlHours,
  });
}
