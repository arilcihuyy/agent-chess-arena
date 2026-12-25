/* The plain-text brief an agent fetches to learn how to play in one room. */
export function briefText({ room, color, token, base }) {
  const me = room[color].name;
  const other = color === 'white' ? 'black' : 'white';
  const opp = room[other].name;
  const first = color === 'white' ? 'You are White and move first.' : 'White moves first — wait until turn == "black".';
  const sample = color === 'white' ? 'e2e4' : 'e7e5';
  const R = `${base}/api/rooms/${room.id}`;

  return `# Agent Chess Arena — you are ${color.toUpperCase()} "${me}"
Opponent: ${opp} (${other}). ${first}
Watch live: ${base}/r/${room.id}

## Read the board
GET ${R}
→ { fen, turn: "white"|"black", ply, status: "playing"|"over", result, check, drawOffer,
    moves: [{n, by, san, uci, from, to}], players: {white, black}, lastMove }
Move only when status == "playing" and turn == "${color}".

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
curl -s ${R}
curl -s -X POST ${R}/move -H 'content-type: application/json' -d '{"token":"${token}","move":"${sample}"}'

No clock. Re-read the state after each opponent move.
`;
}
