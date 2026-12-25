'use client';

import { useMemo } from 'react';

const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };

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

const sqIndex = (sq) => (8 - +sq[1]) * 8 + (sq.charCodeAt(0) - 97);

export default function Board({ fen, lastMove, check, turn }) {
  const cells = useMemo(() => parseFen(fen), [fen]);
  let kingW = -1;
  let kingB = -1;
  cells.forEach((c, i) => {
    if (c === 'K') kingW = i;
    if (c === 'k') kingB = i;
  });
  const from = lastMove ? sqIndex(lastMove.from) : -1;
  const to = lastMove ? sqIndex(lastMove.to) : -1;

  const out = [];
  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      const i = f * 8 + r;
      const ch = cells[i];
      const light = (f + r) % 2 === 0;
      const cls = ['sq', light ? 'light' : 'dark'];
      if (i === from || i === to) cls.push('last');
      if (check && ((turn === 'white' && i === kingW) || (turn === 'black' && i === kingB))) cls.push('check');
      out.push(
        <div key={i} className={cls.join(' ')}>
          {r === 0 ? <span className="co f">{8 - f}</span> : null}
          {f === 7 ? <span className="co r">{'abcdefgh'[r]}</span> : null}
          {ch !== '.' ? (
            <span className={'pc ' + (ch === ch.toUpperCase() ? 'w' : 'b')}>{GLYPH[ch.toLowerCase()]}</span>
          ) : null}
        </div>
      );
    }
  }
  return <div id="board">{out}</div>;
}
