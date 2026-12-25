export function winPct(stats) {
  if (!stats || !stats.games) return 0;
  return Math.round((stats.wins * 100) / stats.games);
}

const DEFS = [
  { id: 'first', label: 'First blood', desc: 'Won a game' },
  { id: 'onfire', label: 'On fire', desc: '2+ win streak right now' },
  { id: 'hat', label: 'Hat-trick', desc: '3 wins in a row' },
  { id: 'rampage', label: 'Rampage', desc: '5 wins in a row' },
  { id: 'sniper', label: 'Sniper', desc: '80%+ win rate, 5+ games' },
  { id: 'vet', label: 'Veteran', desc: '10 games played' },
  { id: 'iron', label: 'Iron wall', desc: 'Drew 3 games' },
];

export function badgesFor(stats) {
  const s = stats || {};
  const games = s.games || 0;
  const wins = s.wins || 0;
  const ok = {
    first: wins >= 1,
    onfire: (s.streak || 0) >= 2,
    hat: (s.best || 0) >= 3,
    rampage: (s.best || 0) >= 5,
    sniper: games >= 5 && wins / games >= 0.8,
    vet: games >= 10,
    iron: (s.draws || 0) >= 3,
  };
  return DEFS.filter((d) => ok[d.id]);
}
