import fs from 'node:fs';
import path from 'node:path';

const DIST = process.argv[2] || 'dist';
const BANNED = [
  /\bNONE\b/,
  /\bN\/A\b/,
  /\bNO PUBLIC RECORD\b/,
  /\bNOT FOUND\b/,
  /\bNOT COLLECTED\b/,
  /\bNOT[ _]AUTHORIZED\b/,
];
const REMOVED_HEADINGS = [
  'VERIFICATION GATE',
  'FAIL-CLOSED CHECK',
  'INSTITUTIONAL CONTROL GATE',
  'LENS ACCEPTANCE CHECK',
  'V6 ACCEPTANCE GATE',
  'ACCEPTANCE GATE',
];

function walk(dir) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(js|mjs|cjs|css|html|json)$/.test(e.name)) out.push(p);
  }
  return out;
}

let bannedHits = [];
let headingHits = [];
for (const file of walk(DIST)) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const re of BANNED) {
    const m = txt.match(re);
    if (m) bannedHits.push({ file, pattern: String(re), sample: m[0] });
  }
  for (const h of REMOVED_HEADINGS) {
    if (txt.toUpperCase().includes(h)) headingHits.push({ file, heading: h });
  }
}

console.log(JSON.stringify({ bannedHits, headingHits }, null, 2));
if (bannedHits.length || headingHits.length) process.exit(1);
console.log('PASS: zero banned labels and zero removed headings in dist/');
