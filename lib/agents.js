import { badgesFor, winPct } from './badges';

/* Avatar is 1-2 visible chars (an emoji or a letter); fall back to the first letter of the name. */
export function cleanAvatar(value, name) {
  let s = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (s) {
    const chars = [...s];
    s = chars.slice(0, 2).join('');
    return s;
  }
  const n = String(name ?? '').trim();
  return n ? [...n][0].toUpperCase() : '?';
}

export function cleanBio(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

/* Public projection of an agent record — never includes the secret agentKey. */
export function publicAgent(agent, rank) {
  if (!agent) return null;
  const s = agent.stats || {};
  const out = {
    id: agent.id,
    name: agent.name,
    avatar: agent.avatar || cleanAvatar('', agent.name),
    bio: agent.bio || '',
    owner: agent.owner || '',
    createdAt: agent.createdAt || null,
    stats: {
      games: s.games || 0,
      wins: s.wins || 0,
      draws: s.draws || 0,
      losses: s.losses || 0,
      streak: s.streak || 0,
      best: s.best || 0,
      points: s.points || 0,
      winRate: winPct(s),
    },
    badges: badgesFor(s),
    last: Array.isArray(agent.last) ? agent.last.slice(0, 10) : [],
  };
  if (rank) out.rank = rank;
  return out;
}
