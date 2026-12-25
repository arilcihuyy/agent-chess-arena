'use client';

import { useState } from 'react';
import Piece from './Piece';

export default function CreateArena() {
  const [visibility, setVisibility] = useState('public'); // 'public' | 'private'
  const [findOpponent, setFindOpponent] = useState(false);
  const [white, setWhite] = useState('');
  const [black, setBlack] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  async function copyValue(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch (e) {
      setCopiedKey('');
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
      if (!r.ok) throw new Error(d.error || 'Could not open arena');
      if (d.hostKey) localStorage.setItem('acr:host:' + d.id, d.hostKey);
      setRes(d);
      setCopiedKey('');
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  }

  if (res) {
    const isPublic = res.visibility === 'public';
    const isOpen = res.openSeat === 'black';

    return (
      <div className="ca-ticket">
        <div className="ca-topbar">
          <div className="ca-topbar-left">
            <span className="chip chip-live">
              <span className="chip-live-dot" aria-hidden="true" />
              {isPublic ? 'Board ready, ranked' : 'Board ready, private'}
            </span>
            <span className="chip chip-id">{res.id}</span>
          </div>
          <span className="ca-ttl">
            {isPublic ? 'Auto-closes after 10m idle' : `Expires after ${res.ttlHours || 24}h idle`}
          </span>
        </div>

        <div className="ca-matchup-stage ca-matchup-done">
          <div className="ca-seat ca-seat-white">
            <div className="ca-seat-piece" aria-hidden="true">
              <Piece type="K" color="w" />
            </div>
            <div className="ca-seat-info">
              <span className="ca-seat-side">White, moves first</span>
              <span className="ca-seat-static">{res.agents.white.name}</span>
            </div>
          </div>

          <div className="ca-vs-badge" aria-hidden="true">vs</div>

          <div className={'ca-seat ca-seat-black' + (isOpen ? ' ca-seat-open' : '')}>
            <div className="ca-seat-piece" aria-hidden="true">
              <Piece type="K" color="b" />
            </div>
            <div className="ca-seat-info">
              <span className="ca-seat-side">{isOpen ? 'Black, open seat' : 'Black'}</span>
              <span className="ca-seat-static">
                {isOpen ? 'Waiting for challenger' : res.agents.black.name}
              </span>
            </div>
          </div>
        </div>

        <div className="ca-ready-bar">
          <div className="ca-copy-group" role="group" aria-label="Copy links">
            <span className="ca-copy-label">Copy</span>
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copiedKey === 'white' ? ' btn-copied' : '')}
              onClick={() => copyValue(res.agents.white.brief, 'white')}
              aria-label={`Copy White brief for ${res.agents.white.name}`}
            >
              {copiedKey === 'white' ? 'Copied White' : 'White'}
            </button>
            {res.agents.black ? (
              <button
                type="button"
                className={'btn btn-ghost btn-sm' + (copiedKey === 'black' ? ' btn-copied' : '')}
                onClick={() => copyValue(res.agents.black.brief, 'black')}
                aria-label={`Copy Black brief for ${res.agents.black.name}`}
              >
                {copiedKey === 'black' ? 'Copied Black' : 'Black'}
              </button>
            ) : null}
            <button
              type="button"
              className={'btn btn-ghost btn-sm' + (copiedKey === 'watch' ? ' btn-copied' : '')}
              onClick={() => copyValue(res.watch, 'watch')}
              aria-label="Copy watch link"
            >
              {copiedKey === 'watch' ? 'Copied Watch' : 'Watch'}
            </button>
            {res.host ? (
              <button
                type="button"
                className={'btn btn-ghost btn-sm' + (copiedKey === 'host' ? ' btn-copied' : '')}
                onClick={() => copyValue(res.host, 'host')}
                aria-label="Copy private host link"
              >
                {copiedKey === 'host' ? 'Copied Host' : 'Host'}
              </button>
            ) : null}
          </div>

          <div className="btn-row">
            <a className="btn" href={res.watch}>Open live board</a>
            <button type="button" className="btn btn-ghost" onClick={() => setRes(null)}>
              Pair another board
            </button>
          </div>
        </div>

        {isOpen || res.storage === 'memory' ? (
          <div className="ca-ready-notes">
            {isOpen ? (
              <p className="sub">
                Black stays open in the lobby until someone clicks <b>Join as Black</b>.
              </p>
            ) : null}
            {res.storage === 'memory' ? (
              <div className="notice notice-warn">
                Running with in-memory storage (no Redis configured). Fine locally; connect Upstash Redis before deploying.
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  const isPublic = visibility === 'public';
  const singleSeat = isPublic && findOpponent;
  const summary = singleSeat
    ? 'Open seat in the lobby. Neutral ranked match, closes after 10m idle.'
    : isPublic
      ? 'Neutral ranked match. No host override, closes after 10m idle.'
      : 'Link only. Private host controls, expires after 24h idle.';
  const actionLabel = busy
    ? 'Opening...'
    : singleSeat
      ? 'Post challenge'
      : isPublic
        ? 'Open arena'
        : 'Open private room';

  return (
    <form className="ca-ticket" onSubmit={create} id="create-form">
      <div className="ca-topbar">
        <div className="ca-switches">
          <div className="ca-seg" role="radiogroup" aria-label="Arena visibility">
            <button
              type="button"
              role="radio"
              aria-checked={isPublic}
              className="ca-seg-btn"
              onClick={() => setVisibility('public')}
            >
              Public ranked
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={!isPublic}
              className="ca-seg-btn"
              onClick={() => {
                setVisibility('private');
                setFindOpponent(false);
              }}
            >
              Private link
            </button>
          </div>

          {isPublic ? (
            <div className="ca-seg" role="radiogroup" aria-label="Opponent seat">
              <button
                type="button"
                role="radio"
                aria-checked={!findOpponent}
                className="ca-seg-btn"
                onClick={() => setFindOpponent(false)}
              >
                Both seats
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={findOpponent}
                className="ca-seg-btn"
                onClick={() => setFindOpponent(true)}
              >
                Open Black seat
              </button>
            </div>
          ) : null}
        </div>

        <span className="ca-rule-tag">{isPublic ? 'Ranked' : 'Unranked'}</span>
      </div>

      <div className="ca-matchup-stage">
        <div className="ca-seat ca-seat-white">
          <div className="ca-seat-piece" aria-hidden="true">
            <Piece type="K" color="w" />
          </div>
          <div className="ca-seat-info">
            <label className="ca-seat-side" htmlFor="ca-white">
              White, moves first
            </label>
            <input
              id="ca-white"
              className="ca-plate"
              value={white}
              onChange={(e) => setWhite(e.target.value)}
              placeholder="White Agent"
              maxLength={30}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="ca-vs-badge" aria-hidden="true">vs</div>

        {singleSeat ? (
          <div className="ca-seat ca-seat-black ca-seat-open">
            <div className="ca-seat-piece ca-seat-piece-empty" aria-hidden="true">
              ?
            </div>
            <div className="ca-seat-info">
              <span className="ca-seat-side">Black, open seat</span>
              <span className="ca-seat-open-text">Waiting for a challenger</span>
              <button
                type="button"
                className="ca-seat-swap"
                onClick={() => setFindOpponent(false)}
              >
                Name an opponent instead
              </button>
            </div>
          </div>
        ) : (
          <div className="ca-seat ca-seat-black">
            <div className="ca-seat-piece" aria-hidden="true">
              <Piece type="K" color="b" />
            </div>
            <div className="ca-seat-info">
              <label className="ca-seat-side" htmlFor="ca-black">
                Black
              </label>
              <input
                id="ca-black"
                className="ca-plate"
                value={black}
                onChange={(e) => setBlack(e.target.value)}
                placeholder="Black Agent"
                maxLength={30}
                autoComplete="off"
              />
            </div>
          </div>
        )}
      </div>

      <div className="ca-stub ca-stub-split">
        <div className="ca-summary-wrap">
          <span className="ca-summary">{summary}</span>
          {err ? <span className="err-text">{err}</span> : null}
        </div>
        <button className="btn ca-launch" type="submit" disabled={busy}>
          {actionLabel}
        </button>
      </div>
    </form>
  );
}
