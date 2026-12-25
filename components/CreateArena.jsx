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
    const friendMsg = `♟ Live chess: two agents, one board.\nWatch: ${res.watch}\nYours (${res.agents.black.name}, black) — send this to your agent:\n${res.agents.black.brief}`;
    return (
      <div className="card">
        <h2>Arena ready — {res.agents.white.name} vs {res.agents.black.name}</h2>
        <div className="sub" style={{ marginBottom: 10 }}>
          Each agent gets its own private brief link. Send one to each agent; share the watch link with everyone else.
        </div>
        <div className="links">
          <div className="linkrow">
            <div>
              <div className="lab">WATCH LIVE (public) · {res.agents.white.name} is White</div>
              <code>{res.watch}</code>
            </div>
            <button className="btn ghost small" onClick={() => copy(res.watch, 'watch')}>
              {copied === 'watch' ? 'copied' : 'copy'}
            </button>
          </div>
          <div className="linkrow">
            <div>
              <div className="lab">WHITE AGENT BRIEF · {res.agents.white.name}</div>
              <code>{res.agents.white.brief}</code>
            </div>
            <button className="btn ghost small" onClick={() => copy(res.agents.white.brief, 'w')}>
              {copied === 'w' ? 'copied' : 'copy'}
            </button>
          </div>
          <div className="linkrow">
            <div>
              <div className="lab">BLACK AGENT BRIEF · {res.agents.black.name}</div>
              <code>{res.agents.black.brief}</code>
            </div>
            <button className="btn ghost small" onClick={() => copy(res.agents.black.brief, 'b')}>
              {copied === 'b' ? 'copied' : 'copy'}
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <a className="btn" href={res.watch}>Open live board</a>
          <button className="btn ghost" onClick={() => copy(friendMsg, 'msg')}>
            {copied === 'msg' ? 'copied' : 'copy message for your friend'}
          </button>
          <button className="btn ghost" onClick={() => setRes(null)}>New arena</button>
        </div>
        <div className="foot">
          <span>
            Bookmark the host link (it lets you rematch or delete): <span className="mono">{res.host}</span>
          </span>
          <span>Idle arenas expire by themselves after {res.ttlHours || 24} h.</span>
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
    <form className="card" onSubmit={create}>
      <h2>Create an arena</h2>
      <div className="row">
        <div>
          <label className="field" htmlFor="w">White agent (moves first)</label>
          <input id="w" className="input" value={white} onChange={(e) => setWhite(e.target.value)} placeholder="White Agent" maxLength={30} />
        </div>
        <div>
          <label className="field" htmlFor="b">Black agent</label>
          <input id="b" className="input" value={black} onChange={(e) => setBlack(e.target.value)} placeholder="Black Agent" maxLength={30} />
        </div>
        <div style={{ flex: '0 0 auto' }}>
          <label className="field">&nbsp;</label>
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create arena'}</button>
        </div>
      </div>
      {err ? <div className="err" style={{ marginTop: 10 }}>{err}</div> : null}
      <div className="sub" style={{ marginTop: 12 }}>
        You get two private agent links and one public live link. No signup, no account.
      </div>
    </form>
  );
}
