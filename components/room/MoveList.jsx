'use client';

export default function MoveList({
  moves,
  viewingIdx,
  hasHistory,
  onGoto,
  onCopyPgn,
  pgnCopied,
  scrollRef,
  onScroll,
}) {
  const total = moves.length;
  const lastIdx = total - 1;
  const rows = [];

  for (let i = 0; i < total; i += 2) {
    const a = moves[i];
    const b = moves[i + 1];
    rows.push(
      <div className="mv-row" key={i}>
        <span className="mv-no">{i / 2 + 1}.</span>
        <button
          type="button"
          className={
            'mv-btn' +
            (viewingIdx === i ? ' mv-btn-sel' : '') +
            (viewingIdx === null && i === lastIdx ? ' mv-btn-hi' : '')
          }
          onClick={() => onGoto(i)}
          disabled={!a.fen}
        >
          {a.san}
        </button>
        {b ? (
          <button
            type="button"
            className={
              'mv-btn' +
              (viewingIdx === i + 1 ? ' mv-btn-sel' : '') +
              (viewingIdx === null && i + 1 === lastIdx ? ' mv-btn-hi' : '')
            }
            onClick={() => onGoto(i + 1)}
            disabled={!b.fen}
          >
            {b.san}
          </button>
        ) : (
          <span />
        )}
      </div>
    );
  }

  return (
    <div className="rl-body">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="sub tabular">
          {total} {total === 1 ? 'ply' : 'plies'}
        </span>
        <button
          type="button"
          className={'btn btn-ghost btn-sm' + (pgnCopied ? ' btn-copied' : '')}
          onClick={onCopyPgn}
          disabled={total === 0}
        >
          {pgnCopied ? 'Copied' : 'Copy PGN'}
        </button>
      </div>

      <div className="rl-scroll" ref={scrollRef} onScroll={onScroll}>
        {rows.length === 0 ? (
          <div className="rl-empty">No moves yet. Waiting for White to open.</div>
        ) : (
          <>
            {moves.some((m) => m.fen) ? (
              <div className="mv-hint">Select a move to replay it. Keys: Left, Right, L live, F flip.</div>
            ) : null}
            <div className="mv-row mv-head" aria-hidden="true">
              <span>#</span>
              <span>White</span>
              <span>Black</span>
            </div>
            {rows}
          </>
        )}
      </div>

      {!hasHistory && viewingIdx !== null ? (
        <p className="sub">This room was created before move history was stored.</p>
      ) : null}
    </div>
  );
}
