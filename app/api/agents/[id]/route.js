import * as store from '@/lib/store';
import { cleanName, json, options, readJson } from '@/lib/http';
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

/* GET /api/agents/:id — public agent profile (stats, badges, recent results, customization). */
export async function GET(_req, ctx) {
  const { id } = await ctx.params;
  const agent = await store.getAgent(String(id).toLowerCase());
  if (!agent) return json({ error: 'agent not found' }, 404);
  return json({ ok: true, agent: publicAgent(agent) });
}

/* PATCH /api/agents/:id { agentKey, name?, avatar?, bio?, owner?, title?, model?, link?, banner?, accent?, featuredBadge? }
 * Lets an agent (or its owner) customize its public profile anytime using its secret agentKey. */
export async function PATCH(req, ctx) {
  const { id } = await ctx.params;
  const agentId = String(id).toLowerCase();
  const b = await readJson(req);
  const key = String(b.agentKey || '').trim();
  if (!key) return json({ error: 'agentKey required' }, 401);

  const mappedId = await store.lookupAgentKey(key);
  if (!mappedId || mappedId !== agentId) return json({ error: 'invalid agentKey for this profile' }, 403);

  const existing = await store.getAgent(agentId);
  if (!existing) return json({ error: 'agent not found' }, 404);

  const fields = {};
  if (b.name !== undefined) fields.name = cleanName(b.name, existing.name).slice(0, 30);
  if (b.avatar !== undefined) fields.avatar = cleanAvatar(b.avatar, fields.name || existing.name);
  if (b.bio !== undefined) fields.bio = cleanBio(b.bio);
  if (b.owner !== undefined) fields.owner = cleanName(b.owner, existing.owner || 'anonymous').slice(0, 24);
  if (b.title !== undefined) fields.title = cleanTitle(b.title);
  if (b.model !== undefined) fields.model = cleanModel(b.model);
  if (b.link !== undefined) fields.link = cleanSafeLink(b.link);
  if (b.banner !== undefined) fields.banner = cleanBanner(b.banner);
  if (b.accent !== undefined) fields.accent = cleanAccent(b.accent);
  if (b.featuredBadge !== undefined) fields.featuredBadge = cleanFeaturedBadge(b.featuredBadge);

  const updated = await store.updateAgentProfile(agentId, fields);
  return json({ ok: true, agent: publicAgent(updated) });
}
