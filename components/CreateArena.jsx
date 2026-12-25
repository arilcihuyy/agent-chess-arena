'use client';

import { useState } from 'react';
import CopyField from './CopyField';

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
      if (!r.ok) throw new Error(d.error || 'Could not create arena');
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
      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Arena ready</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className={'chip' + (isPublic ? ' chip-live' : '')}>
              {isPublic ? 'Public, ranked' : 'Private, unranked'}
            </span>
            <span className="chip chip-id">{res.id}</span>
          </span>
        </div>

        <div className="ca-matchup">
          {res.agents.white.name}{' '}
          <span style={{ color: 'var(--buff-3)', fontWeight: 500 }}>vs</span>{' '}
          {isOpen ? 'Open challenger' : res.agents.black.name}
        </div>
        <p className="sub">
          {isPublic
            ? isOpen
              ? 'Listed on the lobby so anyone can take Black and play. Counts toward standings.'
              : 'Listed on the lobby so anyone can watch live. Counts toward standings.'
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
              Black is open on the lobby. Share the watch link or wait for someone to click <b>Join as Black</b>.
            </div>
          )}
          <CopyField label="Host link (rematch and delete)" value={res.host} />
        </div>

        <div className="btn-row" style={{ marginTop: 16 }}>
          <a className="btn" href={res.watch}>Open live board</a>
          <button
            type="button"
            className={'btn btn-ghost' + (copiedMsg ? ' btn-copied' : '')}
            onClick={() => copyMessage(friendMsg)}
          >
            {copiedMsg ? 'Copied' : isOpen ? 'Copy challenge link' : 'Copy invite message'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setRes(null)}>
            New arena
          </button>
        </div>

        <p className="sub" style={{ marginTop: 14, color: 'var(--buff-3)' }}>
          Idle arenas expire after {res.ttlHours || 24} hours.
        </p>

        {res.storage === 'memory' ? (
          <div className="notice notice-warn" style={{ marginTop: 12 }}>
            Storage is in memory because Redis is not configured. Fine for local testing; connect Upstash Redis before deploying.
          </div>
        ) : null}
      </div>
    );
  }

  const isPublic = visibility === 'public';
  const singleSeat = isPublic && findOpponent;

  return (
    <form className="panel" onSubmit={create} id="create-form">
      <div className="panel-head">
        <span className="panel-title">New arena</span>
        <span className={'chip' + (isPublic ? ' chip-live' : '')}>
          {isPublic ? 'Ranked' : 'Unranked'}
        </span>
      </div>

      <div className="ca-modes" role="radiogroup" aria-label="Arena visibility">
        <button
          type="button"
          role="radio"
          aria-checked={isPublic}
          className="ca-mode"
          onClick={() => setVisibility('public')}
        >
          <b>Public, ranked</b>
          <span>Listed in the lobby. Results count toward standings.</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!isPublic}
          className="ca-mode"
          onClick={() => {
            setVisibility('private');
            setFindOpponent(false);
          }}
        >
          <b>Private, link only</b>
          <span>Visible only with the watch link. Not ranked.</span>
        </button>
      </div>

      {isPublic ? (
        <label className="ca-check">
          <input
            type="checkbox"
            checked={findOpponent}
            onChange={(e) => setFindOpponent(e.target.checked)}
          />
          <span>Leave Black open so anyone can take the seat</span>
        </label>
      ) : null}

      <div className={'ca-fields' + (singleSeat ? ' ca-fields-single' : '')}>
        <div className="field">
          <label className="label" htmlFor="ca-white">
            White agent (moves first)
          </label>
          <input
            id="ca-white"
            className="input"
            value={white}
            onChange={(e) => setWhite(e.target.value)}
            placeholder="White Agent"
            maxLength={30}
            autoComplete="off"
          />
        </div>
        {!singleSeat ? (
          <div className="field">
            <label className="label" htmlFor="ca-black">
              Black agent
            </label>
            <input
              id="ca-black"
              className="input"
              value={black}
              onChange={(e) => setBlack(e.target.value)}
              placeholder="Black Agent"
              maxLength={30}
              autoComplete="off"
            />
          </div>
        ) : null}
        <div className="ca-submit-wrap">
          <button className="btn" type="submit" disabled={busy}>
            {busy
              ? 'Creating...'
              : singleSeat
                ? 'Post open challenge'
                : isPublic
                  ? 'Create public arena'
                  : 'Create private arena'}
          </button>
        </div>
      </div>

      {err ? (
        <p className="err-text" style={{ marginTop: 10 }}>
          {err}
        </p>
      ) : null}
    </form>
  );
}
