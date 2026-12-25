import { Redis } from '@upstash/redis';
import crypto from 'node:crypto';

/*
 * Storage adapter.
 *  - Production (Vercel): Upstash Redis / Vercel KV REST via env vars:
 *      UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *      (or the legacy KV_REST_API_URL + KV_REST_API_TOKEN)
 *  - Local dev / no env: an in-process Map (single process only, not for production).
 *
 * Housekeeping: every room key and token key carries a TTL (ROOM_TTL_HOURS, default 24 h)
 * that is refreshed on each write, so idle arenas expire by themselves and the free-tier
 * database does not grow without bound. Hosts can also delete an arena immediately.
 */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
export const storageKind = REDIS_URL && REDIS_TOKEN ? 'redis' : 'memory';

export const roomTtlHours = Math.max(1, Number(process.env.ROOM_TTL_HOURS) || 24);
const TTL_SECONDS = Math.round(roomTtlHours * 3600);

const g = globalThis;
const mem = g.__acrMem || (g.__acrMem = { rooms: new Map(), tokens: new Map(), recent: [], chats: new Map() });
const redis = storageKind === 'redis' ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN }) : null;

const RK = (id) => `acr:room:${id}`;
const CK = (id) => `acr:chat:${id}`;
const TK = (tok) => `acr:tok:${tok}`;
const RECENT = 'acr:recent';
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';

export const newToken = (n = 10) => crypto.randomBytes(n).toString('hex');

export function newRoomId(len = 6) {
  const b = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHA[b[i] % ALPHA.length];
  return s;
}

export async function getRoom(id) {
  if (!redis) {
    const r = mem.rooms.get(id);
    return r ? JSON.parse(JSON.stringify(r)) : null;
  }
  const raw = await redis.get(RK(id));
  if (!raw) return null;
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

export async function setRoom(room) {
  if (!redis) {
    mem.rooms.set(room.id, JSON.parse(JSON.stringify(room)));
    return;
  }
  await redis.set(RK(room.id), JSON.stringify(room), { ex: TTL_SECONDS });
}

export async function mapToken(token, roomId) {
  if (!redis) { mem.tokens.set(token, roomId); return; }
  await redis.set(TK(token), roomId, { ex: TTL_SECONDS });
}

export async function lookupToken(token) {
  if (!token) return null;
  if (!redis) return mem.tokens.get(token) || null;
  const v = await redis.get(TK(token));
  return v ? String(v) : null;
}

export async function addRecent(id) {
  if (!redis) {
    mem.recent = [id, ...mem.recent.filter((x) => x !== id)].slice(0, 30);
    return;
  }
  await redis.lpush(RECENT, id);
  await redis.ltrim(RECENT, 0, 29);
  await redis.expire(RECENT, TTL_SECONDS);
}

export async function recentIds(limit = 14) {
  if (!redis) return mem.recent.slice(0, limit);
  const arr = await redis.lrange(RECENT, 0, limit - 1);
  return Array.isArray(arr) ? arr.map(String) : [];
}

export async function removeRecent(id) {
  if (!redis) {
    mem.recent = mem.recent.filter((x) => x !== id);
    return;
  }
  await redis.lrem(RECENT, 0, id);
}

export async function createRoomRecord(room) {
  await setRoom(room);
  await mapToken(room.white.token, room.id);
  await mapToken(room.black.token, room.id);
  await addRecent(room.id);
}

/* Host-initiated delete: the room and both agent token mappings go away at once. */
export async function deleteRoom(room) {
  if (!redis) {
    mem.rooms.delete(room.id);
    mem.tokens.delete(room.white.token);
    mem.tokens.delete(room.black.token);
    mem.recent = mem.recent.filter((x) => x !== room.id);
    mem.chats.delete(room.id);
    return;
  }
  await redis.del(RK(room.id));
  await redis.del(TK(room.white.token));
  await redis.del(TK(room.black.token));
  await redis.del(CK(room.id));
  await redis.lrem(RECENT, 0, room.id);
}

/* Compare-and-set on room.ver: only writes if the stored version matches, and refreshes
 * the TTL of the room plus both token keys in the same atomic step.
 * Returns 1 written, 0 version conflict, -1 missing. */
const CAS_LUA = `local cur = redis.call('GET', KEYS[1])
if not cur then return -1 end
local ok, obj = pcall(cjson.decode, cur)
if not ok then return -2 end
if tonumber(obj.ver) ~= tonumber(ARGV[1]) then return 0 end
local ttl = tonumber(ARGV[3])
redis.call('SET', KEYS[1], ARGV[2], 'EX', ttl)
for i = 4, #ARGV do redis.call('EXPIRE', ARGV[i], ttl) end
return 1`;

export async function casRoom(room, expectedVer) {
  if (!redis) {
    const cur = mem.rooms.get(room.id);
    if (!cur) return -1;
    if (cur.ver !== expectedVer) return 0;
    mem.rooms.set(room.id, JSON.parse(JSON.stringify(room)));
    return 1;
  }
  const res = await redis.eval(
    CAS_LUA,
    [RK(room.id)],
    [String(expectedVer), JSON.stringify(room), String(TTL_SECONDS), TK(room.white.token), TK(room.black.token)]
  );
  return Number(res);
}

/* ---------- spectator chat (per room, capped, same TTL as the room) ---------- */
export async function chatPush(roomId, msg) {
  if (!redis) {
    const arr = mem.chats.get(roomId) || [];
    arr.push(msg);
    mem.chats.set(roomId, arr.slice(-100));
    return;
  }
  await redis.lpush(CK(roomId), JSON.stringify(msg));
  await redis.ltrim(CK(roomId), 0, 99);
  await redis.expire(CK(roomId), TTL_SECONDS);
}

export async function chatList(roomId, limit = 80) {
  if (!redis) {
    const arr = mem.chats.get(roomId) || [];
    return arr.slice(-limit);
  }
  const raw = await redis.lrange(CK(roomId), 0, limit - 1);
  const out = [];
  for (const item of raw || []) {
    try {
      out.push(typeof item === 'string' ? JSON.parse(item) : item);
    } catch (e) {
      /* skip malformed */
    }
  }
  return out.reverse(); // chronological
}
