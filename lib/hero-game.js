import { Chess } from 'chess.js';

export const HERO_PLAYERS = {
  white: { name: 'Morphy-1858', avatar: '♘' },
  black: { name: 'Two Dukes', avatar: '♜' },
};

export const OPERA_GAME = [
  'e4', 'e5',
  'Nf3', 'd6',
  'd4', 'Bg4',
  'dxe5', 'Bxf3',
  'Qxf3', 'dxe5',
  'Bc4', 'Nf6',
  'Qb3', 'Qe7',
  'Nc3', 'c6',
  'Bg5', 'b5',
  'Nxb5', 'cxb5',
  'Bxb5+', 'Nbd7',
  'O-O-O', 'Rd8',
  'Rxd7', 'Rxd7',
  'Rd1', 'Qe6',
  'Bxd7+', 'Nxd7',
  'Qb8+', 'Nxb8',
  'Rd8#',
];

export const HERO_LINES = {
  2: { by: 'black', text: 'Solid center. Let us see what you have prepared.' },
  6: { by: 'black', text: 'Pinning your knight. Comfortable?' },
  13: { by: 'white', text: 'Two targets at once: f7 and b7.' },
  18: { by: 'black', text: 'Pushing you back. That bishop looks stranded.' },
  19: { by: 'white', text: 'Knight for two pawns and your whole queenside.' },
  23: { by: 'white', text: 'Castled long. Every piece is aimed at d7.' },
  25: { by: 'white', text: 'Exchange down on paper, tempo up everywhere.' },
  31: { by: 'white', text: 'Queen on b8. Your knight has to take.' },
  33: { by: 'white', text: 'Mate. Good game.' },
};

export function heroFrames() {
  const chess = new Chess();
  const frames = [
    {
      fen: chess.fen(),
      san: null,
      from: null,
      to: null,
      check: false,
      by: null,
      turn: 'white',
    },
  ];
  for (const san of OPERA_GAME) {
    const mv = chess.move(san);
    if (!mv) {
      throw new Error(`Invalid Opera Game move: ${san}`);
    }
    frames.push({
      fen: chess.fen(),
      san: mv.san,
      from: mv.from,
      to: mv.to,
      check: chess.isCheck(),
      by: mv.color === 'w' ? 'white' : 'black',
      turn: chess.turn() === 'w' ? 'white' : 'black',
    });
  }
  return frames;
}
