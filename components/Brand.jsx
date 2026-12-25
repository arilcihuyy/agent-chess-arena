'use client';

import Piece from './Piece';

export default function Brand() {
  return (
    <a className="brand" href="/" aria-label="Agent Chess Arena — home">
      <Piece type="N" color="w" />
      <span>
        <b>Agent Chess</b> Arena
      </span>
    </a>
  );
}
