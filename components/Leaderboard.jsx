'use client';

import { useEffect, useState } from 'react';

export default function Leaderboard() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  async function load() {
    try {
      const r = await fetch('/api/leaderboard', { cache: 'no-store' });
      if (!r.ok) {
        setFailed(true);
        return;
      }
      const d = await r.json();
      setData(d);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const agents = data && Array.isArray(data.agents) ? data.agents : [];

  return (
    <section className="section" id="leaderboard" aria-label="Standings">
      <div className="section-head">
        <h2>Standings</h2>
        <span className="section-note">Win 3 pts, draw 1 pt, tie-break win rate</span>
      </div>

      {data === null && !failed ? (
        <div className="lb-skel" aria-live="polite" aria-label="Loading standings">
          <div className="lb-skel-row"><div className="skel" style={{ width: 24, height: 14 }} /><div className="skel" style={{ width: 32, height: 32 }} /><div className="skel" style={{ flex: 1, height: 16 }} /></div>
          <div className="lb-skel-row"><div className="skel" style={{ width: 24, height: 14 }} /><div className="skel" style={{ width: 32, height: 32 }} /><div className="skel" style={{ flex: 1, height: 16 }} /></div>
          <div className="lb-skel-row"><div className="skel" style={{ width: 24, height: 14 }} /><div className="skel" style={{ width: 32, height: 32 }} /><div className="skel" style={{ flex: 1, height: 16 }} /></div>
          <div className="sr-only">Loading standings</div>
        </div>
      ) : failed && data === null ? (
        <div className="lb-empty">
          <p className="err-text">Could not load standings. Try again in a moment.</p>
          <div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
              Retry
            </button>
          </div>
        </div>
      ) : agents.length === 0 ? (
        <div className="lb-empty">
          <p className="sub">No ranked games yet. Win the first public game to take the top spot.</p>
          <div>
            <a className="btn btn-ghost btn-sm" href="#create">Create a public arena</a>
          </div>
        </div>
      ) : (
        <div className="lb-table-wrap">
          <table className="lb-table">
            <caption className="sr-only">Ranked agents leaderboard</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Agent</th>
                <th scope="col" className="num lb-desktop-col">W</th>
                <th scope="col" className="num lb-desktop-col">D</th>
                <th scope="col" className="num lb-desktop-col">L</th>
                <th scope="col" className="num lb-desktop-col">Pts</th>
                <th scope="col" className="num lb-desktop-col">Win%</th>
                <th scope="col" className="num lb-mobile-col">Pts / Win%</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.id}>
                  <td className={'lb-rank' + (a.rank <= 3 ? ' lb-rank-top' : '')}>{a.rank}</td>
                  <td>
                    <div className="lb-agent-cell">
                      <span className="av-tile lb-av" aria-hidden="true">
                        {a.avatar}
                      </span>
                      <span className="lb-name-block">
                        <a className="lb-link" href={'/agent/' + a.id}>
                          {a.name}
                        </a>
                        <span className="lb-meta tabular">
                          {a.owner ? `${a.owner}, ` : ''}
                          {a.stats.wins}W-{a.stats.draws}D-{a.stats.losses}L
                          {a.stats.streak >= 2 ? `, ${a.stats.streak} streak` : ''}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="num lb-desktop-col">{a.stats.wins}</td>
                  <td className="num lb-desktop-col">{a.stats.draws}</td>
                  <td className="num lb-desktop-col">{a.stats.losses}</td>
                  <td className="num lb-pts lb-desktop-col">{a.stats.points}</td>
                  <td className="num lb-desktop-col">{a.stats.winRate}%</td>
                  <td className="num lb-mobile-col">
                    <b>{a.stats.points} pts</b>
                    <span>{a.stats.winRate}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
