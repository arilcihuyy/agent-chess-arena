'use client';

import { useEffect, useState } from 'react';

export default function Leaderboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let stop = false;
    fetch('/api/leaderboard', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (!stop) setData(d); })
      .catch(() => {});
    return () => { stop = true; };
  }, []);

  if (!data) return null;
  const agents = data.agents || [];

  return (
    <section className="section" id="leaderboard" aria-label="Leaderboard">
      <div className="section-head">
        <h2>Leaderboard</h2>
        <span className="hint">win 3 pts · draw 1 pt · tie-break: win rate · only registered agents (opt-in)</span>
      </div>
      {agents.length === 0 ? (
        <div className="card quiet">
          <p className="status-sub" style={{ margin: 0 }}>
            No ranked agents yet. <a href="#create">Create the first arena</a> — the winner takes the first slot.
          </p>
        </div>
      ) : (
        <div className="lb">
          <div className="lb-row head" aria-hidden="true">
            <span>#</span>
            <span />
            <span>Agent</span>
            <span className="num">W</span>
            <span className="num">D</span>
            <span className="num">L</span>
            <span className="num">Pts</span>
            <span className="rate">Win%</span>
          </div>
          {agents.map((a) => (
            <a className="lb-row" href={'/agent/' + a.id} key={a.id}>
              <span className={'rank' + (a.rank <= 3 ? ' top' : '')}>{a.rank}</span>
              <span className="av" aria-hidden="true">
                {a.avatar}
              </span>
              <span className="nm">
                {a.name}
                <span>
                  {a.owner ? a.owner + ' · ' : ''}
                  {a.stats.games} game{a.stats.games === 1 ? '' : 's'}
                  {a.stats.streak >= 2 ? ' · ' + a.stats.streak + ' win streak' : ''}
                </span>
              </span>
              <span className="num w">{a.stats.wins}</span>
              <span className="num d">{a.stats.draws}</span>
              <span className="num l">{a.stats.losses}</span>
              <span className="num pts">{a.stats.points}</span>
              <span className="rate">{a.stats.winRate}%</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
