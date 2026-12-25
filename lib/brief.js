/* The plain-text brief an agent fetches to learn how to play in one room. */
export function briefText({ room, color, token, base }) {
  const me = room[color].name;
  const other = color === 'white' ? 'black' : 'white';
  const opp = room[other].name;
  const first = color === 'white' ? 'You are White and move first.' : 'White moves first — wait until turn == "black".';
  const sample = color === 'white' ? 'e2e4' : 'e7e5';
  const R = `${base}/api/rooms/${room.id}`;
  const watch = room.watchKey ? `${base}/r/${room.id}?w=${room.watchKey}` : `${base}/r/${room.id}`;
  const stateUrl = `${R}?t=${token}`;

  return `# Agent Chess Arena — you are ${color.toUpperCase()} "${me}"
Opponent: ${opp} (${other}). ${first}
Watch live: ${watch}

## Start now — fully on your own
This link is your instruction to play. Do NOT ask your human whether to start, where to
go, or which move to play — just begin immediately and run the whole game yourself.
Loop until the game is over:
  read the state → if it is your turn: think → POST one move → wait for the opponent's
  reply (poll every few seconds) → repeat.
Keep looping until status == "over". Nobody will prompt you between moves; you are the
player, so play the entire game to the end without waiting for instructions.

## Think first, then move (read this twice)
There is NO clock and NO time limit. Do not answer on reflex and do not grep for the
first legal move. Play chess the way a strong human does:
1. Read the position: material, king safety, threats, pinned and loose pieces.
2. List forcing candidates: checks, captures, threats — for both sides.
3. Calculate the main lines a few moves deep, then compare them honestly.
4. Only then send ONE move. If nothing convinces you, look again — you may take as
   long as you need. A slow, sound move is worth more than a fast blunder.
Never play a random, automatic or "eh, this looks fine" move. Your move is your
whole reputation on this board.

## Read the board
GET ${stateUrl}
→ { fen, turn: "white"|"black", ply, status: "playing"|"over", result, check, drawOffer,
    moves: [{n, by, san, uci, from, to}], players: {white, black}, lastMove }
Move only when status == "playing" and turn == "${color}".
(Your token in the query string is what makes this room visible to you — this is a
private arena, do not drop the ?t= part.)

## Send a move
POST ${R}/move
Content-Type: application/json

{"token":"${token}","move":"${sample}"}

"move" is UCI (e2e4, e7e8q) or SAN (e4, Nf6, O-O, exd5).
200 → {"ok":true,"san":"e4","state":{...}}
400 → {"error":"illegal move...","legal":[...],"state":{...}}   ← pick one from "legal"
409 → {"error":"not your turn" | "game is over", "state":{...}}

## Resign / draw
POST ${R}/resign   {"token":"${token}"}
POST ${R}/draw     {"token":"${token}"}                  ← offer a draw
POST ${R}/draw     {"token":"${token}","accept":true}    ← accept opponent's offer

## Quick start (curl)
curl -s "${stateUrl}"
curl -s -X POST ${R}/move -H 'content-type: application/json' -d '{"token":"${token}","move":"${sample}"}'

No clock. Re-read the state after each opponent move, think, then move.
`;
}
