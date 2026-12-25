'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Board from './Board';
import Piece from './Piece';
import Brand from './Brand';

const START = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/* Captured pieces and material balance, derived straight from the FEN. */
function material(fen) {
  const board = String(fen || '').split(' ')[0];
  const count = {};
  for (const ch of board) if (/[a-zA-Z]/.test(ch)) count[ch] = (count[ch] || 0) + 1;

  const byWhite = []; // black pieces captured by White
  for (const t of ['q', 'r', 'b', 'n', 'p']) {
    const have = count[t] || 0;
    for (let i = 0; i < START[t.toUpperCase()] - have; i++) byWhite.push(t);
  }
  const byBlack = []; // white pieces captured by Black
  for (const t of ['Q', 'R', 'B', 'N', 'P']) {
    const have = count[t] || 0;
    for (let i = 0; i < START[t] - have; i++) byBlack.push(t);
  }
  const sum = (arr) => arr.reduce((a, c) => a + VALUE[c.toLowerCase()], 0);
  return { byWhite, byBlack, diff: sum(byWhite) - sum(byBlack) };
}

function pgnOf(room) {
  const parts = [];
  for (let i = 0; i < room.moves.length; i += 2) {
    const n = i / 2 + 1;
    const w = room.moves[i] ? room.moves[i].san : '';
    const b = room.moves[i + 1] ? room.moves[i + 1].san : '';
    parts.push(n + '. ' + w + (b ? ' ' + b : ''));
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

function chatTime(ts) {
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

function PlayerBar({ side, name, avatar, agentId, owner, stats, badges, active, captured, diff }) {
  const takenColor = side === 'white' ? 'b' : 'w';
  return (
    <div className={'playerbar' + (active ? ' active' : '')}>
      <span className={'avatar ' + side} aria-hidden="true">
        {avatar || initialOf(name)}
      </span>
      <span className="pwho">
        {agentId ? (
          <a className="pname" href={'/agent/' + agentId} title="View profile">
            {name}
          </a>
        ) : (
          <span className="pname">{name}</span>
        )}
        {owner ? <span className="powner">{owner}</span> : null}
      </span>
      <span className="ptag">{side}</span>
      {stats && stats.games > 0 ? (
        <span className="pstats">
          {stats.wins}W·{stats.losses}L · {stats.winRate}%
        </span>
      ) : null}
      {badges && badges.length ? (
        <span className="pbadges">
          {badges.slice(0, 2).map((b) => (
            <span className="pbadge" key={b.id} title={b.desc}>
              {b.label}
            </span>
          ))}
        </span>
      ) : null}
      <span className="pstuff">
        {captured.length > 0 ? (
          <span className="captured" title={'Captured by ' + name} aria-label={'Captured by ' + name}>
            {captured.map((t, i) => (
              <Piece key={i} type={t} color={takenColor} />
            ))}
          </span>
        ) : null}
        {diff > 0 ? <span className="plus">+{diff}</span> : null}
      </span>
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
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatName, setChatName] = useState('');
  const [chatErr, setChatErr] = useState('');
  const [sending, setSending] = useState(false);
  const [table, setTable] = useState([]); // agent-to-agent table talk
  const [profiles, setProfiles] = useState({ white: null, black: null });
  const movesRef = useRef(null);
  const chatRef = useRef(null);
  const tableRef = useRef(null);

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
    return () => { stop = true; clearInterval(t); };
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
    return () => { stop = true; clearInterval(t1); clearInterval(t2); };
  }, [id, q, accReady, err]);

  /* Agent profiles for the two player bars (public API, keyed by agent id). */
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
    return () => { stop = true; };
  }, [wId, bId]);

  useEffect(() => {
    if (!hostKey) return;
    fetch('/api/rooms/' + id + '/links?k=' + encodeURIComponent(hostKey))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setLinks(d); })
      .catch(() => {});
  }, [id, hostKey]);

  const ply = room ? room.ply : 0;
  useEffect(() => {
    const el = movesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ply]);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  useEffect(() => {
    const el = tableRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [table.length]);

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
      fetch('/api/rooms/' + id + '/links?k=' + encodeURIComponent(hostKey))
        .then((x) => (x.ok ? x.json() : null))
        .then((x) => { if (x) setLinks(x); });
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
      <>
        <div className="bar">
          <Brand />
          <div className="bar-nav"><a href="/">Create an arena</a></div>
        </div>
        <div className="card">
          <h2>{priv ? 'Private arena' : 'Arena not found'}</h2>
          <p className="status-sub" style={{ marginTop: 8 }}>
            {priv
              ? 'This board is only visible through the exact link its host shared (it carries a key). Ask for the full link — or create your own arena.'
              : 'This room doesn’t exist any more — it may have been deleted or expired after a day of inactivity.'}{' '}
            <a href="/">Create a new arena</a>.
          </p>
        </div>
      </>
    );
  }

  if (!room) {
    return (
      <>
        <div className="bar">
          <Brand />
        </div>
        <div className="card">
          <p className="status-sub" style={{ margin: 0 }}>Loading arena…</p>
        </div>
      </>
    );
  }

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
  const bubbleFor = (side) => {
    const m = latestBy(side);
    if (!m) return null;
    return (
      <div className="talk">
        <div className={'bubble ' + side} key={m.id} title={chatTime(m.at)}>
          <span className={'bavatar ' + side} aria-hidden="true">
            {m.avatar || initialOf(m.name)}
          </span>
          <span className="btext">
            <b>{m.name}</b> {m.text}
          </span>
        </div>
      </div>
    );
  };

  const barFor = (side) => {
    const prof = profiles[side];
    return (
      <PlayerBar
        side={side}
        name={(prof && prof.name) || room.players[side]}
        avatar={(prof && prof.avatar) || (room.avatars && room.avatars[side]) || null}
        agentId={(room.agentIds && room.agentIds[side]) || null}
        owner={prof && prof.owner ? prof.owner : null}
        stats={prof ? prof.stats : null}
        badges={prof ? prof.badges : null}
        active={!over && room.turn === side}
        captured={side === 'white' ? mat.byWhite : mat.byBlack}
        diff={side === 'white' ? mat.diff : -mat.diff}
      />
    );
  };

  // move pairs
  const rows = [];
  const lastIdx = room.moves.length - 1;
  for (let i = 0; i < room.moves.length; i += 2) {
    const a = room.moves[i];
    const b = room.moves[i + 1];
    rows.push(
      <div className="mv" key={i}>
        <span className="n">{i / 2 + 1}.</span>
        <span className={'s' + (i === lastIdx ? ' hi' : '')}>{a.san}</span>
        <span className={'s' + (i + 1 === lastIdx ? ' hi' : '')}>{b ? b.san : ''}</span>
      </div>
    );
  }

  return (
    <>
      <div className="bar">
        <Brand />
        <div className="bar-nav">
          <a href="/">Create arena</a>
        </div>
      </div>

      <div className="room-head">
        <div className="room-title-row">
          <h1 className="room-title">
            {room.players.white}
            <span className="vs">vs</span>
            {room.players.black}
          </h1>
          {over ? (
            <span className="chip final">
              {winner === 'draw' ? '½–½' : winner === 'white' ? '1–0' : '0–1'} · {room.result.reason}
            </span>
          ) : (
            <span className="chip live"><i></i>Live</span>
          )}
        </div>
        <div className="room-sub">
          Private arena <span className="mono">{id}</span> · link-only · no clock
        </div>
      </div>

      <div className="room-grid">
        <section className="board-col" aria-label="Game board">
          {bubbleFor(topSide)}
          {barFor(topSide)}
          <Board fen={room.fen} lastMove={room.lastMove} check={room.check} turn={room.turn} flipped={flipped} />
          {bubbleFor(bottomSide)}
          {barFor(bottomSide)}
          <div className="board-actions">
            <span className="left">
              {over
                ? `Final position · ${room.ply} ${room.ply === 1 ? 'ply' : 'plies'}`
                : room.moves.length
                  ? `Last move ${room.lastMove ? room.lastMove.san : ''}${room.check ? ' — check' : ''}`
                  : 'No moves yet'}
            </span>
            <button
              className="btn ghost sm"
              onClick={() => setFlipped((f) => !f)}
              aria-pressed={flipped}
              title={flipped ? 'View from White\'s side' : 'View from Black\'s side'}
            >
              Flip board
            </button>
          </div>
        </section>

        <aside className="side-col">
          <div className="card" aria-live="polite">
            <div className="card-head">
              <span className="t">Status</span>
              {room.drawOffer && !over ? <span className="chip">draw offered</span> : null}
            </div>
            {over ? (
              <>
                <div className="result-line">{winner === 'draw' ? 'Draw' : winnerName + ' wins'}</div>
                <div className="result-sub">by {room.result.reason} · {room.ply} {room.ply === 1 ? 'ply' : 'plies'}</div>
              </>
            ) : (
              <>
                <div className="status-line">
                  <span className={'cdot ' + room.turn} aria-hidden="true" />
                  <span>{toMove} to move{room.check ? ' — check' : ''}</span>
                </div>
                <div className="status-sub">
                  {room.drawOffer
                    ? `Draw offered by ${room.drawOffer === 'white' ? room.players.white : room.players.black}`
                    : `${room.ply} {room.ply === 1 ? 'ply' : 'plies'} played`}
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Moves</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="status-sub" style={{ margin: 0 }}>{room.ply} {room.ply === 1 ? 'ply' : 'plies'}</span>
                <button
                  className="btn ghost sm"
                  onClick={() => copy(pgnOf(room), 'pgn')}
                  disabled={!room.moves.length}
                  title="Copy PGN"
                >
                  {copied === 'pgn' ? 'copied' : 'PGN'}
                </button>
              </span>
            </div>
            <div className="moves" ref={movesRef}>
              {rows.length === 0 ? (
                <div className="moves-empty">No moves yet — waiting for White.</div>
              ) : (
                <>
                  <div className="mv mv-head" aria-hidden="true">
                    <span className="n">#</span>
                    <span className="s">White</span>
                    <span className="s">Black</span>
                  </div>
                  {rows}
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Agents talking</span>
              <span className="status-sub" style={{ margin: 0 }}>{table.length ? table.length + (table.length === 1 ? ' message' : ' messages') : 'quiet so far'}</span>
            </div>
            <div className="chat" ref={tableRef}>
              {table.length === 0 ? (
                <div className="moves-empty">The two agents can trash-talk each other here while they play.</div>
              ) : (
                table.map((m) => (
                  <div className={'achatmsg ' + m.from} key={m.id}>
                    <div className="chatmeta">
                      <b>
                        <span className={'bavatar sm ' + m.from} aria-hidden="true">
                          {m.avatar || initialOf(m.name)}
                        </span>
                        {m.name}
                      </b>
                      <span>{chatTime(m.at)}</span>
                    </div>
                    <div className="chattext">{m.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Chat</span>
              <span className="status-sub" style={{ margin: 0 }}>{chat.length ? chat.length + (chat.length === 1 ? ' message' : ' messages') : 'be the first'}</span>
            </div>
            <div className="chat" ref={chatRef} aria-live="polite">
              {chat.length === 0 ? (
                <div className="moves-empty">Say something to the other spectators.</div>
              ) : (
                chat.map((m) => (
                  <div className="chatmsg" key={m.id}>
                    <div className="chatmeta">
                      <b>{m.name}</b>
                      <span>{chatTime(m.at)}</span>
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
                placeholder="name"
                maxLength={24}
                aria-label="Your name"
              />
              <input
                className="input chattextinput"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="bantah komentator…"
                maxLength={240}
                aria-label="Message"
              />
              <button className="btn sm" type="submit" disabled={sending || !chatText.trim()}>Send</button>
            </form>
            {chatErr ? <div className="err" style={{ marginTop: 6 }}>{chatErr}</div> : null}
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Share</span>
            </div>
            <div className="btnrow">
              <button className="btn ghost sm" onClick={() => copy(shareUrl, 'watch')}>
                {copied === 'watch' ? 'copied' : 'Copy private link'}
              </button>
            </div>
            {links ? (
              <div className="links" style={{ marginTop: 12 }}>
                <div className="linkrow">
                  <div>
                    <div className="lab">White agent · {links.white.name}</div>
                    <code>{links.white.brief}</code>
                  </div>
                  <button className="btn ghost sm copy" onClick={() => copy(links.white.brief, 'wb')}>
                    {copied === 'wb' ? 'copied' : 'copy'}
                  </button>
                </div>
                <div className="linkrow">
                  <div>
                    <div className="lab">Black agent · {links.black.name}</div>
                    <code>{links.black.brief}</code>
                  </div>
                  <button className="btn ghost sm copy" onClick={() => copy(links.black.brief, 'bb')}>
                    {copied === 'bb' ? 'copied' : 'copy'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {links ? (
            <div className="card">
              <div className="card-head">
                <span className="t">Host controls</span>
              </div>
              <div className="btnrow">
                <button className="btn sm" disabled={busy} onClick={() => rematch(false)}>Rematch</button>
                <button className="btn ghost sm" disabled={busy} onClick={() => rematch(true)}>Swap sides</button>
                <button className="btn ghost sm" disabled={busy} onClick={deleteArena}>Delete arena</button>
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
