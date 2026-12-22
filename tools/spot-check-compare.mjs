// node tools/spot-check-compare.mjs [filled.csv]
// Compares the second person's spot-check labels (test/data/spot-check-filled.csv) with ours
// (test/data/spot-check-key.csv) and prints agreement plus a markdown table of every disagreement
// for test/data/README.md. A situation match means the two lists share their first label, or
// one person's first label is anywhere in the other's list.
import fs from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('..', import.meta.url));
const filled = process.argv[2] || root + 'test/data/spot-check-filled.csv';
// Minimal CSV parser (quotes, doubled quotes, commas inside quotes).
function csv(text) {
  const out = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some((x) => x !== '')) out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const [head, ...rest] = out;
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}
const theirs = csv(fs.readFileSync(filled, 'utf8'));
const ours = new Map(csv(fs.readFileSync(root + 'test/data/spot-check-key.csv', 'utf8')).map((r) => [r.row, r]));
const rows = fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
const list = (s) => s.split(/[\s,]+/).filter(Boolean);
let first = 0, overlap = 0, exact = 0, timing = 0, event = 0;
const dis = [];
for (const t of theirs) {
  const o = ours.get(t.row);
  if (!o) { console.error('row not in key: ' + t.row); continue; }
  const a = list(o.situations), b = list(t.situations);
  const sameFirst = a[0] === b[0];
  const ov = sameFirst || b.includes(a[0]) || a.includes(b[0]);
  const same = a.length === b.length && a.every((x) => b.includes(x));
  if (sameFirst) first++;
  if (ov) overlap++;
  if (same) exact++;
  if (o.timing === t.timing) timing++;
  if ((o.event || '') === (t.event || '')) event++;
  const notes = [];
  if (!same) notes.push(`situations: ours \`${a.join(' ')}\`, theirs \`${b.join(' ')}\``);
  if (o.timing !== t.timing) notes.push(`timing: ours \`${o.timing}\`, theirs \`${t.timing}\``);
  if ((o.event || '') !== (t.event || '')) notes.push(`event: ours \`${o.event || '-'}\`, theirs \`${t.event || '-'}\``);
  if (notes.length) dis.push({ row: t.row, text: rows[t.row - 1].text, notes, ov, author: o.author, comment: t.comment });
}
const n = theirs.length;
const p = (x) => `${x}/${n} (${Math.round((100 * x) / n)}%)`;
console.log(`Rows compared: ${n}`);
console.log(`Same first situation: ${p(first)} · first label shared either way: ${p(overlap)} · identical situation lists: ${p(exact)}`);
console.log(`Same timing: ${p(timing)} · same event: ${p(event)}\n`);
console.log('| row | worry | difference | their comment |\n|---|---|---|---|');
for (const d of dis) console.log(`| ${d.row} | ${d.text.replace(/\|/g, '/')} | ${d.notes.join('; ')}${d.ov ? '' : ' **(no shared first label)**'} | ${(d.comment || '').replace(/\|/g, '/')} |`);
