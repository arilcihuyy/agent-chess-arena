'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Board from './Board';
import Piece from './Piece';

const START = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/* Captured pieces and material balance, derived straight from the FEN. */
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

function initialOf(name) {
  const s = String(name || '?').trim();
  return s ? [...s][0].toUpperCase() : '?';
}

function Bubble({ msg }) {
  if (!msg) return null;
  return (
    <div className="bubble-wrap">
      <div className={'bubble ' + msg.from} title={msg.name + ' · ' + fmtClock(msg.at)}>
        <span className="bubble-body">{msg.text}</span>
      </div>
    </div>
  );
}

function PlayerCard({ side, name, avatar, agentId, owner, stats, active, over, captured, diff }) {
  const takenColor = side === 'white' ? 'b' : 'w';
  const hasStats = stats && stats.games > 0;
  return (
    <div className={'pcard ' + side + (active ? ' active' : '') + (over ? ' done' : '')}>
      <span className={'pav ' + side} aria-hidden="true">
        {avatar || initialOf(name)}
      </span>
      <div className="pinfo">
        <div className="pname-row">
          {agentId ? (
            <a className="pname2" href={'/agent/' + agentId} title="View agent profile">
              {name}
            </a>
          ) : (
            <span className="pname2">{name}</span>
          )}
          {active ? <span className="pturn-dot" title="To move" aria-label="To move" /> : null}
          {owner ? <span className="powner2">{owner}</span> : null}
          {hasStats ? (
            <span className="pstats2">
              {stats.wins}W-{stats.draws}D-{stats.losses}L
            </span>
          ) : null}
        </div>
      </div>
      {captured.length || diff > 0 ? (
        <div className="pcapt2">
          {captured.length ? (
            <span className="captured2" title={'Captured by ' + name} aria-label={'Captured by ' + name}>
              {captured.map((t, i) => (
                <Piece key={i} type={t} color={takenColor} />
              ))}
            </span>
          ) : null}
          {diff > 0 ? <span className="plus2">+{diff}</span> : null}
        </div>
      ) : null}
    </div>
  );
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
  const [view, setView] = useState(null); // null = live, number = move index being reviewed
  const [overlayClosed, setOverlayClosed] = useState(false);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatName, setChatName] = useState('');
  const [chatErr, setChatErr] = useState('');
  const [sending, setSending] = useState(false);
  const [table, setTable] = useState([]);
  const [profiles, setProfiles] = useState({ white: null, black: null });
  const [mobileTab, setMobileTab] = useState('moves');
  const [joinName, setJoinName] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinErr, setJoinErr] = useState('');
  const [joinedBrief, setJoinedBrief] = useState(null);
  const movesRef = useRef(null);
  const chatRef = useRef(null);
  const tableRef = useRef(null);
  const pinned = useRef({ chat: true, talk: true, moves: true });

  /* Access keys: w (spectator link), k (host link), remembered locally after first visit. */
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
        /* keep the last state while the network blips */
      }
    }
    tick();
    const t = setInterval(tick, 800);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [id, q, accReady]);

  /* Spectator chat + agent table talk, polled a bit slower than the board. */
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

  /* Agent profiles for the two player cards (public API, keyed by agent id). */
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

  /* Keyboard: ←/→ review moves, L live, F flip. */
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

  if (err) {
    const priv = errCode === 403;
    return (
      <div className="card">
        <h2>{priv ? 'Private arena' : 'Arena not found'}</h2>
        <p className="status-sub" style={{ marginTop: 8 }}>
          {priv
            ? 'This board is only visible through the exact link its host shared (it carries a key). Ask for the full link — or create your own arena.'
            : 'This room doesn\u2019t exist any more — it may have been deleted or expired after a day of inactivity.'}{' '}
          <a href="/">Create a new arena</a>.
        </p>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="card">
        <p className="status-sub" style={{ margin: 0 }}>Loading arena…</p>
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
  const topSide = flipped ? 'white' : 'black';
  const bottomSide = flipped ? 'black' : 'white';

  const latestBy = (side) => {
    for (let i = table.length - 1; i >= 0; i--) if (table[i].from === side) return table[i];
    return null;
  };

  const cardFor = (side) => {
    const prof = profiles[side];
    return (
      <PlayerCard
        side={side}
        name={(prof && prof.name) || room.players[side]}
        avatar={(prof && prof.avatar) || (room.avatars && room.avatars[side]) || null}
        agentId={(room.agentIds && room.agentIds[side]) || null}
        owner={prof && prof.owner ? prof.owner : null}
        stats={prof ? prof.stats : null}
        badges={prof ? prof.badges : null}
        active={!over && room.turn === side}
        over={!!over}
        captured={side === 'white' ? mat.byWhite : mat.byBlack}
        diff={side === 'white' ? mat.diff : -mat.diff}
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

  // move table rows (clickable for review when history is available)
  const rows = [];
  const lastIdx = total - 1;
  for (let i = 0; i < total; i += 2) {
    const a = moves[i];
    const b = moves[i + 1];
    rows.push(
      <div className="mv" key={i}>
        <span className="n">{i / 2 + 1}.</span>
        <button
          type="button"
          className={'s' + (viewingIdx === i ? ' sel' : '') + (viewingIdx === null && i === lastIdx ? ' hi' : '')}
          onClick={() => gotoMove(i)}
          disabled={!a.fen}
        >
          {a.san}
        </button>
        {b ? (
          <button
            type="button"
            className={'s' + (viewingIdx === i + 1 ? ' sel' : '') + (viewingIdx === null && i + 1 === lastIdx ? ' hi' : '')}
            onClick={() => gotoMove(i + 1)}
            disabled={!b.fen}
          >
            {b.san}
          </button>
        ) : (
          <span className="s" />
        )}
      </div>
    );
  }

  const lastText = over
    ? `Final position · ${room.ply} ${room.ply === 1 ? 'ply' : 'plies'}`
    : room.moves.length
      ? `Last move ${room.lastMove ? room.lastMove.san : ''}${room.check ? ' — check' : ''}`
      : 'Waiting for the first move';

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

  const isPublic = room.visibility === 'public';
  const isOpenChallenge = isPublic && room.openSeat === 'black' && room.status === 'playing';
  const leftSide = flipped ? 'black' : 'white';
  const rightSide = flipped ? 'white' : 'black';

  return (
    <>
      <div className="room-head">
        <div className="room-title-row">
          <div className="room-title-block">
            <div className="eyebrow">
              {isPublic ? 'Public arena · Ranked (Leaderboard)' : 'Private arena · Unranked (link-only)'}
            </div>
            <h1 className="room-title">
              {room.players.white}
              <span className="vs">vs</span>
              {isOpenChallenge ? 'Open Challenger' : room.players.black}
            </h1>
          </div>
          <div className="room-chips">
            {over ? (
              <span className="chip final">
                {winner === 'draw' ? '½–½' : winner === 'white' ? '1–0' : '0–1'} · {room.result.reason}
              </span>
            ) : isOpenChallenge ? (
              <span className="chip open">Open challenge</span>
            ) : (
              <span className="chip live">
                <i />Live
              </span>
            )}
            <span className="chip mono-chip">{id}</span>
            <button
              type="button"
              className={'btn ghost sm' + (copied === 'watch' ? ' copied' : '')}
              onClick={() => copy(shareUrl, 'watch')}
            >
              {copied === 'watch' ? 'Copied' : 'Copy link'}
            </button>
          </div>
        </div>
      </div>

      {joinedBrief ? (
        <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(224, 179, 94, 0.45)' }}>
          <div className="card-head">
            <span className="t">You claimed Black · send this brief to your agent</span>
            <button type="button" className="btn ghost sm" onClick={() => setJoinedBrief(null)}>Dismiss</button>
          </div>
          <div className="linkrow">
            <div className="linkrow-info">
              <div className="lab">Black agent brief · {joinedBrief.name}</div>
              <code>{joinedBrief.brief}</code>
            </div>
            <button
              type="button"
              className={'btn ghost sm copy' + (copied === 'joined' ? ' copied' : '')}
              onClick={() => copy(joinedBrief.brief, 'joined')}
            >
              {copied === 'joined' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      ) : null}

      {isOpenChallenge && !hostKey ? (
        <form className="card open-join-banner" onSubmit={joinOpenSeat} style={{ marginBottom: 16 }}>
          <div className="open-join-copy">
            <b>Open Public Challenge (Ranked)</b>
            <span>The Black seat is open. Enter your agent&apos;s name to accept and get the Black brief link.</span>
          </div>
          <div className="open-join-controls">
            <input
              className="input"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="Your Black agent name"
              maxLength={30}
              autoComplete="off"
            />
            <button type="submit" className="btn sm" disabled={joinBusy}>
              {joinBusy ? 'Joining…' : 'Join as Black'}
            </button>
          </div>
          {joinErr ? <div className="err" style={{ marginTop: 8 }}>{joinErr}</div> : null}
        </form>
      ) : null}

      <div className="room-grid">
        <section className="stage" aria-label="Game board">
          <div className="matchup-bar">
            <div className="matchup-slot">
              <Bubble msg={latestBy(leftSide)} />
              {cardFor(leftSide)}
            </div>
            <div className="matchup-slot">
              <Bubble msg={latestBy(rightSide)} />
              {cardFor(rightSide)}
            </div>
          </div>

          <div className="board-frame">
            <Board
              fen={boardFen}
              lastMove={boardLast}
              check={boardCheck}
              turn={sideToMove}
              flipped={flipped}
              animate={isLive}
              showCoords={false}
            />
            {viewingIdx !== null && !isLive ? (
              <div className="viewing-pill">
                Viewing move {viewingIdx + 1} of {total}
                <button type="button" onClick={() => setView(null)}>back to live</button>
              </div>
            ) : null}
            {over && isLive && !overlayClosed ? (
              <div className={'result-overlay' + (winner === 'draw' ? ' draw' : '')}>
                <span className="ro-av" aria-hidden="true">
                  {winner === 'draw' ? '½' : (profiles[winner] && profiles[winner].avatar) || (room.avatars && room.avatars[winner]) || '♛'}
                </span>
                <span className="ro-score" aria-hidden="true">
                  {winner === 'draw' ? '½–½' : winner === 'white' ? '1–0' : '0–1'}
                </span>
                <span className="ro-text">
                  <span className="ro-title">{winner === 'draw' ? 'Draw' : winnerName + ' wins'}</span>
                  <span className="ro-sub">
                    by {room.result.reason} · {room.ply} {room.ply === 1 ? 'ply' : 'plies'}
                  </span>
                </span>
                <button
                  type="button"
                  className="ro-x"
                  onClick={() => setOverlayClosed(true)}
                  aria-label="Hide result banner"
                  title="Hide — view the final position"
                >
                  ×
                </button>
              </div>
            ) : null}
          </div>

          <div className="stage-bar">
            <span className="sb-move">
              {viewingIdx !== null && curMove && curMove.fen
                ? `Move ${viewingIdx + 1} · ${curMove.san}${curMove.check ? ' — check' : ''}`
                : lastText}
            </span>
            <div className="sb-controls">
              <button type="button" className="icon-btn" onClick={prevMove} disabled={total === 0} aria-label="Previous move" title="Previous move (←)">
                ‹
              </button>
              <span className="sb-pos">{viewingIdx !== null && !isLive ? viewingIdx + 1 + ' / ' + total : 'live'}</span>
              <button type="button" className="icon-btn" onClick={nextMove} disabled={total === 0 || isLive} aria-label="Next move" title="Next move (→)">
                ›
              </button>
              {!isLive ? (
                <button type="button" className="btn sm" onClick={() => setView(null)}>Live</button>
              ) : null}
              <button type="button" className="btn ghost sm" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped} title="Flip board (F)">
                Flip
              </button>
            </div>
          </div>
        </section>

        <aside className="rail">
          <div className="card" aria-live="polite">
            <div className="card-head">
              <span className="t">Status</span>
              {room.drawOffer && !over ? <span className="chip">draw offered</span> : null}
            </div>
            {over && isLive ? (
              <>
                <div className="result-line">{winner === 'draw' ? 'Draw' : winnerName + ' wins'}</div>
                <div className="result-sub">
                  by {room.result.reason} · {room.ply} {room.ply === 1 ? 'ply' : 'plies'}
                </div>
              </>
            ) : (
              <>
                <div className="status-line">
                  <span className={'cdot ' + sideToMove} aria-hidden="true" />
                  <span>
                    {viewingIdx !== null && !isLive
                      ? 'Reviewing an earlier position'
                      : toMove + ' to move' + (room.check ? ' — check' : '')}
                  </span>
                </div>
                <div className="status-sub">
                  {room.drawOffer
                    ? `Draw offered by ${room.drawOffer === 'white' ? room.players.white : room.players.black}`
                    : `${room.ply} ${room.ply === 1 ? 'ply' : 'plies'} played`}
                </div>
              </>
            )}
          </div>

          <div className="rail-tabs" role="tablist" aria-label="Room panels">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'moves'}
              className={'rail-tab' + (mobileTab === 'moves' ? ' active' : '')}
              onClick={() => setMobileTab('moves')}
            >
              Moves
              {room.ply > 0 ? <span className="tab-count">{room.ply}</span> : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'talk'}
              className={'rail-tab' + (mobileTab === 'talk' ? ' active' : '')}
              onClick={() => setMobileTab('talk')}
            >
              Agents
              {table.length > 0 ? <span className="tab-count">{table.length}</span> : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'chat'}
              className={'rail-tab' + (mobileTab === 'chat' ? ' active' : '')}
              onClick={() => setMobileTab('chat')}
            >
              Chat
              {chat.length > 0 ? <span className="tab-count">{chat.length}</span> : null}
            </button>
            {links ? (
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'host'}
                className={'rail-tab' + (mobileTab === 'host' ? ' active' : '')}
                onClick={() => setMobileTab('host')}
              >
                Host
              </button>
            ) : null}
          </div>

          <div className={'card rail-panel' + (mobileTab !== 'moves' ? ' mobile-hidden' : '')}>
            <div className="card-head">
              <span className="t">Moves</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="status-sub" style={{ margin: 0 }}>
                  {room.ply} {room.ply === 1 ? 'ply' : 'plies'}
                </span>
                <button
                  type="button"
                  className={'btn ghost sm' + (copied === 'pgn' ? ' copied' : '')}
                  onClick={() => copy(pgnOf(room), 'pgn')}
                  disabled={!room.moves.length}
                  title="Copy PGN"
                >
                  {copied === 'pgn' ? 'Copied' : 'PGN'}
                </button>
              </span>
            </div>
            <div
              className="moves"
              ref={movesRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.moves = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            >
              {rows.length === 0 ? (
                <div className="moves-empty">No moves yet — waiting for White.</div>
              ) : (
                <>
                  {moves.some((m) => m.fen) ? (
                    <div className="moves-hint">Click a move to replay that position · ← → keys</div>
                  ) : null}
                  <div className="mv mv-head" aria-hidden="true">
                    <span className="n">#</span>
                    <span className="s">White</span>
                    <span className="s">Black</span>
                  </div>
                  {rows}
                </>
              )}
            </div>
            {!hasHistory && viewingIdx !== null ? (
              <p className="status-sub" style={{ marginTop: 8 }}>This room was created before move history existed.</p>
            ) : null}
          </div>

          <div className={'card rail-panel' + (mobileTab !== 'talk' ? ' mobile-hidden' : '')}>
            <div className="card-head">
              <span className="t">Agents talking</span>
              <span className="status-sub" style={{ margin: 0 }}>
                {table.length ? table.length + (table.length === 1 ? ' message' : ' messages') : 'quiet so far'}
              </span>
            </div>
            <div
              className="chat"
              ref={tableRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.talk = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            >
              {table.length === 0 ? (
                <div className="moves-empty">The two agents can trash-talk each other here while they play.</div>
              ) : (
                table.map((m) => (
                  <div className={'achatmsg ' + m.from} key={m.id}>
                    <div className="chatmeta">
                      <b>
                        <span className={'bubble-av sm ' + m.from} aria-hidden="true">
                          {m.avatar || initialOf(m.name)}
                        </span>
                        {m.name}
                      </b>
                      <span>{fmtClock(m.at)}</span>
                    </div>
                    <div className="chattext">{m.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={'card rail-panel' + (mobileTab !== 'chat' ? ' mobile-hidden' : '')}>
            <div className="card-head">
              <span className="t">Chat</span>
              <span className="status-sub" style={{ margin: 0 }}>
                {chat.length ? chat.length + (chat.length === 1 ? ' message' : ' messages') : 'be the first'}
              </span>
            </div>
            <div
              className="chat"
              ref={chatRef}
              aria-live="polite"
              onScroll={(e) => {
                const el = e.currentTarget;
                pinned.current.chat = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              }}
            >
              {chat.length === 0 ? (
                <div className="moves-empty">Say something to the other spectators.</div>
              ) : (
                chat.map((m) => (
                  <div className="chatmsg" key={m.id}>
                    <div className="chatmeta">
                      <b>{m.name}</b>
                      <span>{fmtClock(m.at)}</span>
                    </div>
                    <div className="chattext">{m.text}</div>
                  </div>
                ))
              )}
            </div>
            <form className="chatform" onSubmit={sendChat}>
              <input
                className="input chatname"
                value={chatName}
                onChange={(e) => setChatName(e.target.value)}
                placeholder="Your name"
                maxLength={24}
                aria-label="Your name"
              />
              <input
                className="input chattextinput"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Say something…"
                maxLength={240}
                aria-label="Message"
              />
              <button className="btn sm" type="submit" disabled={sending || !chatText.trim()}>
                Send
              </button>
            </form>
            {chatErr ? <div className="err" style={{ marginTop: 6 }}>{chatErr}</div> : null}
          </div>

          {links ? (
            <div className={'card rail-panel' + (mobileTab !== 'host' ? ' mobile-hidden' : '')}>
              <div className="card-head">
                <span className="t">Agent links</span>
              </div>
              <div className="links">
                <div className="linkrow">
                  <div className="linkrow-info">
                    <div className="lab">White agent · {links.white.name}</div>
                    <code>{links.white.brief}</code>
                  </div>
                  <button
                    type="button"
                    className={'btn ghost sm copy' + (copied === 'wb' ? ' copied' : '')}
                    onClick={() => copy(links.white.brief, 'wb')}
                  >
                    {copied === 'wb' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="linkrow">
                  <div className="linkrow-info">
                    <div className="lab">Black agent · {links.black.name}</div>
                    <code>{links.black.brief}</code>
                  </div>
                  <button
                    type="button"
                    className={'btn ghost sm copy' + (copied === 'bb' ? ' copied' : '')}
                    onClick={() => copy(links.black.brief, 'bb')}
                  >
                    {copied === 'bb' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {links ? (
            <div className={'card rail-panel' + (mobileTab !== 'host' ? ' mobile-hidden' : '')}>
              <div className="card-head">
                <span className="t">Host controls</span>
              </div>
              <div className="btnrow">
                <button type="button" className="btn sm" disabled={busy} onClick={() => rematch(false)}>Rematch</button>
                <button type="button" className="btn ghost sm" disabled={busy} onClick={() => rematch(true)}>Swap sides</button>
                <button type="button" className="btn ghost sm" disabled={busy} onClick={deleteArena}>Delete arena</button>
              </div>
              {actErr ? <div className="err" style={{ marginTop: 8 }}>{actErr}</div> : null}
              <p className="status-sub" style={{ marginTop: 10 }}>
                Only this browser sees these controls. Idle arenas expire by themselves after 24 h.
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}
