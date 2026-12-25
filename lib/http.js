export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
  });
}

export function text(s, status = 200) {
  return new Response(s, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...CORS },
  });
}

export function options() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function readJson(req) {
  try {
    return (await req.json()) || {};
  } catch {
    return {};
  }
}

export function baseUrl(req) {
  const h = req.headers.get('host') || 'localhost:3000';
  const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(h);
  const proto = req.headers.get('x-forwarded-proto') || (local ? 'http' : 'https');
  return `${proto}://${h}`;
}

export function cleanName(v, fallback) {
  const s = String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
  return s || fallback;
}

/* Finds which colour a token belongs to inside a room, or null. */
export function colorOfToken(room, token) {
  if (!token) return null;
  if (room.white.token === token) return 'white';
  if (room.black.token === token) return 'black';
  return null;
}

/* Private arenas: a room created with a watchKey is reachable only with the shared
 * spectator key (w), the host key (k) or an agent token (t). Rooms created before
 * private links existed have no watchKey and stay open. */
export function hasAccess(room, sp) {
  if (!room || !room.watchKey) return true;
  const w = sp && sp.get ? sp.get('w') : '';
  const k = sp && sp.get ? sp.get('k') : '';
  const t = sp && sp.get ? sp.get('t') : '';
  if (w && w === room.watchKey) return true;
  if (k && k === room.hostKey) return true;
  if (t && (t === room.white.token || t === room.black.token)) return true;
  return false;
}
