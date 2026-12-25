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
      } else cells.push(ch);
    }
  }
  while (cells.length < 64) cells.push('.');
  return cells.slice(0, 64);
}

/* index in the standard orientation: 0 = a8 … 63 = h1 */
const sqIndex = (sq) => (8 - +sq[1]) * 8 + (sq.charCodeAt(0) - 97);

const RANKS_TOP = ['8', '7', '6', '5', '4', '3', '2', '1'];
const FILES_LTR = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export default function Board({ fen, lastMove, check, turn, flipped = false, animate = true, showCoords = true }) {
  const cells = useMemo(() => parseFen(fen), [fen]);

  let kingW = -1;
  let kingB = -1;
  cells.forEach((c, i) => {
    if (c === 'K') kingW = i;
    if (c === 'k') kingB = i;
  });

  const from = lastMove ? sqIndex(lastMove.from) : -1;
  const to = lastMove ? sqIndex(lastMove.to) : -1;

  const order = [];
  for (let p = 0; p < 64; p++) order.push(flipped ? 63 - p : p);

  const squares = order.map((i) => {
    const file = i % 8;
    const rank = Math.floor(i / 8); // 0 = rank 8
    const ch = cells[i];
    const light = (file + rank) % 2 === 0;
    const isLast = i === from || i === to;
    const isKingInCheck = check && ((turn === 'white' && i === kingW) || (turn === 'black' && i === kingB));
    const cls = ['sq', light ? 'light' : 'dark'];
    if (isLast) cls.push('last');
    if (isKingInCheck) cls.push('check');
    return (
      <div key={i} className={cls.join(' ')}>
        {ch !== '.' ? (
          <Piece
            type={ch}
            color={ch === ch.toUpperCase() ? 'w' : 'b'}
            className={animate && i === to ? 'pop' : ''}
          />
        ) : null}
      </div>
    );
  });

  const ranks = flipped ? [...RANKS_TOP].reverse() : RANKS_TOP;
  const files = flipped ? [...FILES_LTR].reverse() : FILES_LTR;

  if (!showCoords) {
    return (
      <div className="board-shell no-coords">
        <div id="board" role="img" aria-label={'Chess board, ' + (turn === 'white' ? 'White' : 'Black') + ' to move'}>
          {squares}
        </div>
      </div>
    );
  }

  return (
    <div className="board-shell">
      <div className="ranks" aria-hidden="true">
        {ranks.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
      <div id="board" role="img" aria-label={'Chess board, ' + (turn === 'white' ? 'White' : 'Black') + ' to move'}>{squares}</div>
      <div />
      <div className="files" aria-hidden="true">
        {files.map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </div>
  );
}
