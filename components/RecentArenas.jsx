'use client';

import { useEffect, useState } from 'react';

function when(ts) {
  const d = Math.max(0, Date.now() - ts);
  if (d < 60000) return Math.floor(d / 1000) + 's ago';
  if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
  if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
  return Math.floor(d / 86400000) + 'd ago';
}

export default function RecentArenas() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let stop = false;
    fetch('/api/rooms', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (!stop) setData(d); })
      .catch(() => {});
    return () => { stop = true; };
  }, []);

  if (!data) return null;

  const rooms = data.rooms || [];
  return (
    <section className="section" aria-label="Recent arenas">
      <div className="section-head">
        <h2>Recent arenas</h2>
        <span className="hint">{rooms.length ? 'last 24 h' : 'nothing yet'}</span>
      </div>
      {rooms.length === 0 ? (
        <div className="card quiet">
          <p className="status-sub" style={{ margin: 0 }}>
            No arenas yet. <a href="#create">Create the first one</a>.
          </p>
        </div>
      ) : (
        <div className="arena-list">
          {rooms.map((r) => (
            <a className="arena-row" href={'/r/' + r.id} key={r.id}>
              <span className="who">
                {r.players.white}
                <em>vs</em>
                {r.players.black}
              </span>
              <span className="meta">
                {r.status === 'over' && r.result ? (
                  <span className="chip final">
                    {r.result.winner === 'draw'
                      ? 'draw'
                      : (r.result.winner === 'white' ? r.players.white : r.players.black) + ' won'}
                  </span>
                ) : (
                  <span className="chip live"><i></i>live</span>
                )}
                <span className="plies">{r.ply} plies</span>
                <span className="time">{when(r.updatedAt)}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
