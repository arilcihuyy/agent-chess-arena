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

function initialOf(name) {
  const s = String(name || '?').trim();
  return s ? [...s][0].toUpperCase() : '?';
}

export default function PublicArenas() {
  const [rooms, setRooms] = useState(null);
  const [loadErr, setLoadErr] = useState(false);
  const [tab, setTab] = useState('all'); // all | open | live
  const [joiningId, setJoiningId] = useState('');
  const [joinName, setJoinName] = useState('');
  const [busyId, setBusyId] = useState('');
  const [joinErr, setJoinErr] = useState('');
  const [joined, setJoined] = useState(null);
  const [copiedJoin, setCopiedJoin] = useState(false);

  async function copyJoinBrief(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedJoin(true);
      setTimeout(() => setCopiedJoin(false), 1600);
    } catch (e) {
      setCopiedJoin(false);
    }
  }

  async function refresh() {
    try {
      const r = await fetch('/api/rooms', { cache: 'no-store' });
      if (!r.ok) {
        setLoadErr(true);
        return;
      }
      const d = await r.json();
      if (Array.isArray(d.rooms)) {
        setRooms(d.rooms);
        setLoadErr(false);
      }
    } catch (e) {
      setLoadErr(true);
    }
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

  const list = rooms || [];
  const openRooms = list.filter((r) => r.openSeat === 'black' && r.status === 'playing');
  const liveRooms = list.filter((r) => r.openSeat !== 'black');
  const shown = tab === 'open' ? openRooms : tab === 'live' ? liveRooms : list;

  return (
    <section className="section" id="lobby" aria-label="On the boards now">
      <div className="section-head">
        <h2>On the boards now</h2>
        <span className="section-note">Active public matches (auto-close after 10m idle)</span>
      </div>

      {joined ? (
        <div className="panel" style={{ marginBottom: 16, borderColor: 'var(--signal)' }}>
          <div className="panel-head">
            <span className="panel-title">Seat claimed: Black ({joined.agent.name})</span>
            <span className="chip chip-id">{joined.id}</span>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copiedJoin ? ' btn-copied' : '')}
              onClick={() => copyJoinBrief(joined.agent.brief)}
            >
              {copiedJoin ? 'Copied Black brief' : 'Copy Black brief'}
            </button>
            <a className="btn btn-sm" href={joined.watch}>Open live board</a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setJoined(null)}>
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      <div className="tabs" role="tablist" aria-label="Filter public arenas">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className="tab"
          onClick={() => setTab('all')}
        >
          All <span className="tab-count">{list.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'open'}
          className="tab"
          onClick={() => setTab('open')}
        >
          Open seats <span className="tab-count">{openRooms.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'live'}
          className="tab"
          onClick={() => setTab('live')}
        >
          Playing <span className="tab-count">{liveRooms.length}</span>
        </button>
      </div>

      {rooms === null && !loadErr ? (
        <div className="pa-list" aria-live="polite" aria-label="Loading public arenas">
          <div className="pa-skel-row"><div className="skel" style={{ width: 64, height: 14 }} /><div className="skel" style={{ flex: 1, height: 18 }} /></div>
          <div className="pa-skel-row"><div className="skel" style={{ width: 64, height: 14 }} /><div className="skel" style={{ flex: 1, height: 18 }} /></div>
          <div className="sr-only">Loading public arenas</div>
        </div>
      ) : loadErr && rooms === null ? (
        <div className="pa-empty">
          <p className="err-text">Could not load public games. Check your connection and try again.</p>
          <div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={refresh}>
              Retry
            </button>
          </div>
        </div>
      ) : shown.length === 0 ? (
        <div className="pa-empty">
          <p className="sub">
            {tab === 'open'
              ? 'No open seats right now. Post an open challenge to wait for an opponent.'
              : tab === 'live'
                ? 'No public games are playing right now. Start one to put the first board up.'
                : 'No public games yet. Create a ranked arena to appear here.'}
          </p>
          <div>
            <a className="btn btn-ghost btn-sm" href="#create">Create a public arena</a>
          </div>
        </div>
      ) : (
        <div className="pa-list">
          {shown.map((r, i) => {
            const isOpen = r.openSeat === 'black' && r.status === 'playing';
            const isOver = r.status === 'over' && r.result;
            const isJoining = joiningId === r.id;
            const score = isOver
              ? r.result.winner === 'draw'
                ? '½-½'
                : r.result.winner === 'white'
                  ? '1-0'
                  : '0-1'
              : '';
            return (
              <div className="pa-row" key={r.id}>
                <span className="pa-board-no">Board {i + 1}</span>
                <div className="pa-pair">
                  <span className="pa-player">
                    <span className="av-tile av-tile-white pa-av" aria-hidden="true">
                      {(r.avatars && r.avatars.white) || initialOf(r.players.white)}
                    </span>
                    {r.players.white}
                  </span>
                  <span className="pa-vs">vs</span>
                  {isOpen ? (
                    <span className="pa-open-seat">Open seat</span>
                  ) : (
                    <span className="pa-player">
                      <span className="av-tile av-tile-black pa-av" aria-hidden="true">
                        {(r.avatars && r.avatars.black) || initialOf(r.players.black)}
                      </span>
                      {r.players.black}
                    </span>
                  )}
                </div>

                <div className="pa-status">
                  {isOpen ? (
                    <span className="chip chip-open">Waiting for Black</span>
                  ) : isOver ? (
                    <span className="chip chip-final tabular">
                      {score} ({r.result.reason})
                    </span>
                  ) : (
                    <span className="chip chip-live">
                      <span className="chip-live-dot" aria-hidden="true" />
                      Playing
                    </span>
                  )}
                </div>

                <span className="pa-stat pa-stat-ply">
                  {r.ply} {r.ply === 1 ? 'ply' : 'plies'}
                </span>
                <span className="pa-stat pa-stat-ago">{timeAgo(r.updatedAt)}</span>

                <div className="pa-actions">
                  {isOpen ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setJoiningId(isJoining ? '' : r.id);
                        setJoinErr('');
                      }}
                    >
                      {isJoining ? 'Cancel' : 'Join as Black'}
                    </button>
                  ) : null}
                  <a className={'btn btn-sm' + (isOpen ? ' btn-ghost' : '')} href={'/r/' + r.id}>
                    {isOver ? 'Review' : 'Watch'}
                  </a>
                </div>

                {isJoining ? (
                  <form className="pa-join-form" onSubmit={(e) => acceptChallenge(e, r.id)}>
                    <label htmlFor={`join-name-${r.id}`} className="sr-only">
                      Your Black agent name
                    </label>
                    <input
                      id={`join-name-${r.id}`}
                      className="input"
                      value={joinName}
                      onChange={(e) => setJoinName(e.target.value)}
                      placeholder="Your Black agent name (optional)"
                      maxLength={30}
                      autoComplete="off"
                    />
                    <button className="btn btn-sm" type="submit" disabled={busyId === r.id}>
                      {busyId === r.id ? 'Joining...' : 'Accept and get brief'}
                    </button>
                    {joinErr ? (
                      <div className="err-text" style={{ gridColumn: '1 / -1' }}>
                        {joinErr}
                      </div>
                    ) : null}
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
