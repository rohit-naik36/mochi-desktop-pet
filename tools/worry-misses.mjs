// node tools/worry-misses.mjs [out.csv]   (#130)
// Runs smart matching on every worry in test/data/worries-eval.jsonl, the same way the app does
// (worry.js -> worry-bank.js with the ranking from worry-embed.js), and writes every miss to a CSV:
// worry, expected and picked situation, top-3 classifier scores, the lead of #1 over #2, which
// stage decided, whether the worry has an obvious situation word, and its cause (checked by hand).
// A miss is a worry whose picked situation (smoke buddy) is not one of its labels; the situation
// pick does not depend on the buddy, only the line does. Prints a summary, including the score
// split by keyword vs no-keyword worries. Offline; nothing is sent anywhere.
//   SMART='{"margin":0.05}'  try other settings (as in worry-eval.mjs)
//   SPLIT=tune|score         only the even (tune) or odd (score) rows, to try fixes without overfitting
//   GOOD_NEWS_LEAD, SENSITIVE_LEAD   try a changed guard (tools/try-bank-fix.cjs); src/ is untouched
import fs from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
require('../src/worry-bank-data.js');
const Embed = require('../src/worry-embed.js');
const Rules = require('./try-bank-fix.cjs')(); // src/worry-bank.js, or a #130 experiment copy
const Worry = require('../src/worry.js');
const cfg = JSON.parse(fs.readFileSync(root + 'src/ai-models.json', 'utf8'));
if (process.env.SMART) Object.assign(Rules.SMART, JSON.parse(process.env.SMART));
const out = process.argv[2] || root + 'docs/ml/misses.csv';
const data = globalThis.WorryBankData;

let rows = fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter((l) => l.trim())
  .map((l, i) => ({ ...JSON.parse(l), line: i + 1 }));
if (process.env.SPLIT === 'tune') rows = rows.filter((r) => r.line % 2 === 0);
if (process.env.SPLIT === 'score') rows = rows.filter((r) => r.line % 2 === 1);

const smart = Embed.create({ modelPath: root + `models/${cfg.embedder.id}.gguf`, modelId: cfg.embedder.id, vectorFiles: [root + 'models/worry-vectors.bin'], data });
await smart.warm('smoke');

// Same order of checks as smartSituation() in worry-bank.js, to name the stage that decided.
const SENSITIVE = { grief: Number(process.env.SENSITIVE_LEAD || 0.15), job_loss: Number(process.env.SENSITIVE_LEAD || 0.15), good_news: process.env.GOOD_NEWS_LEAD ? Number(process.env.GOOD_NEWS_LEAD) : Infinity };
function stage(ranked, text, r) {
  if (!r.smart) return 'rules_fallback';
  const list = ranked.situations;
  const named = Rules.namedSituation(text);
  if (named && (named === 'good_news' || list.slice(0, Rules.SMART.trustNamed).some((x) => x.s === named)) && r.bank === named) return 'named_word';
  const [a, b] = list;
  const lead = b ? a.score - b.score : Infinity;
  if (r.bank === 'general' && a.s === 'general') return 'classifier_general';
  if (lead >= Math.max(Rules.SMART.margin, SENSITIVE[a.s] || 0) && r.bank === a.s) return 'classifier';
  return 'other';
}

// The cause of each miss, checked by hand (see docs/ml/error-analysis.md for what each one means),
// keyed by the worry's text so it survives reordering. A miss with no entry is listed as UNCHECKED.
const CAUSES = JSON.parse(fs.readFileSync(root + 'docs/ml/miss-causes.json', 'utf8'));

