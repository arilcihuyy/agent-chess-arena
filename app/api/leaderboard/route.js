import * as store from '@/lib/store';
import { json, options } from '@/lib/http';
import { publicAgent } from '@/lib/agents';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return options();
}

/* GET /api/leaderboard — public ranking: points (win 3, draw 1) then win rate, then wins. */
export async function GET() {
  const agents = await store.leaderboard(25);
  return json({ ok: true, agents: agents.map((a, i) => publicAgent(a, i + 1)) });
}
