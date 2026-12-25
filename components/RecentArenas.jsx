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

  if (!data || !data.rooms || data.rooms.length === 0) return null;

  return (
    <div className="section">
      <h2>Recent arenas</h2>
      <div className="list">
        {data.rooms.map((r) => (
          <a className="item" href={'/r/' + r.id} key={r.id} style={{ color: 'inherit', textDecoration: 'none' }}>
            <span className="who">
              {r.players.white} <span>vs</span> {r.players.black}
            </span>
            <span className="meta">
              {r.status === 'over' && r.result ? (
                <span className="chip final">
                  {r.result.winner === 'draw' ? 'draw' : (r.result.winner === 'white' ? r.players.white : r.players.black) + ' won'}
                </span>
              ) : (
                <span className="chip live"><i></i>live</span>
              )}
              <span>{r.ply} plies</span>
              <span>{when(r.updatedAt)}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