const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
const csv = ['line,author,text,expected,picked,stage,top1,score1,top2,score2,top3,score3,lead,keyword,cause'];
const tally = { all: [0, 0], kw: [0, 0], nokw: [0, 0] };
let generalN = 0;
// What-if checks for the two guards in worry-bank.js that #130 found costly (simulated, no code change):
// good news is never guessed; grief and job_loss need a 0.15 lead.
const T = [0.1, 0.2, 0.3], L = [0.05, 0.1];
const sim = { gn: Object.fromEntries(T.map((t) => [t, { gain: 0, harm: 0 }])), sens: Object.fromEntries(L.map((t) => [t, { gain: 0, harm: 0 }])) };
const byStage = {}, byCause = {}, bySit = {};
for (const r of rows) {
  const ranked = await smart.match(r.text, 'smoke');
  const res = Worry.respond(r.text, '', 'en', null, 'smoke', { ranked });
  if (!res.bank) continue; // crisis/other-script worries never reach the bank
  const top = ranked.situations.slice(0, 3);
  const m = { picked: res.bank, stage: stage(ranked, r.text, res), lead: top[1] ? top[0].score - top[1].score : 1, second: top[1]?.s };
  const named = Rules.namedSituation(r.text);
  const kw = !!named && r.situations.includes(named);
  const right = r.situations.includes(m.picked);
  if (m.picked === 'general') generalN++;
  const t1 = top[0]?.s;
  if (t1 === 'good_news') for (const t of T) if (m.lead >= t && m.picked !== 'good_news') { if (r.situations.includes('good_news')) sim.gn[t].gain += !right; else sim.gn[t].harm++; }
  if (t1 === 'grief' || t1 === 'job_loss') for (const t of L) if (m.lead >= t && m.lead < 0.15 && m.picked !== t1) { if (r.situations.includes(t1)) sim.sens[t].gain += !right; else sim.sens[t].harm++; }
  for (const k of ['all', kw ? 'kw' : 'nokw']) { tally[k][0] += right; tally[k][1]++; }
  if (right) continue;
  const cause = CAUSES[r.text] || 'UNCHECKED';
  byStage[m.stage] = (byStage[m.stage] || 0) + 1;
  byCause[cause] = (byCause[cause] || 0) + 1;
  bySit[r.situations[0]] = (bySit[r.situations[0]] || 0) + 1;
  csv.push([r.line, r.author, q(r.text), q(r.situations.join(' ')), m.picked, m.stage,
    top[0]?.s, top[0]?.score, top[1]?.s, top[1]?.score, top[2]?.s, top[2]?.score, m.lead.toFixed(3), kw ? 'yes' : 'no', cause].join(','));
}
fs.mkdirSync(root + 'docs/ml', { recursive: true });
fs.writeFileSync(out, csv.join('\n') + '\n');

const pct = ([a, n]) => `${a}/${n} (${n ? ((100 * a) / n).toFixed(1) : 0}%)`;
const sorted = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
console.log(`Worries: ${tally.all[1]}${process.env.SPLIT ? ` (${process.env.SPLIT} half)` : ''}. Misses: ${csv.length - 1} -> ${out}`);
console.log(`Right situation (smoke, one pick each): all ${pct(tally.all)} · with an obvious keyword ${pct(tally.kw)} · without ${pct(tally.nokw)}`);
console.log(`Picked general: ${generalN}/${tally.all[1]} (${((100 * generalN) / tally.all[1]).toFixed(1)}%) · wrong specific situation: ${tally.all[1] - tally.all[0] - csv.slice(1).filter((l) => l.split(',')[4] === 'general').length}`);
console.log('\nWhat if good news could be guessed when the classifier leads by t? (gain = misses fixed, harm = good-news reply to a worry that is not good news)');
for (const t of T) console.log(`  t=${t}: +${sim.gn[t].gain} fixed, ${sim.gn[t].harm} harmed`);
console.log('What if grief/job_loss needed a lead of t instead of 0.15? (harm = grief or job-loss reply to a worry that is neither)');
for (const t of L) console.log(`  t=${t}: +${sim.sens[t].gain} fixed, ${sim.sens[t].harm} harmed`);
console.log('\nMisses by deciding stage:'); for (const [k, v] of sorted(byStage)) console.log(`  ${v}  ${k}`);
console.log('\nMisses by cause (checked by hand):'); for (const [k, v] of sorted(byCause)) console.log(`  ${v}  ${k}`);
console.log('\nMisses by expected (first) situation:'); for (const [k, v] of sorted(bySit)) console.log(`  ${v}  ${k}`);
await smart.unload();
