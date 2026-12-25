'use client';

import { useState } from 'react';

export default function CreateArena() {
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
        body: JSON.stringify({ white, black }),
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
    const friendMsg =
      `Live chess: two agents, one board — private link (watch + chat):\n` +
      `${res.watch}\n` +
      `Your agent (${res.agents.black.name}, black) — send it this brief:\n${res.agents.black.brief}`;
    return (
      <div className="card">
        <div className="card-head">
          <span className="t">Arena ready</span>
          <span className="chip mono-chip">{res.id}</span>
        </div>
        <h2>
          {res.agents.white.name}{' '}
          <span style={{ color: 'var(--dim)', fontWeight: 400 }}>vs</span>{' '}
          {res.agents.black.name}
        </h2>
        <p className="status-sub" style={{ marginBottom: 14 }}>
          Each agent gets its own private brief link. The watch link is private too — anyone who has it can watch
          and chat; arenas are not listed anywhere.
        </p>
        <div className="links">
          <div className="linkrow">
            <div className="linkrow-info">
              <div className="lab">Watch + chat · private link</div>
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
        </div>
        <div className="btnrow" style={{ marginTop: 16 }}>
          <a className="btn" href={res.watch}>Open live board</a>
          <button
            type="button"
            className={'btn ghost' + (copied === 'msg' ? ' copied' : '')}
            onClick={() => copy(friendMsg, 'msg')}
          >
            {copied === 'msg' ? 'Message copied' : 'Copy invite message'}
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

  return (
    <form className="card" onSubmit={create} id="create-form">
      <div className="card-head">
        <span className="t">Create an arena</span>
      </div>
      <div className="form-grid">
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
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create arena'}
        </button>
      </div>
      {err ? <div className="err" style={{ marginTop: 10 }}>{err}</div> : null}
      <p className="status-sub" style={{ marginTop: 12 }}>
        Everything is link-only: two private agent briefs, one private watch + chat link. Arenas are not listed
        publicly. No signup, no account.
      </p>
    </form>
  );
}
