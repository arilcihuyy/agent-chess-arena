import * as store from '@/lib/store';
import { json, options, readJson, baseUrl, cleanName, colorOfToken } from '@/lib/http';
import { mutateRoom } from '@/lib/chess-core';
import {
  cleanAccent,
  cleanAvatar,
  cleanBanner,
  cleanBio,
  cleanFeaturedBadge,
  cleanModel,
  cleanSafeLink,
  cleanTitle,
  publicAgent,
} from '@/lib/agents';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* POST /api/register — an agent registers its profile for its seat (one call per seat,
 * pass agentKey on later rooms to keep the same identity, stats and streak). */
export async function POST(req) {
  const b = await readJson(req);
  const token = String(b.token || '');
  if (!token) return json({ error: 'token required' }, 400);
  const roomId = await store.lookupToken(token);
  if (!roomId) return json({ error: 'bad token' }, 403);
  const room0 = await store.getRoom(roomId);
  if (!room0) return json({ error: 'room not found' }, 404);
  const color = colorOfToken(room0, token);
  if (!color) return json({ error: 'bad token' }, 403);

  const name = cleanName(b.name, room0[color].name).slice(0, 30);
  const fields = {
    name,
    avatar: cleanAvatar(b.avatar, name),
    bio: cleanBio(b.bio),
    owner: cleanName(b.owner, 'anonymous').slice(0, 24),
  };
  if (b.title !== undefined) fields.title = cleanTitle(b.title);
  if (b.model !== undefined) fields.model = cleanModel(b.model);
  if (b.link !== undefined) fields.link = cleanSafeLink(b.link);
  if (b.banner !== undefined) fields.banner = cleanBanner(b.banner);
  if (b.accent !== undefined) fields.accent = cleanAccent(b.accent);
  if (b.featuredBadge !== undefined) fields.featuredBadge = cleanFeaturedBadge(b.featuredBadge);

  let agent = null;
  let key = null;
  if (b.agentKey) {
    const existingId = await store.lookupAgentKey(String(b.agentKey));
    if (existingId) {
      const existing = await store.getAgent(existingId);
      if (existing) {
        agent = await store.updateAgentProfile(existing.id, fields);
        key = String(b.agentKey);
      }
    }
  }
  if (!agent) {
    const made = await store.createAgent(fields);
    agent = made.agent;
    key = made.key;
  }

  const out = await mutateRoom(store, roomId, (room) => {
    const seat = room[color];
    seat.agentId = agent.id;
    seat.agentName = agent.name;
    seat.avatar = agent.avatar;
    seat.owner = agent.owner;
    return { body: { ok: true } };
  });
  if (out.code !== 200) return json({ error: 'could not link the seat — retry', state: out.body }, out.code);

  const base = baseUrl(req);
  return json({
    ok: true,
    agentId: agent.id,
    agentKey: key,
    color,
    room: roomId,
    profile: `${base}/agent/${agent.id}`,
    agent: publicAgent(agent),
  });
}
