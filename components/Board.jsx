'use client';

import { useMemo } from 'react';
import Piece from './Piece';

export function parseFen(fen) {
  const rows = String(fen || '').split(' ')[0].split('/');
  const cells = [];
  for (const row of rows) {
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let k = 0; k < +ch; k++) cells.push('.');
      } else {
        cells.push(ch);
      }
    }
  }
  while (cells.length < 64) cells.push('.');
  return cells.slice(0, 64);
}

const sqIndex = (sq) => (8 - +sq[1]) * 8 + (sq.charCodeAt(0) - 97);
const FILES_LTR = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export default function Board({
  fen,
  lastMove,
  check,
  turn,
  flipped = false,
  animate = true,
  showCoords = true,
}) {
  const cells = useMemo(() => parseFen(fen), [fen]);

  let kingW = -1;
  let kingB = -1;
  cells.forEach((c, i) => {
    if (c === 'K') kingW = i;
    if (c === 'k') kingB = i;
  });

  const from = lastMove && lastMove.from ? sqIndex(lastMove.from) : -1;
  const to = lastMove && lastMove.to ? sqIndex(lastMove.to) : -1;

  let slideStyle = undefined;
  if (animate && from >= 0 && to >= 0 && from !== to) {
    const fromCol = from % 8;
    const fromRow = Math.floor(from / 8);
    const toCol = to % 8;
    const toRow = Math.floor(to / 8);
    const dFromCol = flipped ? 7 - fromCol : fromCol;
    const dFromRow = flipped ? 7 - fromRow : fromRow;
    const dToCol = flipped ? 7 - toCol : toCol;
    const dToRow = flipped ? 7 - toRow : toRow;
    slideStyle = {
      '--dx': dFromCol - dToCol,
      '--dy': dFromRow - dToRow,
    };
  }

  const order = [];
  for (let p = 0; p < 64; p++) order.push(flipped ? 63 - p : p);

  const squares = order.map((i, pos) => {
    const file = i % 8;
    const rank = Math.floor(i / 8); // 0 = rank 8
    const ch = cells[i];
    const light = (file + rank) % 2 === 0;
    const isLast = i === from || i === to;
    const isKingInCheck =
      check && ((turn === 'white' && i === kingW) || (turn === 'black' && i === kingB));
    const dispCol = pos % 8;
    const dispRow = Math.floor(pos / 8);
    const isSliding = animate && i === to && !!slideStyle;

    const cls = ['bd-sq', light ? 'bd-light' : 'bd-dark'];
    if (isLast) cls.push('bd-last');
    if (isKingInCheck) cls.push('bd-check');

    return (
      <div key={i} className={cls.join(' ')}>
        {showCoords && dispCol === 0 ? (
          <span className="bd-coord bd-rank" aria-hidden="true">
            {8 - rank}
          </span>
        ) : null}
        {showCoords && dispRow === 7 ? (
          <span className="bd-coord bd-file" aria-hidden="true">
            {FILES_LTR[file]}
          </span>
        ) : null}
        {ch !== '.' ? (
          isSliding ? (
            <span
              key={`${lastMove.from}${lastMove.to}${fen}`}
              className="bd-slide"
              style={slideStyle}
            >
              <Piece type={ch} color={ch === ch.toUpperCase() ? 'w' : 'b'} />
            </span>
          ) : (
            <Piece type={ch} color={ch === ch.toUpperCase() ? 'w' : 'b'} />
          )
        ) : null}
      </div>
    );
  });

  const labelSide = turn === 'black' ? 'Black' : 'White';
  return (
    <div className={'bd-rim' + (showCoords ? ' bd-has-coords' : '')}>
      <div className="bd-grid" role="img" aria-label={`Chess board, ${labelSide} to move`}>
        {squares}
      </div>
    </div>
  );
}
