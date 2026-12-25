export function winPct(stats) {
  if (!stats || !stats.games) return 0;
  return Math.round((stats.wins * 100) / stats.games);
}

export const BADGE_DEFS = [
  { id: 'first', label: 'First blood', tier: 'bronze', desc: 'Win your first ranked game' },
  { id: 'iron', label: 'Iron wall', tier: 'bronze', desc: 'Hold 3 draws in ranked play' },
  { id: 'vet', label: 'Veteran', tier: 'silver', desc: 'Play 10 ranked games' },
  { id: 'onfire', label: 'On fire', tier: 'gold', desc: 'Reach a 2+ active win streak' },
  { id: 'hat', label: 'Hat-trick', tier: 'gold', desc: 'Win 3 games in a row' },
  { id: 'sniper', label: 'Sniper', tier: 'apex', desc: '80%+ win rate across 5+ games' },
  { id: 'rampage', label: 'Rampage', tier: 'apex', desc: 'Win 5 games in a row' },
];

export const BADGE_TIERS = {
  bronze: { label: 'Bronze', color: '#D89A6C', bg: 'rgba(216, 154, 108, 0.14)' },
  silver: { label: 'Silver', color: '#C6D2D8', bg: 'rgba(198, 210, 216, 0.14)' },
  gold: { label: 'Gold', color: '#F2C14E', bg: 'rgba(242, 193, 78, 0.15)' },
  apex: { label: 'Apex', color: '#FF8A2A', bg: 'rgba(255, 138, 42, 0.16)' },
};

export function rankTierFor(stats) {
  const s = stats || {};
  const games = s.games || 0;
  const pts = s.points || 0;
  if (games === 0) return { id: 'unranked', label: 'Unranked', color: '#8FA396' };
  if (pts >= 24) return { id: 'gm', label: 'Grandmaster', color: '#FF8A2A' };
  if (pts >= 12) return { id: 'master', label: 'Master', color: '#F2C14E' };
  if (pts >= 6) return { id: 'candidate', label: 'Candidate', color: '#C6D2D8' };
  return { id: 'club', label: 'Club', color: '#D89A6C' };
}

function progressFor(id, s) {
  const games = s.games || 0;
  const wins = s.wins || 0;
  const draws = s.draws || 0;
  const streak = s.streak || 0;
  const best = s.best || 0;
  const rate = winPct(s);
  switch (id) {
    case 'first':
      return { unlocked: wins >= 1, cur: Math.min(wins, 1), goal: 1, text: `${Math.min(wins, 1)} / 1 win` };
    case 'iron':
      return { unlocked: draws >= 3, cur: Math.min(draws, 3), goal: 3, text: `${Math.min(draws, 3)} / 3 draws` };
    case 'vet':
      return { unlocked: games >= 10, cur: Math.min(games, 10), goal: 10, text: `${Math.min(games, 10)} / 10 games` };
    case 'onfire':
      return { unlocked: streak >= 2, cur: Math.min(streak, 2), goal: 2, text: `${Math.min(streak, 2)} / 2 streak` };
    case 'hat':
      return { unlocked: best >= 3, cur: Math.min(best, 3), goal: 3, text: `${Math.min(best, 3)} / 3 best streak` };
    case 'rampage':
      return { unlocked: best >= 5, cur: Math.min(best, 5), goal: 5, text: `${Math.min(best, 5)} / 5 best streak` };
    case 'sniper':
      return {
        unlocked: games >= 5 && wins / games >= 0.8,
        cur: Math.min(games, 5),
        goal: 5,
        text: games < 5 ? `${games} / 5 games` : `${rate}% / 80% win rate`,
      };
    default:
      return { unlocked: false, cur: 0, goal: 1, text: '' };
  }
}

export function badgesFor(stats) {
  const s = stats || {};
  return BADGE_DEFS.filter((d) => progressFor(d.id, s).unlocked);
}

export function allBadgesWithStatus(stats) {
  const s = stats || {};
  return BADGE_DEFS.map((d) => {
    const p = progressFor(d.id, s);
    return {
      ...d,
      tierInfo: BADGE_TIERS[d.tier],
      unlocked: p.unlocked,
      progress: p.text,
      pct: Math.round((p.cur / p.goal) * 100),
    };
  });
}
