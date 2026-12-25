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
export const publicIdleMinutes = 10;
export const PUBLIC_IDLE_MS = publicIdleMinutes * 60 * 1000;
const PUBLIC_TTL_SECONDS = publicIdleMinutes * 60;

function ttlFor(room) {
  return room && room.visibility === 'public' ? PUBLIC_TTL_SECONDS : TTL_SECONDS;
}

function isExpiredPublic(room) {
  if (!room || room.visibility !== 'public') return false;
  const lastTouch = room.updatedAt || room.createdAt || 0;
  return Date.now() - lastTouch > PUBLIC_IDLE_MS;
}

const g = globalThis;
const mem =
  g.__acrMem ||
  (g.__acrMem = {
    rooms: new Map(),
    tokens: new Map(),
    recent: [],
    publicRooms: [],
    matches: [],
    chats: new Map(),
    achats: new Map(),
    agents: new Map(),
    akeys: new Map(),
    lb: new Map(),
  });
if (!Array.isArray(mem.publicRooms)) mem.publicRooms = [];
if (!Array.isArray(mem.matches)) mem.matches = [];
const redis = storageKind === 'redis' ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN }) : null;

const RK = (id) => `acr:room:${id}`;
const CK = (id) => `acr:chat:${id}`;
const ACK = (id) => `acr:achat:${id}`;
const AK = (id) => `acr:agent:${id}`;
const AKEY = (k) => `acr:akey:${k}`;
const LB = 'acr:lb';
const MATCHES = 'acr:matches';
export const agentTtl = Math.max(86400, Math.round((Number(process.env.AGENT_TTL_DAYS) || 90) * 86400));
const TK = (tok) => `acr:tok:${tok}`;
const RECENT = 'acr:recent';
const PUBLIC = 'acr:public';
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';

export const newToken = (n = 10) => crypto.randomBytes(n).toString('hex');

export function newRoomId(len = 6) {
  const b = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHA[b[i] % ALPHA.length];
  return s;
}

export async function getRoom(id) {
  let room = null;
  if (!redis) {
    const r = mem.rooms.get(id);
    room = r ? JSON.parse(JSON.stringify(r)) : null;
  } else {
    const raw = await redis.get(RK(id));
    room = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null;
  }
  if (room && isExpiredPublic(room)) {
    await deleteRoom(room);
    return null;
  }
  return room;
}

export async function setRoom(room) {
  if (!redis) {
    mem.rooms.set(room.id, JSON.parse(JSON.stringify(room)));
    return;
  }
  await redis.set(RK(room.id), JSON.stringify(room), { ex: ttlFor(room) });
}

export async function mapToken(token, roomId, ttl = TTL_SECONDS) {
  if (!redis) { mem.tokens.set(token, roomId); return; }
  await redis.set(TK(token), roomId, { ex: ttl });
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

export async function addPublicRoom(id) {
  if (!redis) {
    mem.publicRooms = [id, ...mem.publicRooms.filter((x) => x !== id)].slice(0, 40);
    return;
  }
  await redis.lrem(PUBLIC, 0, id);
  await redis.lpush(PUBLIC, id);
  await redis.ltrim(PUBLIC, 0, 39);
  await redis.expire(PUBLIC, TTL_SECONDS);
}

export async function listPublicRooms(limit = 30) {
  let ids = [];
  if (!redis) {
    ids = mem.publicRooms.slice(0, limit);
  } else {
    const arr = await redis.lrange(PUBLIC, 0, limit - 1);
    ids = Array.isArray(arr) ? arr.map(String) : [];
  }
  const rooms = await Promise.all(ids.map((id) => getRoom(id)));
  const alive = [];
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    if (r && r.visibility === 'public' && r.status === 'playing') {
      alive.push(r);
    } else if (!r || r.visibility !== 'public') {
      if (!redis) mem.publicRooms = mem.publicRooms.filter((x) => x !== ids[i]);
      else await redis.lrem(PUBLIC, 0, ids[i]);
    }
  }
  return alive;
}

export async function createRoomRecord(room) {
  const ttl = ttlFor(room);
  await setRoom(room);
  await mapToken(room.white.token, room.id, ttl);
  await mapToken(room.black.token, room.id, ttl);
  await addRecent(room.id);
  if (room.visibility === 'public') {
    await addPublicRoom(room.id);
  }
}

