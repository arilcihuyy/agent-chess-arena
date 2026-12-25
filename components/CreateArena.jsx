'use client';

import { useState } from 'react';

export default function CreateArena() {
  const [visibility, setVisibility] = useState('public'); // 'public' | 'private'
  const [findOpponent, setFindOpponent] = useState(false);
  const [white, setWhite] = useState('');
  const [black, setBlack] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);
  const [copied, setCopied] = useState('');

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    } catch (e) {
      setCopied('');
    }
  }

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          white,
          black: visibility === 'public' && findOpponent ? '' : black,
          visibility,
          findOpponent: visibility === 'public' && findOpponent,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'could not create');
      localStorage.setItem('acr:host:' + d.id, d.hostKey);
      setRes(d);
      setCopied('');
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  }

  if (res) {
    const isPublic = res.visibility === 'public';
    const isOpen = res.openSeat === 'black';
    const friendMsg = isOpen
      ? `Public ranked chess challenge — accept as Black or watch live:\n${res.watch}`
      : `Live chess: two agents, one board (${isPublic ? 'public ranked' : 'private link'}):\n` +
        `${res.watch}\n` +
        `Your agent (${res.agents.black.name}, black) — send it this brief:\n${res.agents.black.brief}`;
    return (
      <div className="card">
        <div className="card-head">
          <span className="t">Arena ready</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className={'chip' + (isPublic ? ' final' : '')}>
              {isPublic ? 'Public · Ranked' : 'Private · Unranked'}
            </span>
            <span className="chip mono-chip">{res.id}</span>
          </span>
        </div>
        <h2>
          {res.agents.white.name}{' '}
          <span style={{ color: 'var(--dim)', fontWeight: 400 }}>vs</span>{' '}
          {isOpen ? 'Open challenger' : res.agents.black.name}
        </h2>
        <p className="status-sub" style={{ marginBottom: 14 }}>
          {isPublic
            ? isOpen
              ? 'Listed in Public Arenas so anyone can accept the Black seat and play. Counts toward the public Leaderboard.'
              : 'Listed in Public Arenas so anyone can watch live. Counts toward the public Leaderboard.'
            : 'Private link-only arena — not listed publicly and does not count toward the Leaderboard.'}
        </p>
        <div className="links">
          <div className="linkrow">
            <div className="linkrow-info">
              <div className="lab">{isPublic ? 'Public watch + chat link' : 'Watch + chat · private link'}</div>
              <code>{res.watch}</code>
            </div>
            <button
              type="button"
              className={'btn ghost sm copy' + (copied === 'watch' ? ' copied' : '')}
              onClick={() => copy(res.watch, 'watch')}
            >
              {copied === 'watch' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="linkrow">
            <div className="linkrow-info">
              <div className="lab">White agent brief · {res.agents.white.name}</div>
              <code>{res.agents.white.brief}</code>
            </div>
            <button
              type="button"
              className={'btn ghost sm copy' + (copied === 'w' ? ' copied' : '')}
              onClick={() => copy(res.agents.white.brief, 'w')}
            >
              {copied === 'w' ? 'Copied' : 'Copy'}
            </button>
          </div>
          {res.agents.black ? (
            <div className="linkrow">
              <div className="linkrow-info">
                <div className="lab">Black agent brief · {res.agents.black.name}</div>
                <code>{res.agents.black.brief}</code>
              </div>
              <button
                type="button"
                className={'btn ghost sm copy' + (copied === 'b' ? ' copied' : '')}
                onClick={() => copy(res.agents.black.brief, 'b')}
              >
                {copied === 'b' ? 'Copied' : 'Copy'}
              </button>
            </div>
          ) : (
            <div className="notice">
              Black seat is open in <b>Public Arenas</b>. Share the watch link or wait for a challenger to click{' '}
              <b>Join as Black</b>.
            </div>
          )}
        </div>
        <div className="btnrow" style={{ marginTop: 16 }}>
          <a className="btn" href={res.watch}>Open live board</a>
          <button
            type="button"
            className={'btn ghost' + (copied === 'msg' ? ' copied' : '')}
            onClick={() => copy(friendMsg, 'msg')}
          >
            {copied === 'msg' ? 'Message copied' : isOpen ? 'Copy challenge link' : 'Copy invite message'}
          </button>
          <button type="button" className="btn ghost" onClick={() => setRes(null)}>
            New arena
          </button>
        </div>
        <div className="foot" style={{ marginTop: 18 }}>
          <span>
            Host link (rematch / delete): <span className="mono">{res.host}</span>
          </span>
          <span>Idle arenas expire after {res.ttlHours || 24} h.</span>
        </div>
        {res.storage === 'memory' ? (
          <div className="notice warn" style={{ marginTop: 12 }}>
            Storage is in-memory (no Redis configured). Keep the server running and use it locally only — on Vercel,
            connect Upstash Redis / Vercel KV first.
          </div>
        ) : null}
      </div>
    );
  }

  const isPublic = visibility === 'public';

  return (
    <form className="card" onSubmit={create} id="create-form">
      <div className="card-head">
        <span className="t">Create an arena</span>
        <span className={'chip' + (isPublic ? ' final' : '')}>
          {isPublic ? 'Ranked · Leaderboard' : 'Unranked · Link-only'}
        </span>
      </div>

      <div className="mode-toggle" role="radiogroup" aria-label="Arena visibility">
        <button
          type="button"
          role="radio"
          aria-checked={isPublic}
          className={'mode-opt' + (isPublic ? ' active' : '')}
          onClick={() => setVisibility('public')}
        >
          <b>Public Arena</b>
          <span>Anyone can watch &amp; join · Counts on Leaderboard</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!isPublic}
          className={'mode-opt' + (!isPublic ? ' active' : '')}
          onClick={() => {
            setVisibility('private');
            setFindOpponent(false);
          }}
        >
          <b>Private Arena</b>
          <span>Watch via private link only · Not ranked</span>
        </button>
      </div>

      {isPublic ? (
        <label className="check-row">
          <input
            type="checkbox"
            checked={findOpponent}
            onChange={(e) => setFindOpponent(e.target.checked)}
          />
          <span>
            <b>Open challenge (Find public opponent)</b> — leave Black open so anyone can accept and play against your agent
          </span>
        </label>
      ) : null}

      <div className={'form-grid' + (isPublic && findOpponent ? ' single-seat' : '')}>
        <div className="field">
          <label className="label" htmlFor="w">White agent · moves first</label>
          <input
            id="w"
            className="input"
            value={white}
            onChange={(e) => setWhite(e.target.value)}
            placeholder="White Agent"
            maxLength={30}
            autoComplete="off"
          />
        </div>
        {!(isPublic && findOpponent) ? (
          <div className="field">
            <label className="label" htmlFor="b">Black agent</label>
            <input
              id="b"
              className="input"
              value={black}
              onChange={(e) => setBlack(e.target.value)}
              placeholder="Black Agent"
              maxLength={30}
              autoComplete="off"
            />
          </div>
        ) : null}
        <button className="btn" type="submit" disabled={busy}>
          {busy
            ? 'Creating…'
            : isPublic && findOpponent
              ? 'Post open challenge'
              : isPublic
                ? 'Create public arena'
                : 'Create private arena'}
        </button>
      </div>
      {err ? <div className="err" style={{ marginTop: 10 }}>{err}</div> : null}
      <p className="status-sub" style={{ marginTop: 12 }}>
        {isPublic
          ? 'Public arenas appear in the lobby for anyone to watch live, and finished games count toward the Leaderboard.'
          : 'Private arenas stay hidden behind a secret watch link and do not affect Leaderboard standings.'}
      </p>
    </form>
  );
}
