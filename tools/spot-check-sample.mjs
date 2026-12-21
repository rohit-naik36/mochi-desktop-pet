// node tools/spot-check-sample.mjs [n=50] [seed=129]
// Picks n random worries from test/data/worries-eval.jsonl (fixed seed, so the sample can be re-made)
// and writes test/data/spot-check.csv for a second person to label without seeing our labels first.
// They fill `their_situations` (and timing/event if they disagree); `ours_*` columns are at the end
// so they can compare afterwards. Offline; reads and writes local files only.
import fs from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('..', import.meta.url));
const n = Number(process.argv[2] || 50);
let seed = Number(process.argv[3] || 129);
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const rows = fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
const idx = rows.map((_, i) => i);
for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
const out = ['row,text,their_situations,their_timing,their_event,comment,ours_situations,ours_timing,ours_event'];
for (const i of idx.slice(0, n).sort((a, b) => a - b)) {
  const r = rows[i];
  out.push([i + 1, q(r.text), '', '', '', '', q(r.situations.join(' ')), r.timing, r.event ?? ''].join(','));
}
fs.writeFileSync(root + 'test/data/spot-check.csv', out.join('\n') + '\n');
console.log(`wrote test/data/spot-check.csv: ${n} of ${rows.length} worries (seed ${process.argv[3] || 129})`);
