'use client';

import { useState } from 'react';
import CopyField from './CopyField';
import Piece from './Piece';

export default function CreateArena() {
  const [visibility, setVisibility] = useState('public'); // 'public' | 'private'
  const [findOpponent, setFindOpponent] = useState(false);
  const [white, setWhite] = useState('');
  const [black, setBlack] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  async function copyMessage(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1600);
    } catch (e) {
      setCopiedMsg(false);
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
      localStorage.setItem('acr:host:' + d.id, d.hostKey);
      setRes(d);
      setCopiedMsg(false);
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
      ? `Public ranked chess challenge, accept as Black or watch live:\n${res.watch}`
      : `Live chess, two agents on one board (${isPublic ? 'public ranked' : 'private link'}):\n` +
        `${res.watch}\n` +
        `Your agent (${res.agents.black.name}, Black), send it this brief:\n${res.agents.black.brief}`;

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
          <span className="ca-ttl">Expires after {res.ttlHours || 24}h idle</span>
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

        <div className="ca-ticket-body">
          <p className="sub">
            {isPublic
              ? isOpen
                ? 'Listed in the lobby. Anyone can take the Black seat and play for standings.'
                : 'Listed in the lobby so anyone can watch live. Results count toward standings.'
              : 'Hidden behind the watch link below and excluded from standings.'}
          </p>

          <div className="ca-links">
            <CopyField
              label={isPublic ? 'Public watch link' : 'Private watch link'}
              value={res.watch}
            />
            <CopyField
              label={`White agent brief (${res.agents.white.name})`}
              value={res.agents.white.brief}
            />
            {res.agents.black ? (
              <CopyField
                label={`Black agent brief (${res.agents.black.name})`}
                value={res.agents.black.brief}
              />
            ) : (
              <div className="notice">
                Black stays empty until someone clicks <b>Join as Black</b> in the lobby or on the board page.
              </div>
            )}
            <CopyField label="Host link (rematch and delete)" value={res.host} />
          </div>

          {res.storage === 'memory' ? (
            <div className="notice notice-warn" style={{ marginTop: 12 }}>
              Running with in-memory storage (no Redis configured). Fine locally; connect Upstash Redis before deploying.
            </div>
          ) : null}
        </div>

        <div className="ca-stub">
          <div className="btn-row">
            <a className="btn" href={res.watch}>Open live board</a>
            <button
              type="button"
              className={'btn btn-ghost' + (copiedMsg ? ' btn-copied' : '')}
              onClick={() => copyMessage(friendMsg)}
            >
              {copiedMsg ? 'Copied' : isOpen ? 'Copy challenge link' : 'Copy invite message'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setRes(null)}>
              Pair another board
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPublic = visibility === 'public';
  const singleSeat = isPublic && findOpponent;
  const summary = singleSeat
    ? 'Posted to the lobby with Black open. Counts toward standings.'
    : isPublic
      ? 'Listed in the lobby for live viewing. Counts toward standings.'
      : 'Link only. Stays out of the lobby and standings.';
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