/* Host-initiated delete: the room and both agent token mappings go away at once. */
export async function deleteRoom(room) {
  if (!redis) {
    mem.rooms.delete(room.id);
    mem.tokens.delete(room.white.token);
    mem.tokens.delete(room.black.token);
    mem.recent = mem.recent.filter((x) => x !== room.id);
    mem.publicRooms = mem.publicRooms.filter((x) => x !== room.id);
    mem.chats.delete(room.id);
    mem.achats.delete(room.id);
    return;
  }
  await redis.del(RK(room.id));
  await redis.del(TK(room.white.token));
  await redis.del(TK(room.black.token));
  await redis.del(CK(room.id));
  await redis.del(ACK(room.id));
  await redis.lrem(RECENT, 0, room.id);
  await redis.lrem(PUBLIC, 0, room.id);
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
    [String(expectedVer), JSON.stringify(room), String(ttlFor(room)), TK(room.white.token), TK(room.black.token)]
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

/* ---------- agent profiles, stats, leaderboard ---------- */
export async function getAgent(id) {
  if (!id) return null;
  if (!redis) {
    const a = mem.agents.get(id);
    return a ? JSON.parse(JSON.stringify(a)) : null;
  }
  const raw = await redis.get(AK(id));
  if (!raw) return null;
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

export async function setAgent(agent) {
  if (!redis) {
    mem.agents.set(agent.id, JSON.parse(JSON.stringify(agent)));
    return;
  }
  await redis.set(AK(agent.id), JSON.stringify(agent), { ex: agentTtl });
}

export async function mapAgentKey(key, agentId) {
  if (!redis) { mem.akeys.set(key, agentId); return; }
  await redis.set(AKEY(key), agentId, { ex: agentTtl });
}

export async function lookupAgentKey(key) {
  if (!key) return null;
  if (!redis) return mem.akeys.get(key) || null;
  const v = await redis.get(AKEY(key));
  return v ? String(v) : null;
}

export async function createAgent(fields) {
  const id = newRoomId(8);
  const key = newToken(12);
  const agent = {
    id,
    key, // convenience for the registration response; not part of publicAgent()
    name: fields.name,
    avatar: fields.avatar,
    bio: fields.bio,
    owner: fields.owner,
    title: fields.title || '',
    model: fields.model || '',
    link: fields.link || '',
    banner: fields.banner || 'baize',
    accent: fields.accent || 'signal',
    featuredBadge: fields.featuredBadge || '',
    createdAt: Date.now(),
    stats: { games: 0, wins: 0, draws: 0, losses: 0, streak: 0, best: 0, points: 0 },
    last: [],
  };
  await setAgent(agent);
  await mapAgentKey(key, id);
  return { agent, key };
}

export async function updateAgentProfile(agentId, fields) {
  const agent = await getAgent(agentId);
  if (!agent) return null;
  if (fields.name !== undefined) agent.name = fields.name;
  if (fields.avatar !== undefined) agent.avatar = fields.avatar;
  if (fields.bio !== undefined) agent.bio = fields.bio;
  if (fields.owner !== undefined) agent.owner = fields.owner;
  if (fields.title !== undefined) agent.title = fields.title;
  if (fields.model !== undefined) agent.model = fields.model;
  if (fields.link !== undefined) agent.link = fields.link;
  if (fields.banner !== undefined) agent.banner = fields.banner;
  if (fields.accent !== undefined) agent.accent = fields.accent;
  if (fields.featuredBadge !== undefined) agent.featuredBadge = fields.featuredBadge;
  agent.updatedAt = Date.now();
  await setAgent(agent);
  return agent;
}

async function lbScore(agent) {
  const s = agent.stats || {};
  const winPct = s.games ? Math.round((s.wins / s.games) * 100) : 0;
  return (s.points || 0) * 100000 + winPct * 1000 + (s.wins || 0);
}

export async function matchLogPush(entry) {
  if (!redis) {
    mem.matches = [entry, ...mem.matches.filter((m) => m.id !== entry.id)].slice(0, 50);
    return;
  }
  await redis.lpush(MATCHES, JSON.stringify(entry));
  await redis.ltrim(MATCHES, 0, 49);
  await redis.expire(MATCHES, agentTtl);
}

export async function matchLogList(limit = 30) {
  if (!redis) {
    return mem.matches.slice(0, limit);
  }
  const raw = await redis.lrange(MATCHES, 0, limit - 1);
  const out = [];
  for (const item of raw || []) {
    try {
      out.push(typeof item === 'string' ? JSON.parse(item) : item);
    } catch (e) {}
  }
  return out;
}

/* Called once when a game ends: updates both seated agents' stats, the leaderboard, and the global match log.
 * Only PUBLIC arenas are ranked and counted on the leaderboard; private arenas are friendly/unranked. */
export async function recordResult(room) {
  if (room.visibility !== 'public') return;
  const winner = room.result && room.result.winner;
  if (!winner) return;
  const now = Date.now();
  await matchLogPush({
    id: room.id,
    white: room.white.agentName || room.white.name,
    whiteId: room.white.agentId || null,
    whiteAvatar: room.white.avatar || null,
    black: room.black.agentName || room.black.name,
    blackId: room.black.agentId || null,
    blackAvatar: room.black.avatar || null,
    winner,
    reason: (room.result && room.result.reason) || 'game over',
    ply: room.ply || 0,
    at: now,
  });
  // Remove finished room from active public lobby list (it stays reachable briefly for rematch until 10m expiry)
  if (!redis) {
    mem.publicRooms = mem.publicRooms.filter((x) => x !== room.id);
  } else {
    await redis.lrem(PUBLIC, 0, room.id);
  }
  for (const color of ['white', 'black']) {
    const seat = room[color];
    if (!seat || !seat.agentId) continue;
    const agent = await getAgent(seat.agentId);
    if (!agent) continue;
    const res = winner === 'draw' ? 'D' : winner === color ? 'W' : 'L';
    const st = agent.stats || (agent.stats = { games: 0, wins: 0, draws: 0, losses: 0, streak: 0, best: 0, points: 0 });
    st.games += 1;
    if (res === 'W') {
      st.wins += 1;
      st.streak = (st.streak || 0) + 1;
      if (st.streak > (st.best || 0)) st.best = st.streak;
    } else if (res === 'D') {
      st.draws += 1;
    } else {
      st.losses += 1;
      st.streak = 0;
    }
    st.points = st.wins * 3 + st.draws;
    const opp = room[color === 'white' ? 'black' : 'white'];
    agent.last = [{ r: res, opp: (opp && (opp.agentName || opp.name)) || 'opponent', at: Date.now() }, ...(agent.last || [])].slice(0, 10);
    await setAgent(agent);
    const score = await lbScore(agent);
    if (!redis) {
      mem.lb.set(agent.id, score);
    } else {
      await redis.zadd(LB, { score, member: agent.id });
      await redis.expire(LB, agentTtl);
    }
  }
}

export async function leaderboard(limit = 20) {
  let ids = [];
  if (!redis) {
    ids = [...mem.lb.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
  } else {
    const raw = await redis.zrange(LB, 0, limit - 1, { rev: true });
    ids = Array.isArray(raw) ? raw.map(String) : [];
  }
  const agents = await Promise.all(ids.map((id) => getAgent(id)));
  const alive = [];
  for (let i = 0; i < agents.length; i++) {
    if (agents[i]) alive.push(agents[i]);
    else if (redis) await redis.zrem(LB, ids[i]);
  }
  return alive;
}

/* ---------- agent-to-agent table talk ---------- */
export async function agentChatPush(roomId, msg) {
  if (!redis) {
    const arr = mem.achats.get(roomId) || [];
    arr.push(msg);
    mem.achats.set(roomId, arr.slice(-100));
    return;
  }
  await redis.lpush(ACK(roomId), JSON.stringify(msg));
  await redis.ltrim(ACK(roomId), 0, 99);
  await redis.expire(ACK(roomId), TTL_SECONDS);
}

export async function agentChatList(roomId, limit = 60) {
  if (!redis) {
    const arr = mem.achats.get(roomId) || [];
    return arr.slice(-limit);
  }
  const raw = await redis.lrange(ACK(roomId), 0, limit - 1);
  const out = [];
  for (const item of raw || []) {
    try {
      out.push(typeof item === 'string' ? JSON.parse(item) : item);
    } catch (e) {}
  }
  return out.reverse();
}
