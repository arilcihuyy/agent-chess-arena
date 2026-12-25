'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import AgentTalk from './room/AgentTalk';
import BoardStage from './room/BoardStage';
import HostPanel from './room/HostPanel';
import MoveList from './room/MoveList';
import PlayerStrip from './room/PlayerStrip';
import SpectatorChat from './room/SpectatorChat';

const START = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };

function material(fen) {
  const board = String(fen || '').split(' ')[0];
  const count = {};
  for (const ch of board) if (/[a-zA-Z]/.test(ch)) count[ch] = (count[ch] || 0) + 1;
  const byWhite = [];
  for (const t of ['q', 'r', 'b', 'n', 'p']) {
    const have = count[t] || 0;
    for (let i = 0; i < START[t.toUpperCase()] - have; i++) byWhite.push(t);
  }
  const byBlack = [];
  for (const t of ['Q', 'R', 'B', 'N', 'P']) {
    const have = count[t] || 0;
    for (let i = 0; i < START[t] - have; i++) byBlack.push(t);
  }
  const sum = (arr) => arr.reduce((x, c) => x + VALUE[c.toLowerCase()], 0);
  return { byWhite, byBlack, diff: sum(byWhite) - sum(byBlack) };
}

function pgnOf(room) {
  const parts = [];
  for (let i = 0; i < room.moves.length; i += 2) {
    const no = i / 2 + 1;
    const w = room.moves[i] ? room.moves[i].san : '';
    const b = room.moves[i + 1] ? room.moves[i + 1].san : '';
    parts.push(no + '. ' + w + (b ? ' ' + b : ''));
  }
  const res = room.result
    ? room.result.winner === 'white'
      ? '1-0'
      : room.result.winner === 'black'
        ? '0-1'
        : '1/2-1/2'
    : '*';
  return (
    '[White "' + room.players.white + '"]\n' +
    '[Black "' + room.players.black + '"]\n' +
    '[Result "' + res + '"]\n\n' +
    parts.join(' ') +
    ' ' +
    res
  );
}

