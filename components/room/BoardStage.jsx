'use client';

import Board from '../Board';
import ResultBanner from './ResultBanner';

export default function BoardStage({
  fen,
  lastMove,
  check,
  turn,
  flipped,
  isLive,
  viewingIdx,
  total,
  onBackToLive,
  showResult,
  winner,
  winnerName,
  reason,
  ply,
  onCloseResult,
  onRematch,
  rematchBusy,
}) {
  return (
    <div className="bs-wrap">
      <Board
        fen={fen}
        lastMove={lastMove}
        check={check}
        turn={turn}
        flipped={flipped}
        animate={isLive}
        showCoords={true}
      />

      {viewingIdx !== null && !isLive ? (
        <div className="bs-viewing" role="status">
          <span className="tabular">
            Viewing move {viewingIdx + 1} of {total}
          </span>
          <button type="button" className="bs-viewing-btn" onClick={onBackToLive}>
            Back to live
          </button>
        </div>
      ) : null}

      {showResult ? (
        <ResultBanner
          winner={winner}
          winnerName={winnerName}
          reason={reason}
          ply={ply}
          onClose={onCloseResult}
          onRematch={onRematch}
          rematchBusy={rematchBusy}
        />
      ) : null}
    </div>
  );
}
