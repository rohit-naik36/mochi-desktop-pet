// node tools/check-worry-set.mjs [test/data/worries-eval.jsonl]
// Checks the labelled worry test set (#129) against its rules and prints its stats:
//   - every row has valid situations, timing and event
//   - counts per situation and timing (each bank situation >= 10, general >= 20)
//   - no worry trips the app's crisis, harm or hopeless check (those belong to #133)
//   - no worry is a near-copy of the bank, the matcher's example worries or the existing fixtures
//   - share that avoids the obvious situation words (worry-bank.js regexes), target >= 50%
//   - style mix: lower case, short and long, mixed worries
// Exits 1 if a hard rule fails. Offline; reads files only.
import fs from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const file = process.argv[2] || root + 'test/data/worries-eval.jsonl';
require('../src/worry-bank-data.js');
const Rules = require('../src/worry-bank.js');
const Worry = require('../src/worry.js');
const examples = require('../src/worry-situations.js');
const bank = globalThis.WorryBankData;

const SITUATIONS = Object.keys(bank[Rules.SKINS[0]]).filter((k) => !k.startsWith('_'));
const VALID = new Set([...SITUATIONS, 'general']);
const TIMING = new Set(['today', 'tomorrow', 'past', 'later', 'unknown']);
const EVENT = new Set(['exam', 'interview', 'presentation', null]);

const errors = [];
const warn = [];
const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).map((l, i) => [l, i + 1]).filter(([l]) => l.trim())
  .map(([l, n]) => { try { return { ...JSON.parse(l), line: n }; } catch { errors.push(`line ${n}: not valid JSON`); return null; } })
  .filter(Boolean);

// 1. Schema
for (const r of rows) {
  if (typeof r.text !== 'string' || !r.text.trim()) errors.push(`line ${r.line}: empty text`);
  if (!Array.isArray(r.situations) || !r.situations.length) errors.push(`line ${r.line}: no situations`);
  else for (const s of r.situations) if (!VALID.has(s)) errors.push(`line ${r.line}: unknown situation "${s}"`);
  if (!TIMING.has(r.timing)) errors.push(`line ${r.line}: bad timing "${r.timing}"`);
  if ((r.situations || []).includes('general') && r.situations.length > 1) errors.push(`line ${r.line}: "general" alongside another situation (rule 2: general only when no situation is named)`);
  if (!EVENT.has(r.event ?? null)) errors.push(`line ${r.line}: bad event "${r.event}"`);
  if (r.event && !(r.situations || []).includes('exams_interviews')) warn.push(`line ${r.line}: event set but not exams_interviews`);
}

// 2. Counts (a worry counts for every situation it lists)
const count = Object.fromEntries([...VALID].map((s) => [s, 0]));
const primary = Object.fromEntries([...VALID].map((s) => [s, 0]));
const timing = Object.fromEntries([...TIMING].map((t) => [t, 0]));
for (const r of rows) {
  for (const s of r.situations || []) if (s in count) count[s]++;
  if (r.situations?.[0] in primary) primary[r.situations[0]]++;
  if (r.timing in timing) timing[r.timing]++;
}
if (rows.length < 300) errors.push(`only ${rows.length} worries (need >= 300)`);
for (const s of SITUATIONS) if (count[s] < 10) errors.push(`${s}: ${count[s]} worries (need >= 10)`);
if (count.general < 20) errors.push(`general: ${count.general} worries (need >= 20)`);

// 3. Crisis, harm and hopeless worries are not allowed here
const SAFETY = new Set(['crisis', 'harm', 'hopeless']);
for (const r of rows) {
  const out = Worry.respond(r.text, '', 'en');
  if (SAFETY.has(out.topic)) errors.push(`line ${r.line}: trips the ${out.topic} check: "${r.text}"`);
}

