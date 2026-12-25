'use client';

import { PIECE_PATHS } from './PiecePath';

export default function Piece({ type, color, className = '' }) {
  const d = PIECE_PATHS[String(type || 'p').toUpperCase()] || PIECE_PATHS.P;
  const fill = color === 'w' ? 'var(--piece-w)' : 'var(--piece-b)';
  const stroke = color === 'w' ? 'var(--piece-w-line)' : 'var(--piece-b-line)';
  return (
    <svg className={'piece ' + className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d={d} fill={fill} stroke={stroke} strokeWidth="4.4" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
