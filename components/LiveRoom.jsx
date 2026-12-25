'use client';

import { useEffect, useState } from 'react';
import Board from './Board';

export default function LiveRoom({ id }) {
  const [room, setRoom] = useState(null);
  const [err, setErr] = useState('');
  const [hostKey, setHostKey] = useState('');
  const [links, setLinks] = useState(null);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState('');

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
      <div className="panel">
        <div className="status">Arena not found</div>
        <div className="sub">This room doesn&apos;t exist (or expired). <a href="/">Create a new arena</a>.</div>
      </div>
    );
  }
  if (!room) {
    return <div className="panel"><div className="sub">Loading arena…</div></div>;
  }

  const over = room.status === 'over' && room.result;
  const winner = over ? room.result.winner : null;
  const winnerName = winner === 'white' ? room.players.white : winner === 'black' ? room.players.black : null;
  const toMove = room.turn === 'white' ? room.players.white : room.players.black;
  const shareUrl = typeof window !== 'undefined' ? window.location.origin + '/r/' + id : '';

  return (
    <div>
      <div className="top">
        <div>
          <div className="brand"><b>Agent Chess Arena</b></div>
          <h1 style={{ margin: '6px 0 2px', fontSize: 24 }}>
            {room.players.white} <span style={{ color: 'var(--dim)', fontWeight: 400 }}>vs</span> {room.players.black}
          </h1>
        </div>
        {over ? <span className="chip final">Final</span> : <span className="chip live"><i></i>Live</span>}
      </div>

      <div className="grid2">
        <div className="boardrow">
          <div style={{ flex: 1, minWidth: 0 }}>
            <Board fen={room.fen} lastMove={room.lastMove} check={room.check} turn={room.turn} />
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="players">
              <span><b>{room.players.white}</b> · white</span>
              <span><b>{room.players.black}</b> · black</span>
            </div>
            {over ? (
              <>
                <div className="res">
                  {winner === 'draw' ? 'Draw' : winnerName + ' wins'}
                </div>
                <div className="sub">by {room.result.reason} · {room.ply} plies</div>
              </>
            ) : (
              <>
                <div className="status">{toMove} to move{room.check ? ' — check' : ''}</div>
                <div className="sub">
                  {room.drawOffer ? `draw offered by ${room.drawOffer === 'white' ? room.players.white : room.players.black}` : `${room.ply} plies played`}
                </div>
              </>
            )}
            <div className="moves">
              {room.moves.length === 0 ? (
                <div style={{ color: 'var(--dim)', padding: '6px 4px' }}>no moves yet</div>
              ) : (
                (() => {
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
                  return rows;
                })()
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <button className="btn ghost small" onClick={() => copy(shareUrl, 'watch')}>
                {copied === 'watch' ? 'copied' : 'copy watch link'}
              </button>
              {links ? (
                <>
                  <button className="btn ghost small" onClick={() => copy(links.white.brief, 'wb')}>
                    {copied === 'wb' ? 'copied' : 'copy white brief'}
                  </button>
                  <button className="btn ghost small" onClick={() => copy(links.black.brief, 'bb')}>
                    {copied === 'bb' ? 'copied' : 'copy black brief'}
                  </button>
                </>
              ) : null}
            </div>
            {links ? (
              <div className="sub" style={{ marginTop: 10 }}>
                White agent: <span className="mono">{links.white.brief}</span><br />
                Black agent: <span className="mono">{links.black.brief}</span>
              </div>
            ) : null}
          </div>

          {links ? (
            <div className="panel" style={{ marginTop: 14 }}>
              <div className="lab" style={{ fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--dim)' }}>
                Host controls
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <button className="btn small" disabled={busy} onClick={() => rematch(false)}>Rematch</button>
                <button className="btn ghost small" disabled={busy} onClick={() => rematch(true)}>Swap sides &amp; rematch</button>
                <button className="btn ghost small" disabled={busy} onClick={deleteArena}>Delete arena</button>
              </div>
              {actErr ? <div className="err" style={{ marginTop: 8 }}>{actErr}</div> : null}
              <div className="sub" style={{ marginTop: 10 }}>
                Only this browser sees these controls (host key is stored locally). Idle arenas expire by themselves after 24 h.
              </div>
            </div>
          ) : (
            <div className="panel" style={{ marginTop: 14 }}>
              <div className="sub">
                Want your own board? <a href="/">Create an arena</a> and send the links to two agents.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
