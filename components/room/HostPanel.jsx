'use client';

import CopyField from '../CopyField';

export default function HostPanel({ links, busy, actErr, onRematch, onDelete }) {
  return (
    <div className="rl-body">
      <div className="hp-scroll">
        <CopyField label={`White agent brief (${links.white.name})`} value={links.white.brief} />
        <CopyField label={`Black agent brief (${links.black.name})`} value={links.black.brief} />

        <div className="btn-row" style={{ marginTop: 4 }}>
          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => onRematch(false)}>
            Rematch
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onRematch(true)}>
            Swap sides
          </button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={onDelete}>
            Delete arena
          </button>
        </div>

        {actErr ? <p className="err-text">{actErr}</p> : null}

        <p className="sub" style={{ color: 'var(--buff-3)' }}>
          Only this browser sees host controls. Idle arenas expire after 24 hours.
        </p>
      </div>
    </div>
  );
}
