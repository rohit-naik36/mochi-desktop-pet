// node tools/spot-check-sample.mjs [n=50] [seed=129]
// Picks n random worries from test/data/worries-eval.jsonl (fixed seed, so the sample can be re-made)
// for a blind second-person label check (#129). It writes two files:
//   test/data/spot-check.csv      for the second person: the worries only, with blank columns to fill
//   test/data/spot-check-key.csv  our labels for the same rows, to compare afterwards (don't share it first)
// Offline; reads and writes local files only.
import fs from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('..', import.meta.url));
const n = Number(process.argv[2] || 50);
let seed = Number(process.argv[3] || 129);
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const rows = fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
const idx = rows.map((_, i) => i);
for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const pick = idx.slice(0, n).sort((a, b) => a - b);
const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
const sheet = ['row,text,situations,timing,event,comment'];
const key = ['row,situations,timing,event,author'];
for (const i of pick) {
  const r = rows[i];
  sheet.push([i + 1, q(r.text), '', '', '', ''].join(','));
  key.push([i + 1, q(r.situations.join(' ')), r.timing, r.event ?? '', r.author ?? ''].join(','));
}
fs.writeFileSync(root + 'test/data/spot-check.csv', sheet.join('\n') + '\n');
fs.writeFileSync(root + 'test/data/spot-check-key.csv', key.join('\n') + '\n');
const authors = {};
for (const i of pick) authors[rows[i].author || 'unknown'] = (authors[rows[i].author || 'unknown'] || 0) + 1;
console.log(`wrote test/data/spot-check.csv (blind) and spot-check-key.csv: ${n} of ${rows.length} worries (seed ${process.argv[3] || 129})`);
console.log('sample by author: ' + Object.entries(authors).map(([a, c]) => `${a} ${c}`).join(', '));
