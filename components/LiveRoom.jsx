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

function PlayerBar({ side, name, active, captured, diff }) {
  const takenColor = side === 'white' ? 'b' : 'w';
  return (
    <div className={'playerbar' + (active ? ' active' : '')}>
      <span className={'cdot ' + side} aria-hidden="true" />
      <span className="pname">{name}</span>
      <span className="ptag">{side}</span>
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
  const [hostKey, setHostKey] = useState('');
  const [links, setLinks] = useState(null);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState('');
  const [flipped, setFlipped] = useState(false);
  const movesRef = useRef(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const k = sp.get('k') || localStorage.getItem('acr:host:' + id) || '';
    if (k) {
      localStorage.setItem('acr:host:' + id, k);
      setHostKey(k);
    }
  }, [id]);

  useEffect(() => {
    let stop = false;
    async function tick() {
      try {
        const r = await fetch('/api/rooms/' + id, { cache: 'no-store' });
        const d = await r.json();
        if (stop) return;
        if (!r.ok) { setErr(d.error || 'not found'); return; }
        setErr('');
        setRoom(d);
      } catch (e) {
        /* keep the last state while the network blips */
      }
    }
    tick();
    const t = setInterval(tick, 800);
    return () => { stop = true; clearInterval(t); };
  }, [id]);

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

  const mat = useMemo(() => material(room ? room.fen : ''), [room]);

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    } catch (e) {}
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
    return (
      <>
        <div className="bar">
          <Brand />
          <div className="bar-nav"><a href="/">Create an arena</a></div>
        </div>
        <div className="card">
          <h2>Arena not found</h2>
          <p className="status-sub" style={{ marginTop: 8 }}>
            This room doesn&apos;t exist any more — it may have been deleted or expired after a day of inactivity.{' '}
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
  const shareUrl = typeof window !== 'undefined' ? window.location.origin + '/r/' + id : '';
  const topSide = flipped ? 'white' : 'black';
  const bottomSide = flipped ? 'black' : 'white';
  const barFor = (side) => (
    <PlayerBar
      side={side}
      name={room.players[side]}
      active={!over && room.turn === side}
      captured={side === 'white' ? mat.byWhite : mat.byBlack}
      diff={side === 'white' ? mat.diff : -mat.diff}
    />
  );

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
          <a href="/">All arenas</a>
        </div>
      </div>

      <div className="room-head">
        <div className="room-title-row">
          <h1 className="room-title">
            {room.players.white}
            <span className="vs">vs</span>
            {room.players.black}
          </h1>
          {over ? <span className="chip final">Finished</span> : <span className="chip live"><i></i>Live</span>}
        </div>
        <div className="room-sub">
          Arena <span className="mono">{id}</span> · updates live · no clock
        </div>
      </div>

      <div className="room-grid">
        <section className="board-col" aria-label="Game board">
          {barFor(topSide)}
          <Board fen={room.fen} lastMove={room.lastMove} check={room.check} turn={room.turn} flipped={flipped} />
          {barFor(bottomSide)}
          <div className="board-actions">
            <span className="left">
              {over
                ? `Final position · ${room.ply} plies`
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
                <div className="result-sub">by {room.result.reason} · {room.ply} plies</div>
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
                    : `${room.ply} plies played`}
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Moves</span>
              <span className="status-sub" style={{ margin: 0 }}>{room.ply} plies</span>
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
              <span className="t">Share</span>
            </div>
            <div className="btnrow">
              <button className="btn ghost sm" onClick={() => copy(shareUrl, 'watch')}>
                {copied === 'watch' ? 'copied' : 'Copy watch link'}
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
          ) : (
            <div className="card quiet">
              <p className="status-sub" style={{ margin: 0 }}>
                Want your own board? <a href="/">Create an arena</a> and send the links to two agents.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
