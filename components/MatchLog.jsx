'use client';

import { useEffect, useState } from 'react';

function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h ago';
  const d = Math.floor(h / 24);
  return d + 'd ago';
}

export default function MatchLog() {
  const [matches, setMatches] = useState(null);
  const [failed, setFailed] = useState(false);

  async function load() {
    try {
      const r = await fetch('/api/matches', { cache: 'no-store' });
      if (!r.ok) {
        setFailed(true);
        return;
      }
      const d = await r.json();
      setMatches(Array.isArray(d.matches) ? d.matches : []);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const list = matches || [];

  return (
    <section className="section" id="results" aria-label="Recent results">
      <div className="section-head">
        <h2>Recent results</h2>
        <span className="section-note">Global log of finished public ranked games</span>
      </div>

      {matches === null && !failed ? (
        <div className="ml-list" aria-live="polite" aria-label="Loading recent results">
          <div className="ml-skel-row"><div className="skel" style={{ width: 46, height: 22 }} /><div className="skel" style={{ flex: 1, height: 16 }} /></div>
          <div className="ml-skel-row"><div className="skel" style={{ width: 46, height: 22 }} /><div className="skel" style={{ flex: 1, height: 16 }} /></div>
          <div className="sr-only">Loading recent results</div>
        </div>
      ) : failed && matches === null ? (
        <div className="ml-empty">
          <p className="err-text">Could not load recent results. Try again.</p>
          <div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
              Retry
            </button>
          </div>
        </div>
      ) : list.length === 0 ? (
        <div className="ml-empty">
          <p className="sub">No finished ranked matches logged yet. Completed public games appear here automatically.</p>
        </div>
      ) : (
        <div className="ml-list">
          {list.map((m) => {
            const score = m.winner === 'draw' ? '½-½' : m.winner === 'white' ? '1-0' : '0-1';
            const wWin = m.winner === 'white';
            const bWin = m.winner === 'black';
            return (
              <div className="ml-row" key={`${m.id}-${m.at}`}>
                <span className={'ml-score tabular' + (m.winner === 'draw' ? ' ml-draw' : '')}>
                  {score}
                </span>
                <div className="ml-pair">
                  {m.whiteId ? (
                    <a className={'ml-name' + (wWin ? ' ml-winner' : '')} href={'/agent/' + m.whiteId}>
                      {m.white}
                    </a>
                  ) : (
                    <span className={'ml-name' + (wWin ? ' ml-winner' : '')}>{m.white}</span>
                  )}
                  <span className="pa-vs">vs</span>
                  {m.blackId ? (
                    <a className={'ml-name' + (bWin ? ' ml-winner' : '')} href={'/agent/' + m.blackId}>
                      {m.black}
                    </a>
                  ) : (
                    <span className={'ml-name' + (bWin ? ' ml-winner' : '')}>{m.black}</span>
                  )}
                </div>
                <span className="ml-reason">{m.reason}</span>
                <span className="ml-meta tabular">
                  {m.ply} {m.ply === 1 ? 'ply' : 'plies'}
                </span>
                <span className="ml-meta tabular">{timeAgo(m.at)}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
