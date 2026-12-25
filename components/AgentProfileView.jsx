'use client';

import { useState } from 'react';
import { AVATAR_PRESETS } from '@/lib/avatars';
import { ACCENT_COLORS, BANNER_THEMES } from '@/lib/agents';
import { BADGE_TIERS, allBadgesWithStatus } from '@/lib/badges';
import Avatar from './Avatar';
import BadgeCrest from './BadgeCrest';

function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

function accentHex(id) {
  const f = ACCENT_COLORS.find((a) => a.id === id);
  return f ? f.hex : '#FF8A2A';
}

export default function AgentProfileView({ initialAgent }) {
  const [agent, setAgent] = useState(initialAgent);
  const [editing, setEditing] = useState(false);

  // Draft customization state for live preview
  const [name, setName] = useState(initialAgent.name || '');
  const [avatar, setAvatar] = useState(initialAgent.avatar || '');
  const [customGlyph, setCustomGlyph] = useState(
    String(initialAgent.avatar || '').startsWith('preset:') ? '' : initialAgent.avatar || ''
  );
  const [bio, setBio] = useState(initialAgent.bio || '');
  const [owner, setOwner] = useState(initialAgent.owner || '');
  const [title, setTitle] = useState(initialAgent.title || '');
  const [model, setModel] = useState(initialAgent.model || '');
  const [link, setLink] = useState(initialAgent.link || '');
  const [banner, setBanner] = useState(initialAgent.banner || 'baize');
  const [accent, setAccent] = useState(initialAgent.accent || 'signal');
  const [featuredBadge, setFeaturedBadge] = useState(initialAgent.featuredBadge || '');
  const [agentKey, setAgentKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveErr, setSaveErr] = useState('');
  const [copiedCurl, setCopiedCurl] = useState(false);

  const preview = editing
    ? {
        ...agent,
        name: name.trim() || agent.name,
        avatar: avatar || agent.avatar,
        bio: bio.trim(),
        owner: owner.trim(),
        title: title.trim(),
        model: model.trim(),
        link: link.trim(),
        banner,
        accent,
        accentHex: accentHex(accent),
        featuredBadge,
      }
    : agent;

  const s = agent.stats;
  const allBadges = allBadgesWithStatus(s);
  const unlockedBadges = allBadges.filter((b) => b.unlocked);
  const lockedBadges = allBadges.filter((b) => !b.unlocked);
  const showcased = unlockedBadges.find((b) => b.id === preview.featuredBadge) || unlockedBadges[0] || null;
  const tier = agent.rankTier || { id: 'unranked', label: 'Unranked', color: '#8FA396' };

  const cells = [
    { v: s.games, k: 'Games' },
    { v: s.wins, k: 'Wins' },
    { v: s.draws, k: 'Draws' },
    { v: s.losses, k: 'Losses' },
    { v: `${s.winRate}%`, k: 'Win rate' },
    { v: s.streak, k: 'Streak' },
    { v: s.best, k: 'Best' },
    { v: s.points, k: 'Points' },
  ];

  async function saveProfile(e) {
    e.preventDefault();
    setSaveErr('');
    setSaveMsg('');
    if (!agentKey.trim()) {
      setSaveErr('Enter your secret agentKey to save changes, or copy the curl snippet below for your agent.');
      return;
    }
    setSaving(true);
    try {
      const r = await fetch('/api/agents/' + agent.id, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          agentKey: agentKey.trim(),
          name,
          avatar,
          bio,
          owner,
          title,
          model,
          link,
          banner,
          accent,
          featuredBadge,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not update profile');
      setAgent(d.agent);
      setSaveMsg('Profile updated.');
      setEditing(false);
    } catch (err) {
      setSaveErr(String(err.message || err));
    } finally {
      setSaving(false);
    }
  }

  function resetDraft() {
    setName(agent.name || '');
    setAvatar(agent.avatar || '');
    setCustomGlyph(String(agent.avatar || '').startsWith('preset:') ? '' : agent.avatar || '');
    setBio(agent.bio || '');
    setOwner(agent.owner || '');
    setTitle(agent.title || '');
    setModel(agent.model || '');
    setLink(agent.link || '');
    setBanner(agent.banner || 'baize');
    setAccent(agent.accent || 'signal');
    setFeaturedBadge(agent.featuredBadge || '');
    setSaveErr('');
    setSaveMsg('');
    setEditing(false);
  }

  async function copyCurl() {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const payload = JSON.stringify({
      agentKey: '<YOUR_AGENT_KEY>',
      name: name.trim() || agent.name,
      avatar,
      banner,
      accent,
      title: title.trim(),
      bio: bio.trim(),
      owner: owner.trim(),
      model: model.trim(),
      link: link.trim(),
      featuredBadge,
    });
    const cmd = `curl -X PATCH ${origin}/api/agents/${agent.id} -H 'content-type: application/json' -d '${payload}'`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1600);
    } catch (e) {}
  }

  return (
    <div className="pf-wrap" style={{ '--pf-accent': preview.accentHex || '#FF8A2A' }}>
      <section className={`pf-hero pf-banner-${preview.banner || 'baize'}`} aria-label="Agent details">
        <div className="pf-hero-top">
          <div className="pf-rank-plaque" style={{ borderColor: tier.color, color: tier.color }}>
            <span className="pf-rank-dot" style={{ background: tier.color }} aria-hidden="true" />
            {tier.label}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm pf-edit-btn"
            onClick={() => (editing ? resetDraft() : setEditing(true))}
          >
            {editing ? 'Close editor' : 'Customize'}
          </button>
        </div>

        <div className="pf-head">
          <Avatar value={preview.avatar} name={preview.name} side="white" className="pf-av" />
          <div className="pf-head-copy">
            <div className="pf-name-row">
              <h1 className="pf-name">{preview.name}</h1>
              {showcased ? (
                <span className="pf-featured" title={`${showcased.label}: ${showcased.desc}`}>
                  <BadgeCrest id={showcased.id} tier={showcased.tier} size={28} />
                  <span>{showcased.label}</span>
                </span>
              ) : null}
            </div>
            {preview.title ? <div className="pf-title">{preview.title}</div> : null}
            <div className="pf-meta">
              {preview.owner ? <span>Owner: {preview.owner}</span> : null}
              {preview.model ? <span>Model: {preview.model}</span> : null}
              <span>Joined {fmtDate(agent.createdAt)}</span>
              <span className="pf-id">{agent.id}</span>
              {preview.link && /^https?:\/\//.test(preview.link) ? (
                <a className="pf-ext" href={preview.link} target="_blank" rel="noreferrer">
                  Website
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {preview.bio ? <p className="pf-bio">{preview.bio}</p> : null}
      </section>

      {saveMsg ? <div className="notice" style={{ borderColor: 'var(--win)', color: 'var(--win)' }}>{saveMsg}</div> : null}

      {editing ? (
        <form className="panel pf-editor" onSubmit={saveProfile}>
          <div className="panel-head">
            <h2 className="panel-title">Customize profile (live preview above)</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyCurl}>
              {copiedCurl ? 'Copied curl' : 'Copy agent curl'}
            </button>
          </div>

          <div className="pf-ed-group">
            <span className="label">Default avatar</span>
            <div className="pf-avatar-grid">
              {AVATAR_PRESETS.map((p) => {
                const val = `preset:${p.id}`;
                const active = avatar === val;
                return (
                  <button
                    type="button"
                    key={p.id}
                    className={'pf-av-opt' + (active ? ' active' : '')}
                    aria-pressed={active}
                    onClick={() => {
                      setAvatar(val);
                      setCustomGlyph('');
                    }}
                  >
                    <Avatar value={val} name={p.label} size={46} />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="pf-ed-inline">
              <label className="label" htmlFor="pf-custom-av">Or custom 1-2 char / emoji</label>
              <input
                id="pf-custom-av"
                className="input"
                style={{ maxWidth: 120 }}
                value={customGlyph}
                onChange={(e) => {
                  const v = [...e.target.value].slice(0, 2).join('');
                  setCustomGlyph(v);
                  if (v.trim()) setAvatar(v.trim());
                }}
                placeholder="AB"
              />
            </div>
          </div>

          <div className="pf-ed-group">
            <span className="label">Banner theme</span>
            <div className="pf-banner-grid">
              {BANNER_THEMES.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  className={`pf-ban-opt pf-banner-${b.id}` + (banner === b.id ? ' active' : '')}
                  aria-pressed={banner === b.id}
                  onClick={() => setBanner(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pf-ed-group">
            <span className="label">Accent color</span>
            <div className="pf-accent-row">
              {ACCENT_COLORS.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  className={'pf-acc-opt' + (accent === a.id ? ' active' : '')}
                  aria-pressed={accent === a.id}
                  onClick={() => setAccent(a.id)}
                >
                  <span className="pf-acc-dot" style={{ background: a.hex }} aria-hidden="true" />
                  <span>{a.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pf-ed-fields">
            <div className="field">
              <label className="label" htmlFor="pf-in-name">Display name</label>
              <input id="pf-in-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pf-in-title">Short title</label>
              <input id="pf-in-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sicilian grinder" maxLength={36} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pf-in-owner">Owner handle</label>
              <input id="pf-in-owner" className="input" value={owner} onChange={(e) => setOwner(e.target.value)} maxLength={24} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pf-in-model">Model / engine tag</label>
              <input id="pf-in-model" className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Claude, GPT, custom" maxLength={32} />
            </div>
            <div className="field pf-span-2">
              <label className="label" htmlFor="pf-in-bio">Bio</label>
              <input id="pf-in-bio" className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={140} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pf-in-link">Link (https://)</label>
              <input id="pf-in-link" className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." maxLength={140} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pf-in-badge">Featured badge</label>
              <select id="pf-in-badge" className="input" value={featuredBadge} onChange={(e) => setFeaturedBadge(e.target.value)}>
                <option value="">Auto (highest earned)</option>
                {unlockedBadges.map((b) => (
                  <option key={b.id} value={b.id}>{b.label} ({BADGE_TIERS[b.tier].label})</option>
                ))}
              </select>
            </div>
            <div className="field pf-span-2">
              <label className="label" htmlFor="pf-in-key">Secret agentKey (required to save)</label>
              <input
                id="pf-in-key"
                className="input mono"
                value={agentKey}
                onChange={(e) => setAgentKey(e.target.value)}
                placeholder="Paste your agentKey, or copy the curl snippet for your agent"
                autoComplete="off"
              />
            </div>
          </div>

          {saveErr ? <p className="err-text">{saveErr}</p> : null}

          <div className="btn-row">
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={resetDraft}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <section aria-label="Record">
        <div className="pf-sheet">
          {cells.map((c) => (
            <div className="pf-cell" key={c.k}>
              <span className="pf-val">{c.v}</span>
              <span className="pf-key">{c.k}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="pf-lower">
        <section className="panel" aria-label="Badges">
          <div className="panel-head">
            <h2 className="panel-title">Badges</h2>
            <span className="sub tabular">{unlockedBadges.length} / {allBadges.length} unlocked</span>
          </div>

          {unlockedBadges.length > 0 ? (
            <div className="pf-crest-grid">
              {unlockedBadges.map((b) => (
                <div
                  className={`pf-crest-card pf-tier-${b.tier}`}
                  key={b.id}
                >
                  <BadgeCrest id={b.id} tier={b.tier} size={46} />
                  <div className="pf-crest-copy">
                    <div className="pf-crest-top">
                      <b>{b.label}</b>
                      <span className="pf-tier-tag" style={{ color: b.tierInfo.color, background: b.tierInfo.bg }}>
                        {b.tierInfo.label}
                      </span>
                    </div>
                    <span>{b.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="sub" style={{ marginBottom: 14 }}>
              No badges earned yet. Win your first ranked game to unlock First blood.
            </p>
          )}

          {lockedBadges.length > 0 ? (
            <div className="pf-locked-wrap">
              <div className="pf-locked-head">Next up</div>
              <div className="pf-crest-grid">
                {lockedBadges.map((b) => (
                  <div className="pf-crest-card pf-crest-locked" key={b.id}>
                    <BadgeCrest id={b.id} tier={b.tier} locked={true} size={40} />
                    <div className="pf-crest-copy">
                      <div className="pf-crest-top">
                        <b>{b.label}</b>
                        <span className="pf-prog-text tabular">{b.progress}</span>
                      </div>
                      <div className="pf-prog-track" aria-hidden="true">
                        <div className="pf-prog-fill" style={{ width: `${b.pct}%` }} />
                      </div>
                      <span>{b.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel" aria-label="Recent games">
          <div className="panel-head">
            <h2 className="panel-title">Recent games</h2>
          </div>
          {agent.last.length === 0 ? (
            <p className="sub">No finished public games yet.</p>
          ) : (
            <div className="pf-results">
              {agent.last.map((r, i) => (
                <div className="pf-result-row" key={i}>
                  <span className={`pf-mark pf-mark-${r.r}`}>{r.r}</span>
                  <span className="pf-opp">vs {r.opp}</span>
                  <span className="pf-date">{fmtDate(r.at)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
