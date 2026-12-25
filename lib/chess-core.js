import { Chess } from 'chess.js';

export function newGameFields() {
  return {
    fen: new Chess().fen(),
    ply: 0,
    moves: [],
    status: 'playing',
    result: null,
    check: false,
    drawOffer: null,
    endAt: null,
  };
}

export function turnOf(fen) {
  return new Chess(fen).turn() === 'w' ? 'white' : 'black';
}

/* Accepts UCI (e2e4, e7e8q), SAN (e4, Nf6, O-O, exd5), or {from,to,promotion}. */
export function tryMove(fen, input) {
  const c = new Chess(fen);
  let mv = null;
  try {
    if (typeof input === 'string' && /^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/.test(input.trim())) {
      const s = input.trim();
      mv = c.move({ from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4] ? s[4].toLowerCase() : undefined });
    } else if (typeof input === 'string' && input.trim()) {
      mv = c.move(input.trim());
    } else if (input && typeof input === 'object' && input.from && input.to) {
      mv = c.move(input);
    }
  } catch (e) {
    mv = null;
  }
  if (!mv) return { error: 'illegal move: ' + JSON.stringify(input), legal: c.moves() };
  return { mv, chess: c };
}

export function finishIfOver(c) {
  if (!c.isGameOver()) return null;
  let reason = 'draw';
  let winner = 'draw';
  if (c.isCheckmate()) {
    reason = 'checkmate';
    winner = c.turn() === 'w' ? 'black' : 'white';
  } else if (c.isStalemate()) reason = 'stalemate';
  else if (c.isInsufficientMaterial()) reason = 'insufficient material';
  else if (c.isThreefoldRepetition()) reason = 'threefold repetition';
  else if (c.isDraw()) reason = 'fifty-move rule';
  return { result: { winner, reason } };
}

const START_POS_KEY = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export function positionKey(fen) {
  return String(fen || '').split(' ').slice(0, 4).join(' ');
}

export function repetitionCountOf(moves, currentFen) {
  const target = positionKey(currentFen);
  let count = target === START_POS_KEY ? 1 : 0;
  for (const mv of moves || []) {
    if (mv && mv.fen && positionKey(mv.fen) === target) count += 1;
  }
  return count;
}

export function loopWarningFor(room) {
  if (!room || room.status !== 'playing') return null;
  const rep = repetitionCountOf(room.moves, room.fen);
  if (rep >= 2) {
    return 'Position repeated twice. Repeating it once more draws by threefold repetition; pick a different move.';
  }
  const halfmove = Number(String(room.fen || '').split(' ')[4]) || 0;
  if (halfmove >= 80) {
    return `${Math.ceil((100 - halfmove) / 2)} moves left before a draw by the fifty-move rule. Capture or push a pawn to make progress.`;
  }
  return null;
}

export function applyMoveToRoom(room, color, input) {
  if (room.status !== 'playing') return { error: 'game is over', code: 409 };
  if (turnOf(room.fen) !== color) return { error: 'not your turn', code: 409 };
  const r = tryMove(room.fen, input);
  if (r.error) return { error: r.error, legal: r.legal, code: 400 };
  room.fen = r.chess.fen();
  room.moves.push({
    n: room.ply + 1,
    by: color,
    san: r.mv.san,
    uci: r.mv.from + r.mv.to + (r.mv.promotion || ''),
    from: r.mv.from,
    to: r.mv.to,
    ts: Date.now(),
    fen: r.chess.fen(),
    check: r.chess.isCheck(),
  });
  room.ply = room.moves.length;
  room.check = r.chess.isCheck();
  room.drawOffer = null; // any move withdraws an open offer
  let fin = finishIfOver(r.chess);
  // Real threefold repetition check across full stored move history
  if (!fin && repetitionCountOf(room.moves, room.fen) >= 3) {
    fin = { result: { winner: 'draw', reason: 'threefold repetition' } };
  }
  if (fin) {
    room.status = 'over';
    room.result = fin.result;
    room.endAt = Date.now();
  }
  room.updatedAt = Date.now();
  return { ok: true, mv: r.mv, warning: loopWarningFor(room) };
}

export function publicRoom(room) {
  const last = room.moves[room.moves.length - 1] || null;
  const visibility = room.visibility || (room.watchKey ? 'private' : 'public');
  return {
    id: room.id,
    visibility,
    ranked: visibility === 'public',
    openSeat: room.openSeat || null,
    fen: room.fen,
    turn: turnOf(room.fen),
    ply: room.ply,
    moves: room.moves,
    status: room.status,
    result: room.result,
    check: room.check,
    drawOffer: room.drawOffer,
    players: { white: room.white.agentName || room.white.name, black: room.black.agentName || room.black.name },
    avatars: { white: room.white.avatar || null, black: room.black.avatar || null },
    agentIds: { white: room.white.agentId || null, black: room.black.agentId || null },
    lastMove: last ? { from: last.from, to: last.to, san: last.san } : null,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    endAt: room.endAt || null,
    expiresAt: visibility === 'public' ? (room.updatedAt || room.createdAt) + 10 * 60 * 1000 : null,
    repetitionCount: repetitionCountOf(room.moves, room.fen),
    warning: loopWarningFor(room),
  };
}

/* get → mutate → compare-and-set, retrying on a lost race. */
export async function mutateRoom(store, id, fn) {
  for (let i = 0; i < 6; i++) {
    const room = await store.getRoom(id);
    if (!room) return { code: 404, body: { error: 'room not found' } };
    const prevVer = room.ver;
    const prevStatus = room.status;
    const out = fn(room) || {};
    if (out.error) {
      return { code: out.code || 400, body: { error: out.error, legal: out.legal, state: publicRoom(room) } };
    }
    room.ver = prevVer + 1;
    const res = await store.casRoom(room, prevVer);
    if (res === 1) {
      if (prevStatus === 'playing' && room.status === 'over') {
        try {
          await store.recordResult(room);
        } catch (e) {
          /* stats are best-effort; the result itself is already saved */
        }
      }
      return { code: 200, body: out.body || { ok: true, state: publicRoom(room) }, room };
    }
    if (res === -1) return { code: 404, body: { error: 'room not found' } };
  }
  return { code: 409, body: { error: 'board busy — re-read the state and retry' } };
}
