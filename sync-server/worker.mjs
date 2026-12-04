// Sync server: one store per sync code. The code (80 random bits) is the only key.
// Each store is a Durable Object: always up to date, handles one request at a time,
// and merges what a device sends with what it already holds, so two devices can never
// overwrite each other. Progress holds no personal data.
const CODE = /^[0-9A-HJKMNP-TV-Z]{16}$/; // Crockford base32, 16 chars
const MAX_BYTES = 500_000; // progress plus up to 500 log entries (code capped at 400 characters each)
const KEEP_MS = 400 * 24 * 60 * 60 * 1000; // a store unused for ~13 months deletes itself

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export function isProgress(s) {
  return isObj(s) && ['lessons', 'cards', 'roles'].every((k) => isObj(s[k])) && (s.log === undefined || isObj(s.log));
}

// Same rules as the app's sync.js (unit tests check they agree).
const LOG_DAYS = 14, LOG_MAX = 500;
export function trimLog(log) {
  const ids = Object.keys(log || {}).filter((id) => log[id] && typeof log[id].t === 'number');
  if (!ids.length) return {};
  const newest = Math.max(...ids.map((id) => log[id].t));
  const keep = ids.filter((id) => log[id].t >= newest - LOG_DAYS * 864e5)
    .sort((x, y) => (log[y].t - log[x].t) || (x < y ? 1 : x > y ? -1 : 0))
    .slice(0, LOG_MAX);
  const out = {};
  for (const id of keep) out[id] = log[id];
  return out;
}

// Newest change per item wins; the activity log is combined, then trimmed.
export function merge(a, b) {
  const out = { lessons: {}, cards: {}, roles: {}, log: {} };
  for (const part of ['lessons', 'cards', 'roles', 'log']) {
    const A = (a && a[part]) || {}, B = (b && b[part]) || {};
    for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const x = A[id], y = B[id];
      if (!x) out[part][id] = y;
      else if (!y) out[part][id] = x;
      else if ((y.t || 0) !== (x.t || 0)) out[part][id] = (y.t || 0) > (x.t || 0) ? y : x;
      else out[part][id] = JSON.stringify(y) > JSON.stringify(x) ? y : x;
    }
  }
  out.log = trimLog(out.log);
  return out;
}

function corsFor(req) {
  const origin = req.headers.get('Origin') || '';
  const ok = origin === 'https://sbmdjordan.github.io' || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : 'https://sbmdjordan.github.io',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function reply(body, status, cors) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export class Progress {
  constructor(ctx) { this.ctx = ctx; }

  async fetch(req) {
    if (req.method === 'GET') {
      return new Response(JSON.stringify((await this.ctx.storage.get('p')) || null));
    }
    const incoming = await req.json();
    const merged = merge(await this.ctx.storage.get('p'), incoming);
    await this.ctx.storage.put('p', merged);
    await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    return new Response(JSON.stringify(merged));
  }

  async alarm() { await this.ctx.storage.deleteAll(); }
}

export default {
  async fetch(req, env) {
    const cors = corsFor(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/sync\/([^/]+)$/);
    if (!m || !CODE.test(m[1])) return reply({ error: 'not found' }, 404, cors);
    if (req.method !== 'GET' && req.method !== 'PUT') return reply({ error: 'method not allowed' }, 405, cors);

    if (env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: req.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!success) return reply({ error: 'too many requests' }, 429, cors);
    }

    const store = env.PROGRESS.get(env.PROGRESS.idFromName(m[1]));
    if (req.method === 'GET') {
      const res = await store.fetch('https://store/', { method: 'GET' });
      return reply(await res.text(), 200, cors);
    }

    const body = await req.text();
    if (body.length > MAX_BYTES) return reply({ error: 'too big' }, 413, cors);
    let data;
    try { data = JSON.parse(body); } catch (e) { return reply({ error: 'not JSON' }, 400, cors); }
    if (!isProgress(data)) return reply({ error: 'not progress' }, 400, cors);
    const res = await store.fetch('https://store/', { method: 'PUT', body: JSON.stringify(data) });
    return reply(await res.text(), 200, cors);
  },
};
