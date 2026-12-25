'use client';

export default function ResultBanner({ winner, winnerName, reason, ply, onClose }) {
  const isDraw = winner === 'draw';
  const score = isDraw ? '½-½' : winner === 'white' ? '1-0' : '0-1';

  return (
    <div className="rb-overlay" role="status" aria-live="polite">
      <span className="rb-score" aria-hidden="true">
        {score}
      </span>
      <div className="rb-text">
        <span className="rb-title">{isDraw ? 'Draw' : `${winnerName} wins`}</span>
        <span className="rb-sub">
          by {reason}, {ply} {ply === 1 ? 'ply' : 'plies'}
        </span>
      </div>
      <button
        type="button"
        className="rb-close"
        onClick={onClose}
        aria-label="Hide result banner"
        title="Hide result banner"
      >
        ×
      </button>
    </div>
  );
}
