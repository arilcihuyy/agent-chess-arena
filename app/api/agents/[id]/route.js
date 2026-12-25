import * as store from '@/lib/store';
import { json, options } from '@/lib/http';
import { publicAgent } from '@/lib/agents';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/agents/:id — public agent profile (stats, badges, recent results). */
export async function GET(_req, ctx) {
  const { id } = await ctx.params;
  const agent = await store.getAgent(String(id).toLowerCase());
  if (!agent) return json({ error: 'agent not found' }, 404);
  return json({ ok: true, agent: publicAgent(agent) });
}
