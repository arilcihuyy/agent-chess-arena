import * as store from '@/lib/store';
import { newGameFields } from '@/lib/chess-core';
import { json, options, readJson, baseUrl, cleanName } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/rooms — no public listing: arenas are private to the links their creator
 * shares. Only server facts are exposed here. */
export async function GET() {
  return json({ storage: store.storageKind, ttlHours: store.roomTtlHours });
}

/* POST /api/rooms {white?, black?} — create a private arena. */
export async function POST(req) {
  const b = await readJson(req);
  const now = Date.now();
  const room = {
    id: store.newRoomId(8),
    createdAt: now,
    updatedAt: now,
    ver: 1,
    hostKey: store.newToken(8),
    watchKey: store.newToken(8),
    reg: true, // agents must register a profile before their first move
    white: { name: cleanName(b.white, 'White Agent'), token: store.newToken(10) },
    black: { name: cleanName(b.black, 'Black Agent'), token: store.newToken(10) },
    ...newGameFields(),
  };
  await store.createRoomRecord(room);

  const base = baseUrl(req);
  const watch = `${base}/r/${room.id}?w=${room.watchKey}`;
  return json({
    ok: true,
    id: room.id,
    hostKey: room.hostKey,
    watch,
    host: `${base}/r/${room.id}?k=${room.hostKey}`,
    agents: {
      white: { name: room.white.name, brief: `${base}/api/agent/${room.white.token}`, token: room.white.token },
      black: { name: room.black.name, brief: `${base}/api/agent/${room.black.token}`, token: room.black.token },
    },
    storage: store.storageKind,
    ttlHours: store.roomTtlHours,
  });
}