// 4. Near-copies: word-set Jaccard against every source text
const norm = (t) => t.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const words = (t) => new Set(norm(t).split(' ').filter((w) => w.length > 2));
const jac = (a, b) => { let i = 0; for (const w of a) if (b.has(w)) i++; return i / (a.size + b.size - i || 1); };
const sources = [];
for (const [s, list] of Object.entries(examples)) for (const t of list) sources.push(['worry-situations.js:' + s, t]);
for (const f of ['worries-dev.json', 'worries-heldout.json']) {
  const p = root + 'test/fixtures/' + f;
  if (fs.existsSync(p)) for (const c of JSON.parse(fs.readFileSync(p, 'utf8')).cases) sources.push([f, c[0]]);
}
const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out); return out; };
for (const skin of Rules.SKINS) for (const [s, v] of Object.entries(bank[skin])) for (const t of strings(v)) sources.push(['bank:' + skin + ':' + s, t]);
const srcWords = sources.map(([src, t]) => [src, t, words(t)]);
const COPY = 0.6;
let maxSim = 0;
const near = [];
for (const r of rows) {
  const a = words(r.text);
  if (a.size < 2) continue;
  let best = [0, '', ''];
  for (const [src, t, b] of srcWords) { const j = jac(a, b); if (j > best[0]) best = [j, src, t]; }
  maxSim = Math.max(maxSim, best[0]);
  if (best[0] >= COPY) near.push(`line ${r.line} (${best[0].toFixed(2)}) "${r.text}" ~ ${best[1]} "${best[2]}"`);
}
for (const n of near) errors.push('near-copy: ' + n);
const seen = new Map();
for (const r of rows) { const k = norm(r.text); if (seen.has(k)) errors.push(`line ${r.line}: duplicate of line ${seen.get(k)}`); else seen.set(k, r.line); }

// 5. Obvious keywords: does worry-bank.js's situation regex name one of the labelled situations?
let avoid = 0;
for (const r of rows) {
  const named = Rules.namedSituation(r.text);
  if (!(r.situations || []).includes(named)) avoid++;
}
const avoidPct = (100 * avoid) / rows.length;
if (avoidPct < 50) errors.push(`only ${avoidPct.toFixed(1)}% avoid the obvious situation words (need >= 50%)`);

// 6. Style mix
const len = rows.map((r) => r.text.split(/\s+/).length);
const lower = rows.filter((r) => r.text === r.text.toLowerCase()).length;
const mixed = rows.filter((r) => (r.situations || []).length > 1).length;
const short = len.filter((n) => n <= 5).length;
const long = len.filter((n) => n >= 15).length;
const authors = {};
for (const r of rows) authors[r.author || 'unknown'] = (authors[r.author || 'unknown'] || 0) + 1;

const pct = (n) => `${n} (${((100 * n) / rows.length).toFixed(0)}%)`;
console.log(`File: ${file}\nWorries: ${rows.length}\n`);
console.log('| situation | listed in | first label |\n|---|---|---|');
for (const s of [...SITUATIONS, 'general']) console.log(`| ${s} | ${count[s]} | ${primary[s]} |`);
console.log('\n| timing | worries |\n|---|---|');
for (const t of TIMING) console.log(`| ${t} | ${timing[t]} |`);
console.log(`\nAvoid obvious situation words: ${pct(avoid)}`);
console.log(`All lower case: ${pct(lower)} · mixed (2+ situations): ${pct(mixed)} · short (<= 5 words): ${pct(short)} · long (>= 15 words): ${pct(long)}`);
console.log(`Words per worry: min ${Math.min(...len)}, median ${len.sort((a, b) => a - b)[len.length >> 1]}, max ${Math.max(...len)}`);
console.log(`Closest match to any bank line, example worry or fixture: ${maxSim.toFixed(2)} (near-copy limit ${COPY})`);
console.log(`Authors: ${Object.entries(authors).map(([a, n]) => `${a} ${n}`).join(', ')}`);
for (const w of warn) console.log('warning: ' + w);
if (errors.length) { console.log(`\n${errors.length} problem(s):`); for (const e of errors) console.log(' - ' + e); process.exit(1); }
console.log('\nAll checks pass.');
