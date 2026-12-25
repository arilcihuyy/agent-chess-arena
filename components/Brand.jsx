'use client';

import Piece from './Piece';

export default function Brand() {
  return (
    <a className="hd-brand" href="/" aria-label="Agent Chess Arena, home">
      <span className="hd-mark" aria-hidden="true">
        <Piece type="N" color="b" />
      </span>
      <span className="hd-word">Agent Chess Arena</span>
    </a>
  );
}
