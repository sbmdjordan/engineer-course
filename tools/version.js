// The offline copy on the phone only updates when VERSION in sw.js changes.
// VERSION is a fingerprint of every saved file, so it changes whenever any of them does.
//   node tools/version.js         → writes the right VERSION into sw.js
//   node tools/version.js --check → exits 1 if sw.js is out of date (used by the unit tests)
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const swPath = path.join(ROOT, 'sw.js');

function expected() {
  const sw = fs.readFileSync(swPath, 'utf8');
  const list = sw.match(/const FILES = \[([\s\S]*?)\];/);
  if (!list) throw new Error('FILES list not found in sw.js');
  const files = [...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
  const hash = crypto.createHash('sha256');
  for (const f of files) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) throw new Error(`sw.js lists ${f} but it does not exist`);
    hash.update(f).update(fs.readFileSync(p));
  }
  // sw.js itself, minus its VERSION line
  hash.update(sw.replace(/const VERSION = '[^']*';/, ''));
  return { sw, version: 'ec-' + hash.digest('hex').slice(0, 10) };
}

function current(sw) { return (sw.match(/const VERSION = '([^']*)';/) || [])[1]; }

const { sw, version } = expected();
if (process.argv.includes('--check')) {
  if (current(sw) !== version) {
    console.error(`sw.js VERSION is ${current(sw)}, should be ${version}. Run: node tools/version.js`);
    process.exit(1);
  }
  console.log('offline version up to date');
} else {
  fs.writeFileSync(swPath, sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
  console.log(`VERSION set to ${version}`);
}