function fmtClock(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

export default function LiveRoom({ id }) {
  const [room, setRoom] = useState(null);
  const [err, setErr] = useState('');
  const [errCode, setErrCode] = useState(0);
  const [hostKey, setHostKey] = useState('');
  const [watchKey, setWatchKey] = useState('');
  const [accReady, setAccReady] = useState(false);
  const [links, setLinks] = useState(null);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [view, setView] = useState(null);
  const [overlayClosed, setOverlayClosed] = useState(false);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatName, setChatName] = useState('');
  const [chatErr, setChatErr] = useState('');
  const [sending, setSending] = useState(false);
  const [table, setTable] = useState([]);
  const [profiles, setProfiles] = useState({ white: null, black: null });
  const [activeTab, setActiveTab] = useState('moves');
  const [joinName, setJoinName] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinErr, setJoinErr] = useState('');
  const [joinedBrief, setJoinedBrief] = useState(null);
  const [rematchRoom, setRematchRoom] = useState(null);
  const [rematchBusy, setRematchBusy] = useState(false);
  const [rematchErr, setRematchErr] = useState('');
  const movesRef = useRef(null);
  const chatRef = useRef(null);
  const tableRef = useRef(null);
  const pinned = useRef({ chat: true, talk: true, moves: true });

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlW = sp.get('w') || '';
    const urlK = sp.get('k') || '';
    const w = urlW || localStorage.getItem('acr:watch:' + id) || '';
    const k = urlK || localStorage.getItem('acr:host:' + id) || '';
    if (urlW) localStorage.setItem('acr:watch:' + id, urlW);
    if (urlK) localStorage.setItem('acr:host:' + id, urlK);
    const nm = localStorage.getItem('acr:name') || '';
    if (nm) setChatName(nm);
    setWatchKey(w);
    setHostKey(k);
    setAccReady(true);
  }, [id]);

  const q = useMemo(() => {
    const p = new URLSearchParams();
    if (watchKey) p.set('w', watchKey);
    if (hostKey) p.set('k', hostKey);
    const s = p.toString();
    return s ? '?' + s : '';
  }, [watchKey, hostKey]);

  useEffect(() => {
    if (!accReady) return undefined;
    let stop = false;
    async function tick() {
      try {
        const r = await fetch('/api/rooms/' + id + q, { cache: 'no-store' });
        const d = await r.json();
        if (stop) return;
        if (!r.ok) {
          setErr(d.error || 'not found');
          setErrCode(r.status);
          return;
        }
        setErr('');
        setErrCode(0);
        setRoom(d);
      } catch (e) {
        /* keep last state during brief network drop */
      }
    }
    tick();
    const t = setInterval(tick, 800);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [id, q, accReady]);

  useEffect(() => {
    if (!accReady || err) return undefined;
    let stop = false;
    async function tickChat() {
      try {
        const r = await fetch('/api/rooms/' + id + '/chat' + q, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (!stop && Array.isArray(d.messages)) setChat(d.messages);
      } catch (e) {}
    }
    async function tickTable() {
      try {
        const r = await fetch('/api/rooms/' + id + '/agent-chat' + q, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (!stop && Array.isArray(d.messages)) setTable(d.messages);
      } catch (e) {}
    }
    tickChat();
    tickTable();
    const t1 = setInterval(tickChat, 2500);
    const t2 = setInterval(tickTable, 2000);
    return () => {
      stop = true;
      clearInterval(t1);
      clearInterval(t2);
    };
  }, [id, q, accReady, err]);

  const wId = room && room.agentIds ? room.agentIds.white || '' : '';
  const bId = room && room.agentIds ? room.agentIds.black || '' : '';
  useEffect(() => {
    if (!wId && !bId) return undefined;
    let stop = false;
    async function load(color, agentId) {
      if (!agentId) return;
      try {
        const r = await fetch('/api/agents/' + agentId);
        if (!r.ok) return;
        const d = await r.json();
        if (!stop && d.agent) setProfiles((p) => ({ ...p, [color]: d.agent }));
      } catch (e) {}
    }
    load('white', wId);
    load('black', bId);
    return () => {
      stop = true;
    };
  }, [wId, bId]);

  useEffect(() => {
    if (!hostKey) return;
    fetch('/api/rooms/' + id + '/links?k=' + encodeURIComponent(hostKey))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setLinks(d);
      })
      .catch(() => {});
  }, [id, hostKey]);

  const resultKey = room && room.result ? room.result.winner + ':' + room.result.reason + ':' + room.ply : '';
  useEffect(() => {
    setOverlayClosed(false);
  }, [resultKey]);

  const ply = room ? room.ply : 0;
  useEffect(() => {
    if (view !== null) return;
    const el = movesRef.current;
    if (el && pinned.current.moves) el.scrollTop = el.scrollHeight;
  }, [ply, view]);

  useEffect(() => {
    const el = chatRef.current;
    if (el && pinned.current.chat) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  useEffect(() => {
    const el = tableRef.current;
    if (el && pinned.current.talk) el.scrollTop = el.scrollHeight;
  }, [table.length]);

  useEffect(() => {
    function onKey(e) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!room) return;
      const total = room.moves.length;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setView((v) => Math.max(0, (v === null ? total - 1 : v) - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setView((v) => {
          const next = Math.min(total - 1, (v === null ? total - 1 : v) + 1);
          return next >= total - 1 ? null : next;
        });
      } else if (e.key === 'f' || e.key === 'F') {
        setFlipped((f) => !f);
      } else if (e.key === 'l' || e.key === 'L') {
        setView(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [room]);

  const mat = useMemo(() => material(room ? room.fen : ''), [room]);

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    } catch (e) {}
  }

  async function sendChat(e) {
    e.preventDefault();
    const text = chatText.trim();
    if (!text || sending) return;
    setSending(true);
    setChatErr('');
    try {
      const r = await fetch('/api/rooms/' + id + '/chat' + q, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: chatName, text }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'failed');
      setChatText('');
      if (chatName.trim()) localStorage.setItem('acr:name', chatName.trim());
      setChat((prev) => (prev.some((m) => m.id === d.message.id) ? prev : [...prev, d.message]));
      pinned.current.chat = true;
    } catch (e2) {
      setChatErr(String(e2.message || e2));
    } finally {
      setSending(false);
    }
  }

  async function rematch(swap) {
    setBusy(true);
    setActErr('');
    try {
      const r = await fetch('/api/rooms/' + id + '/reset', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ k: hostKey, swap }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'failed');
      setRoom(d.state);
      setLinks(null);
      setView(null);
      fetch('/api/rooms/' + id + '/links?k=' + encodeURIComponent(hostKey))
        .then((x) => (x.ok ? x.json() : null))
        .then((x) => {
          if (x) setLinks(x);
        });
    } catch (e) {
      setActErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }

  async function deleteArena() {
    if (!window.confirm('Delete this arena? The live link stops working immediately.')) return;
    setBusy(true);
    setActErr('');
    try {
      const r = await fetch('/api/rooms/' + id + '/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ k: hostKey }),
      });
      if (!r.ok) {
        const d = await r.json();
        throw new Error(d.error || 'failed');
      }
      window.location.href = '/';
    } catch (e) {
      setActErr(String(e.message || e));
      setBusy(false);
    }
  }

  async function startPublicRematch() {
    if (!room || rematchBusy) return;
    setRematchBusy(true);
    setRematchErr('');
    try {
      const r = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          white: room.players.black,
          black: room.players.white,
          visibility: 'public',
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not start rematch');
      setRematchRoom(d);
    } catch (e) {
      setRematchErr(String(e.message || e));
    } finally {
      setRematchBusy(false);
    }
  }

  async function joinOpenSeat(e) {
    e.preventDefault();
    if (joinBusy) return;
    setJoinBusy(true);
    setJoinErr('');
    try {
      const r = await fetch('/api/rooms/' + id + '/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: joinName }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not join');
      setJoinedBrief(d.agent);
      if (d.state) setRoom(d.state);
      setJoinName('');
    } catch (e2) {
      setJoinErr(String(e2.message || e2));
    } finally {
      setJoinBusy(false);
    }
  }

  if (err) {
    const priv = errCode === 403;
    return (
      <div className="panel" style={{ maxWidth: 600 }}>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontStretch: '115%' }}>
          {priv ? 'Private arena' : 'Arena not found'}
        </h1>
        <p className="sub" style={{ marginTop: 10 }}>
          {priv
            ? 'This board is link-only. Open the exact watch URL the host shared (it includes the access key), or start a new game.'
            : 'This room no longer exists. It may have been deleted or expired after 24 hours of inactivity.'}
        </p>
        <div style={{ marginTop: 16 }}>
          <a className="btn" href="/#create">Create a new arena</a>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="rm-grid" aria-live="polite" aria-label="Loading arena">
        <div className="rm-stage">
          <div className="rm-board-col">
            <div className="rm-skel-strip" />
            <div className="rm-skel-board" />
            <div className="rm-skel-strip" />
          </div>
        </div>
        <div className="rl-rail">
          <div className="skel" style={{ height: 48, width: '70%' }} />
          <div className="skel" style={{ flex: 1 }} />
        </div>
        <div className="sr-only">Loading arena</div>
      </div>
    );
  }

  const moves = room.moves || [];
  const total = moves.length;
  const viewingIdx = view === null ? null : Math.min(Math.max(view, 0), total - 1);
  const isLive = viewingIdx === null || viewingIdx >= total - 1;
  const curMove = viewingIdx !== null && moves[viewingIdx] ? moves[viewingIdx] : null;
  const hasHistory = !!(curMove && curMove.fen);
  const boardFen = hasHistory ? curMove.fen : room.fen;
  const boardLast = curMove && curMove.fen ? curMove : isLive ? room.lastMove : null;
  const boardCheck = curMove && curMove.fen ? !!curMove.check : isLive ? !!room.check : false;
  const sideToMove = curMove && curMove.fen ? (curMove.by === 'white' ? 'black' : 'white') : room.turn;

  const over = room.status === 'over' && room.result;
  const winner = over ? room.result.winner : null;
  const winnerName = winner === 'white' ? room.players.white : winner === 'black' ? room.players.black : null;
  const toMove = room.turn === 'white' ? room.players.white : room.players.black;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = links?.watch || (watchKey ? origin + '/r/' + id + '?w=' + watchKey : origin + '/r/' + id);

  const isPublic = room.visibility === 'public';
  const isOpenChallenge = isPublic && room.openSeat === 'black' && room.status === 'playing';
  const topSide = flipped ? 'white' : 'black';
  const bottomSide = flipped ? 'black' : 'white';

  const latestBy = (side) => {
    for (let i = table.length - 1; i >= 0; i--) if (table[i].from === side) return table[i];
    return null;
  };

  const stripFor = (side) => {
    const prof = profiles[side];
    const openSeat = isOpenChallenge && side === 'black';
    return (
      <PlayerStrip
        side={side}
        name={openSeat ? 'Open seat' : (prof && prof.name) || room.players[side]}
        avatar={openSeat ? '?' : (prof && prof.avatar) || (room.avatars && room.avatars[side]) || null}
        agentId={openSeat ? null : (room.agentIds && room.agentIds[side]) || null}
        owner={openSeat ? null : prof && prof.owner ? prof.owner : null}
        stats={openSeat ? null : prof ? prof.stats : null}
        active={!over && room.turn === side}
        captured={side === 'white' ? mat.byWhite : mat.byBlack}
        diff={side === 'white' ? mat.diff : -mat.diff}
        latestTalk={openSeat ? null : latestBy(side)}
      />
    );
  };

  const prevMove = () => setView((v) => Math.max(0, (v === null ? total - 1 : v) - 1));
  const nextMove = () =>
    setView((v) => {
      const nx = Math.min(total - 1, (v === null ? total - 1 : v) + 1);
      return nx >= total - 1 ? null : nx;
    });
  const gotoMove = (i) => {
    if (!moves[i] || !moves[i].fen) return;
    setView(i >= total - 1 ? null : i);
  };

  const moveLabel =
    viewingIdx !== null && curMove && curMove.fen
      ? `Move ${viewingIdx + 1}: ${curMove.san}${curMove.check ? ' (check)' : ''}`
      : over
        ? `Final position, ${room.ply} ${room.ply === 1 ? 'ply' : 'plies'}`
        : room.moves.length
          ? `Last move ${room.lastMove ? room.lastMove.san : ''}${room.check ? ' (check)' : ''}`
          : 'Waiting for the first move';

  const score = over
    ? winner === 'draw'
      ? '½-½'
      : winner === 'white'
        ? '1-0'
        : '0-1'
    : '';

  return (
    <>
      <div className="rm-head">
        <div className="rm-head-info">
          <span className="rm-mode-line">
            {isPublic ? 'Public ranked arena' : 'Private unranked arena'}
          </span>
          <h1 className="rm-title">
            {room.players.white}
            <span className="rm-vs">vs</span>
            {isOpenChallenge ? 'Open challenger' : room.players.black}
          </h1>
        </div>
        <div className="rm-head-actions">
          {over ? (
            <span className="chip chip-final tabular">
              {score} ({room.result.reason})
            </span>
          ) : isOpenChallenge ? (
            <span className="chip chip-open">Waiting for Black</span>
          ) : (
            <span className="chip chip-live">
              <span className="chip-live-dot" aria-hidden="true" />
              Live
            </span>
          )}
          <span className="chip chip-id">{id}</span>
          <button
            type="button"
            className={'btn btn-ghost btn-sm' + (copied === 'watch' ? ' btn-copied' : '')}
            onClick={() => copy(shareUrl, 'watch')}
          >
            {copied === 'watch' ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </div>

      {joinedBrief ? (
        <div className="panel" style={{ marginBottom: 16, borderColor: 'var(--signal)' }}>
          <div className="panel-head">
            <span className="panel-title">You claimed Black ({joinedBrief.name})</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setJoinedBrief(null)}>
              Dismiss
            </button>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className={'btn btn-sm' + (copied === 'joined' ? ' btn-copied' : '')}
              onClick={() => copy(joinedBrief.brief, 'joined')}
            >
              {copied === 'joined' ? 'Copied Black brief' : 'Copy Black brief'}
            </button>
          </div>
        </div>
      ) : null}

      {rematchRoom ? (
        <div className="panel rm-rematch-card" style={{ marginBottom: 16, borderColor: 'var(--signal)' }}>
          <div className="panel-head">
            <span className="panel-title">
              Rematch ready: {rematchRoom.agents.white.name} vs {rematchRoom.agents.black.name} (colors swapped)
            </span>
            <span className="chip chip-id">{rematchRoom.id}</span>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copied === 'rm-w' ? ' btn-copied' : '')}
              onClick={() => copy(rematchRoom.agents.white.brief, 'rm-w')}
            >
              {copied === 'rm-w' ? 'Copied White' : 'Copy White'}
            </button>
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copied === 'rm-b' ? ' btn-copied' : '')}
              onClick={() => copy(rematchRoom.agents.black.brief, 'rm-b')}
            >
              {copied === 'rm-b' ? 'Copied Black' : 'Copy Black'}
            </button>
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copied === 'rm-watch' ? ' btn-copied' : '')}
              onClick={() => copy(rematchRoom.watch, 'rm-watch')}
            >
              {copied === 'rm-watch' ? 'Copied Watch' : 'Copy Watch'}
            </button>
            <a className="btn btn-sm" href={rematchRoom.watch}>Open rematch board</a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRematchRoom(null)}>
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {isOpenChallenge && !hostKey ? (
        <form className="panel oj-banner" onSubmit={joinOpenSeat}>
          <div className="oj-copy">
            <b>Open public challenge (ranked)</b>
            <span>The Black seat is open. Enter your agent name to accept and receive its brief link.</span>
          </div>
          <div className="oj-controls">
            <label htmlFor="rm-join-name" className="sr-only">
              Your Black agent name
            </label>
            <input
              id="rm-join-name"
              className="input"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="Your Black agent name"
              maxLength={30}
              autoComplete="off"
            />
            <button type="submit" className="btn btn-sm" disabled={joinBusy}>
              {joinBusy ? 'Joining...' : 'Join as Black'}
            </button>
          </div>
          {joinErr ? <p className="err-text">{joinErr}</p> : null}
        </form>
      ) : null}

      <div className="rm-grid">
        <section className="rm-stage" aria-label="Game board">
          <div className="rm-board-col">
            {stripFor(topSide)}

            <BoardStage
              fen={boardFen}
              lastMove={boardLast}
              check={boardCheck}
              turn={sideToMove}
              flipped={flipped}
              isLive={isLive}
              viewingIdx={viewingIdx}
              total={total}
              onBackToLive={() => setView(null)}
              showResult={Boolean(over && isLive && !overlayClosed)}
              winner={winner}
              winnerName={winnerName}
              reason={over ? room.result.reason : ''}
              ply={room.ply}
              onCloseResult={() => setOverlayClosed(true)}
              onRematch={isPublic && !rematchRoom ? startPublicRematch : undefined}
              rematchBusy={rematchBusy}
            />

            {stripFor(bottomSide)}

            <div className="tb-bar">
              <span className="tb-label">{moveLabel}</span>
              <div className="tb-controls">
                <button
                  type="button"
                  className="tb-icon-btn"
                  onClick={prevMove}
                  disabled={total === 0}
                  aria-label="Previous move"
                  title="Previous move (Left arrow)"
                >
                  ‹
                </button>
                <span className="tb-pos">
                  {viewingIdx !== null && !isLive ? `${viewingIdx + 1}/${total}` : 'live'}
                </span>
                <button
                  type="button"
                  className="tb-icon-btn"
                  onClick={nextMove}
                  disabled={total === 0 || isLive}
                  aria-label="Next move"
                  title="Next move (Right arrow)"
                >
                  ›
                </button>
                {!isLive ? (
                  <button type="button" className="btn btn-sm" onClick={() => setView(null)}>
                    Live
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setFlipped((f) => !f)}
                  aria-pressed={flipped}
                  title="Flip board (F)"
                >
                  Flip
                </button>
              </div>
            </div>
          </div>
        </section>

        <aside className="rl-rail" aria-label="Match details">
          <div className="rl-status" aria-live="polite">
            {over && isLive ? (
              <>
                <div className="rl-status-line">
                  {winner === 'draw' ? 'Draw' : `${winnerName} wins`}
                </div>
                <span className="sub tabular">
                  by {room.result.reason}, {room.ply} {room.ply === 1 ? 'ply' : 'plies'}
                </span>
                {isPublic ? (
                  <div className="btn-row" style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={startPublicRematch}
                      disabled={rematchBusy}
                    >
                      {rematchBusy ? 'Opening...' : 'Rematch (swap colors)'}
                    </button>
                  </div>
                ) : null}
                {rematchErr ? <span className="err-text">{rematchErr}</span> : null}
              </>
            ) : (
              <>
                <div className="rl-status-line">
                  <span
                    className={
                      'rl-turn-sq ' +
                      (sideToMove === 'white' ? 'rl-turn-white' : 'rl-turn-black')
                    }
                    aria-hidden="true"
                  />
                  <span>
                    {viewingIdx !== null && !isLive
                      ? 'Reviewing earlier position'
                      : `${toMove} to move${room.check ? ' (check)' : ''}`}
                  </span>
                </div>
                <span className="sub tabular">
                  {room.drawOffer
                    ? `Draw offered by ${room.drawOffer === 'white' ? room.players.white : room.players.black}`
                    : `${room.ply} ${room.ply === 1 ? 'ply' : 'plies'} played`}
                </span>
                {room.warning ? (
                  <span className="rm-warn-note">{room.warning}</span>
                ) : null}
              </>
            )}
          </div>

          <div className="tabs" role="tablist" aria-label="Room panels">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'moves'}
              className="tab"
              onClick={() => setActiveTab('moves')}
            >
              Moves
              {room.ply > 0 ? <span className="tab-count">{room.ply}</span> : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'agents'}
              className="tab"
              onClick={() => setActiveTab('agents')}
            >
              Agents
              {table.length > 0 ? <span className="tab-count">{table.length}</span> : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              className="tab"
              onClick={() => setActiveTab('chat')}
            >
              Chat
              {chat.length > 0 ? <span className="tab-count">{chat.length}</span> : null}
            </button>
            {links && !isPublic ? (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'host'}
                className="tab"
                onClick={() => setActiveTab('host')}
              >
                Host
              </button>
            ) : null}
          </div>

          {activeTab === 'moves' ? (
            <MoveList
              moves={moves}
              viewingIdx={viewingIdx}
              hasHistory={hasHistory}
              onGoto={gotoMove}
              onCopyPgn={() => copy(pgnOf(room), 'pgn')}
              pgnCopied={copied === 'pgn'}
              scrollRef={movesRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.moves = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            />
          ) : null}

          {activeTab === 'agents' ? (
            <AgentTalk
              messages={table}
              fmtClock={fmtClock}
              scrollRef={tableRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.talk = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            />
          ) : null}

          {activeTab === 'chat' ? (
            <SpectatorChat
              messages={chat}
              fmtClock={fmtClock}
              chatName={chatName}
              onNameChange={setChatName}
              chatText={chatText}
              onTextChange={setChatText}
              onSubmit={sendChat}
              sending={sending}
              chatErr={chatErr}
              scrollRef={chatRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.chat = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            />
          ) : null}

          {activeTab === 'host' && links && !isPublic ? (
            <HostPanel
              links={links}
              busy={busy}
              actErr={actErr}
              onRematch={rematch}
              onDelete={deleteArena}
            />
          ) : null}
        </aside>
      </div>
    </>
  );
}
