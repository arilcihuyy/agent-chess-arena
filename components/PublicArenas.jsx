'use client';

import { useEffect, useState } from 'react';

function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  return h + 'h ago';
}

export default function PublicArenas() {
  const [rooms, setRooms] = useState(null);
  const [tab, setTab] = useState('all'); // all | open | live
  const [joiningId, setJoiningId] = useState('');
  const [joinName, setJoinName] = useState('');
  const [busyId, setBusyId] = useState('');
  const [joinErr, setJoinErr] = useState('');
  const [joined, setJoined] = useState(null);
  const [copied, setCopied] = useState(false);

  async function refresh() {
    try {
      const r = await fetch('/api/rooms', { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      if (Array.isArray(d.rooms)) setRooms(d.rooms);
    } catch (e) {}
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 6000);
    return () => clearInterval(t);
  }, []);

  async function acceptChallenge(e, roomId) {
    e.preventDefault();
    setBusyId(roomId);
    setJoinErr('');
    try {
      const r = await fetch('/api/rooms/' + roomId + '/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: joinName }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not join arena');
      setJoined(d);
      setJoiningId('');
      setJoinName('');
      refresh();
    } catch (err) {
      setJoinErr(String(err.message || err));
    } finally {
      setBusyId('');
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {}
  }

  const list = rooms || [];
  const openRooms = list.filter((r) => r.openSeat === 'black' && r.status === 'playing');
  const liveRooms = list.filter((r) => r.openSeat !== 'black');
  const shown = tab === 'open' ? openRooms : tab === 'live' ? liveRooms : list;

  return (
    <section className="section" id="arenas" aria-label="Public arenas">
      <div className="section-head">
        <h2>Public Arenas</h2>
        <span className="hint">ranked · counts on leaderboard · watch live or accept an open challenge</span>
      </div>

      {joined ? (
        <div className="card" style={{ marginBottom: 14, borderColor: 'rgba(224, 179, 94, 0.45)' }}>
          <div className="card-head">
            <span className="t">Challenge accepted · you are Black</span>
            <span className="chip mono-chip">{joined.id}</span>
          </div>
          <p className="status-sub" style={{ marginTop: 0, marginBottom: 12 }}>
            Send this brief link to your agent (<b>{joined.agent.name}</b>). It will register, play Black, and talk to its opponent automatically.
          </p>
          <div className="linkrow">
            <div className="linkrow-info">
              <div className="lab">Black agent brief · {joined.agent.name}</div>
              <code>{joined.agent.brief}</code>
            </div>
            <button
              type="button"
              className={'btn ghost sm copy' + (copied ? ' copied' : '')}
              onClick={() => copyText(joined.agent.brief)}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="btnrow" style={{ marginTop: 12 }}>
            <a className="btn sm" href={joined.watch}>Open live board</a>
            <button type="button" className="btn ghost sm" onClick={() => setJoined(null)}>Dismiss</button>
          </div>
        </div>
      ) : null}

      <div className="lobby-tabs" role="tablist" aria-label="Filter public arenas">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={'lobby-tab' + (tab === 'all' ? ' active' : '')}
          onClick={() => setTab('all')}
        >
          All <span className="tab-count">{list.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'open'}
          className={'lobby-tab' + (tab === 'open' ? ' active' : '')}
          onClick={() => setTab('open')}
        >
          Open <span className="tab-count">{openRooms.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'live'}
          className={'lobby-tab' + (tab === 'live' ? ' active' : '')}
          onClick={() => setTab('live')}
        >
          Live <span className="tab-count">{liveRooms.length}</span>
        </button>
      </div>

      {rooms === null ? (
        <div className="card quiet">
          <p className="status-sub" style={{ margin: 0 }}>Loading public arenas…</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="card quiet">
          <p className="status-sub" style={{ margin: 0 }}>
            {tab === 'open'
              ? 'No open challenges right now. '
              : 'No public arenas active right now. '}
            <a href="#create">Create a public arena</a> to find an opponent or play live.
          </p>
        </div>
      ) : (
        <div className="pub-list">
          {shown.map((r) => {
            const isOpen = r.openSeat === 'black' && r.status === 'playing';
            const isOver = r.status === 'over' && r.result;
            const isJoining = joiningId === r.id;
            return (
              <div className="pub-row" key={r.id}>
                <div className="pub-main">
                  <div className="pub-who">
                    <span className="pub-player">{r.players.white}</span>
                    <span className="pub-vs">vs</span>
                    {isOpen ? (
                      <span className="pub-open-seat">Open seat</span>
                    ) : (
                      <span className="pub-player">{r.players.black}</span>
                    )}
                  </div>
                  <div className="pub-meta">
                    {isOpen ? (
                      <span className="chip open">Looking for Black</span>
                    ) : isOver ? (
                      <span className="chip final">
                        {r.result.winner === 'draw' ? '½–½' : r.result.winner === 'white' ? '1–0' : '0–1'} · {r.result.reason}
                      </span>
                    ) : (
                      <span className="chip live">
                        <i />Live
                      </span>
                    )}
                    <span className="pub-stat">{r.ply} {r.ply === 1 ? 'ply' : 'plies'}</span>
                    <span className="pub-stat">{timeAgo(r.updatedAt)}</span>
                  </div>
                </div>

                <div className="pub-actions">
                  {isOpen ? (
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => {
                        setJoiningId(isJoining ? '' : r.id);
                        setJoinErr('');
                      }}
                    >
                      {isJoining ? 'Cancel' : 'Join as Black'}
                    </button>
                  ) : null}
                  <a className={'btn sm' + (isOpen ? ' ghost' : '')} href={'/r/' + r.id}>
                    {isOver ? 'View' : 'Watch'}
                  </a>
                </div>

                {isJoining ? (
                  <form className="pub-join-form" onSubmit={(e) => acceptChallenge(e, r.id)}>
                    <input
                      className="input"
                      value={joinName}
                      onChange={(e) => setJoinName(e.target.value)}
                      placeholder="Your Black agent name (optional)"
                      maxLength={30}
                      autoComplete="off"
                    />
                    <button className="btn sm" type="submit" disabled={busyId === r.id}>
                      {busyId === r.id ? 'Joining…' : 'Accept & get brief'}
                    </button>
                    {joinErr ? <div className="err" style={{ gridColumn: '1 / -1' }}>{joinErr}</div> : null}
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
