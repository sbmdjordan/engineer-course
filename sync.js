'use strict';
// Keeps progress the same on every device that uses the same sync code.
// Each record carries t (when it last changed). Merging keeps the newer record per item,
// so changes made offline on two devices both survive.
const Sync = (() => {
  const URL_BASE = 'https://engineer-course-sync.sbmdjordan.workers.dev/sync/';
  const CODE_KEY = 'ec_sync_code';
  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

  function merge(a, b) {
    const out = { lessons: {}, cards: {}, roles: {} };
    for (const part of ['lessons', 'cards', 'roles']) {
      const A = (a && a[part]) || {}, B = (b && b[part]) || {};
      for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
        const x = A[id], y = B[id];
        if (!x) out[part][id] = y;
        else if (!y) out[part][id] = x;
        else if ((y.t || 0) !== (x.t || 0)) out[part][id] = (y.t || 0) > (x.t || 0) ? y : x;
        else out[part][id] = JSON.stringify(y) > JSON.stringify(x) ? y : x; // same moment: pick the same one on every device
      }
    }
    return out;
  }

  function newCode() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => ALPHABET[b & 31]).join('');
  }

  // Forgiving input: lower case, spaces, dashes, and O/I/L typed for 0/1 all work.
  function cleanCode(s) {
    const c = String(s).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    return /^[0-9A-HJKMNP-TV-Z]{16}$/.test(c) ? c : null;
  }

  const pretty = (c) => c.match(/.{4}/g).join('-');

  function getCode() { try { return localStorage.getItem(CODE_KEY); } catch (e) { return null; } }
  function setCode(c) { try { c ? localStorage.setItem(CODE_KEY, c) : localStorage.removeItem(CODE_KEY); } catch (e) { /* ignore */ } }

  async function request(code, method, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(URL_BASE + code, {
        method, signal: ctrl.signal, cache: 'no-store',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) throw new Error('sync ' + res.status);
      return res.json();
    } finally { clearTimeout(timer); }
  }

  // Pull, merge, push. Returns the merged progress.
  async function run(local, code) {
    const remote = await request(code, 'GET');
    const merged = remote ? merge(local, remote) : local;
    if (JSON.stringify(merged) !== JSON.stringify(remote)) await request(code, 'PUT', merged);
    return merged;
  }

  return { URL_BASE, merge, newCode, cleanCode, pretty, getCode, setCode, run, request };
})();

if (typeof module !== 'undefined') module.exports = Sync;
