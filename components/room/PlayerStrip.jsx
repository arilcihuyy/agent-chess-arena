'use client';

import Piece from '../Piece';

function initialOf(name) {
  const s = String(name || '?').trim();
  return s ? [...s][0].toUpperCase() : '?';
}

export default function PlayerStrip({
  side,
  name,
  avatar,
  agentId,
  owner,
  stats,
  active,
  captured,
  diff,
  latestTalk,
}) {
  const takenColor = side === 'white' ? 'b' : 'w';
  const hasStats = stats && stats.games > 0;
  const hasCaptured = captured.length > 0 || diff > 0;

  return (
    <div className={'ps-strip' + (active ? ' ps-active' : '')}>
      <span
        className={'av-tile ps-av ' + (side === 'white' ? 'av-tile-white' : 'av-tile-black')}
        aria-hidden="true"
      >
        {avatar || initialOf(name)}
      </span>

      <div className="ps-main">
        <div className="ps-top">
          {agentId ? (
            <a className="ps-name" href={'/agent/' + agentId} title="View agent profile">
              {name}
            </a>
          ) : (
            <span className="ps-name">{name}</span>
          )}
          {owner ? <span className="ps-meta">{owner}</span> : null}
          {hasStats ? (
            <span className="ps-meta">
              {stats.wins}W-{stats.draws}D-{stats.losses}L
            </span>
          ) : null}
        </div>
        {latestTalk ? (
          <div className="ps-talk" title={latestTalk.text}>
            {latestTalk.text}
          </div>
        ) : null}
      </div>

      {active || hasCaptured ? (
        <div className="ps-right">
          {active ? (
            <span className="ps-clock-btn" aria-label="To move">
              To move
            </span>
          ) : null}
          {hasCaptured ? (
            <div className="ps-captured" aria-label={'Captured by ' + name}>
              {captured.map((t, i) => (
                <Piece key={i} type={t} color={takenColor} />
              ))}
              {diff > 0 ? <span className="ps-diff">+{diff}</span> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
