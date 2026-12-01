// Sync server: stores one progress copy per sync code. The code (80 random bits) is the only key,
// so knowing it is the only way to read or write that copy. Progress holds no personal data.
const CODE = /^[0-9A-HJKMNP-TV-Z]{16}$/; // Crockford base32, 16 chars
const MAX_BYTES = 200_000;
const KEEP_SECONDS = 60 * 60 * 24 * 400; // unused copies disappear after ~13 months

function isProgress(s) {
  return s && typeof s === 'object' && !Array.isArray(s) &&
    ['lessons', 'cards', 'roles'].every((k) => s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]));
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

export default {
  async fetch(req, env) {
    const cors = corsFor(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/sync\/([^/]+)$/);
    if (!m || !CODE.test(m[1])) return reply({ error: 'not found' }, 404, cors);

    if (env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: req.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!success) return reply({ error: 'too many requests' }, 429, cors);
    }

    const key = 'p:' + m[1];
    if (req.method === 'GET') {
      return reply((await env.SYNC.get(key)) || 'null', 200, cors);
    }
    if (req.method === 'PUT') {
      const body = await req.text();
      if (body.length > MAX_BYTES) return reply({ error: 'too big' }, 413, cors);
      let data;
      try { data = JSON.parse(body); } catch (e) { return reply({ error: 'not JSON' }, 400, cors); }
      if (!isProgress(data)) return reply({ error: 'not progress' }, 400, cors);
      await env.SYNC.put(key, JSON.stringify(data), { expirationTtl: KEEP_SECONDS });
      return reply({ ok: true }, 200, cors);
    }
    return reply({ error: 'method not allowed' }, 405, cors);
  },
};
