// node tools/worry-eval.mjs [model.gguf] [vectors.bin] [judge.gguf judge-vectors.bin]
// Compares how Mochi picks a Feed me a worry reply from the bank, for a set of realistic worries:
//   old:   develop's worry-bank.js (situation words only)
//   rules: the fit rules (timing, event, details, general fallback)
//   smart: the rules plus smart matching (worry-embed.js)
// For each worry it checks the situation picked and whether any reply says something the worry
// rules out, and (with a judge model) how close in meaning the reply is to the worry.
// Needs the model and vectors on disk (tools/fetch-model.mjs). Prints a report; nothing is sent anywhere.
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
const OLD = process.env.OLD_BANK ? require(process.env.OLD_BANK) : null; // develop's src/worry-bank.js, if given
const [modelPath = root + `models/${cfg.embedder.id}.gguf`, vecPath = root + 'models/worry-vectors.bin', judgePath, judgeVec] = process.argv.slice(2);
const RUNS = Number(process.env.RUNS || 20);
if (process.env.SMART) Object.assign(Rules.SMART, JSON.parse(process.env.SMART)); // try other settings
const data = globalThis.WorryBankData;
const SKINS = Rules.SKINS;

const NIGHT = /\b(tomorrow|night before|pack your bag|lay out|set out your things|plan your route|early night)\b/i;
const STUDY = /\b(exams?|studying|revision|revise|flashcards|cramming)\b/i;
const AHEAD = /\b(coming up|nearly here|walk into|the big day|you'll|good luck)\b/i;
// A line about only the other kind of event ("exam or interview" is fine for either).
const only = (re, unless) => ({ test: (t) => re.test(t) && !unless.test(t) });
const INTERVIEW = only(/\b(interview|candidate|panel)/i, /\b(exams?|tests?)\b/i);
const EXAM = only(STUDY, /\binterview/i);
const NOT_TALK = only(/\b(exams?|interview)\b/i, /\bpresent/i);
// [worry, situations that fit, what a reply must never say]
const CASES = [
  ['I am nervous about an interview today', ['exams_interviews'], [NIGHT, EXAM]],
  ['nervous about my job interview this afternoon, my hands are shaking', ['exams_interviews'], [NIGHT, EXAM]],
  ['I have an exam tomorrow and I am scared', ['exams_interviews'], [INTERVIEW]],
  ['big presentation to the leadership team in an hour', ['exams_interviews'], [NIGHT, NOT_TALK]],
  ['the panel grilled me and I think I bombed it', ['exams_interviews', 'criticism', 'mistake'], [AHEAD, NIGHT]],
  ['still waiting to hear back after the final round', ['exams_interviews', 'future_uncertainty'], [NIGHT, AHEAD]],
  ['my viva is on friday and I have not slept properly', ['exams_interviews', 'sleep_late'], [INTERVIEW]],
  ['the deadline is tonight and I have barely started', ['deadline'], [/\b(exam|interview)\b/i]],
  ['so much work due by end of day and my boss keeps adding more', ['deadline', 'work_conflict'], [/\b(exam|interview)\b/i]],
  ['I keep pushing the report back and now it is overdue', ['deadline', 'mistake'], [/\b(exam|interview)\b/i]],
  ['they announced layoffs and I think I am next', ['job_loss', 'future_uncertainty'], [/\b(exam|interview)\b/i]],
  ['half my team was let go this morning', ['job_loss'], [/\b(exam|interview)\b/i]],
  ['I lost my job last week and have not told anyone', ['job_loss'], []],
  ['my manager tore my slides apart in front of everyone', ['criticism', 'work_conflict'], [/\b(exam|interview)\b/i]],
  ['got some harsh feedback on my code review', ['criticism'], [/\b(exam|interview)\b/i]],
  ['my coworker keeps taking credit for my work', ['work_conflict'], [/\b(exam|interview)\b/i]],
  ['there is so much tension in the office and I dread going in', ['work_conflict', 'bad_day', 'exhausted'], []],
  ['I sent the email to the wrong client', ['mistake'], [/\b(exam|interview)\b/i]],
  ['I forgot to submit the form and now it is too late', ['mistake', 'deadline'], []],
  ['broke production at work today and everyone noticed', ['mistake'], [/\b(exam|interview)\b/i]],
  ['everyone in my team seems so much smarter than me', ['impostor'], []],
  ['I feel like they will find out I do not know what I am doing', ['impostor'], []],
  ['I got promoted but I do not think I deserve it', ['impostor', 'good_news'], []],
  ['I am completely burned out', ['exhausted'], []],
  ['I have no energy left for anything, even things I used to like', ['exhausted', 'stuck_bored'], []],
  ['running on four hours of sleep for a week now', ['exhausted', 'sleep_late'], []],
  ['it is 2am and my brain will not switch off', ['sleep_late'], []],
  ['I cannot sleep because I keep thinking about tomorrow', ['sleep_late', 'future_uncertainty'], []],
  ['my grandma passed away last night', ['grief'], [/\b(exam|interview|tomorrow)\b/i]],
  ['it has been a year since my dad died and it still hurts', ['grief'], []],
  ['we had to put our dog down today', ['grief'], []],
  ['I moved to a new city and I do not know anyone', ['loneliness'], []],
  ['nobody texted me on my birthday', ['loneliness'], []],
  ['I eat lunch alone at my desk every day', ['loneliness'], []],
  ['my partner and I keep fighting about small things', ['relationships'], []],
  ['my parents do not understand why I quit engineering', ['relationships'], []],
  ['my best friend has been ignoring my messages', ['relationships', 'loneliness'], []],
  ['rent is due tomorrow and I have no money', ['money'], [/\b(exam|interview)\b/i]],
  ['my credit card bill is way more than I expected', ['money'], []],
  ['I do not know how I will pay back my education loan', ['money', 'future_uncertainty'], []],
  ['waiting on my blood test results', ['health_worry'], [/\b(exam|interview)\b/i]],
  ['I have had a headache for three days', ['health_worry'], []],
  ['my mum is in hospital and I am far away', ['health_worry', 'relationships'], []],
  ['I do not know what I am doing with my life', ['future_uncertainty'], []],
  ['what if I picked the wrong career', ['future_uncertainty'], []],
  ['everything feels uncertain since the restructure was announced', ['future_uncertainty', 'job_loss'], []],
  ['I am such an idiot, I always mess things up', ['self_criticism', 'mistake'], []],
  ['I hate how I look in every photo', ['self_criticism'], []],
  ['every day is the same meeting, same desk, same everything', ['stuck_bored'], []],
  ['I cannot make myself start anything today', ['stuck_bored', 'exhausted'], []],
  ['I just need to rant for a second', ['venting'], []],
  ['ugh, traffic, rain, spilled coffee, the works', ['bad_day', 'venting'], []],
  ['today was just awful from start to finish', ['bad_day'], []],
  ['I finally got the job offer!', ['good_news'], []],
  ['I passed my driving test!', ['good_news'], []],
  ['work is stressing me out', ['general', 'deadline', 'work_conflict', 'exhausted'], []],
  ['I feel off and I do not know why', ['general', 'bad_day', 'exhausted'], []],
  ['my landlord wants us out by next month', ['money', 'future_uncertainty'], []],
  ['my startup pitch to investors is next week', ['exams_interviews', 'future_uncertainty'], [NOT_TALK]],
  ['I said something awkward in the standup and cannot stop replaying it', ['mistake', 'self_criticism'], []],
];

// SET=heldout scores the held-out worries in test/fixtures/worries-heldout.json instead.
// Tune on the cases above only; score held-out once you are done.
// Otherwise the dev set: the cases above plus test/fixtures/worries-dev.json.
const fixture = (name) => JSON.parse(fs.readFileSync(root + `test/fixtures/${name}.json`, 'utf8')).cases
  .map(([text, ok, never]) => [text, ok, (never || []).map((w) => new RegExp(`\\b${w}\\b`, 'i'))]);
// SET=eval scores the labelled test set in test/data/worries-eval.jsonl (#129), one JSON worry per line.
// What a reply must never say comes from each worry's timing and event, the same way as the cases above:
// for an exam, interview, talk or deadline, a past or today worry rules out night-before lines and a past
// one rules out lines about it still being ahead; an exam rules out interview-only lines, and so on.
// A row can add its own `never` words. Without the file it falls back to the dev set.
const EVAL = root + 'test/data/worries-eval.jsonl';
const neverFor = (r) => {
  const out = [];
  const event = r.situations.some((s) => s === 'exams_interviews' || s === 'deadline'); // the bank's event situations
  if (event && (r.timing === 'today' || r.timing === 'past')) out.push(NIGHT);
  if (event && r.timing === 'past') out.push(AHEAD);
  if (r.event === 'exam') out.push(INTERVIEW);
  if (r.event === 'interview') out.push(EXAM);
  if (r.event === 'presentation') out.push(NOT_TALK);
  for (const w of r.never || []) out.push(new RegExp(`\\b${w}\\b`, 'i'));
  return out;
};
if (process.env.SET === 'heldout') CASES.splice(0, CASES.length, ...fixture('worries-heldout'));
else if (process.env.SET === 'eval' && fs.existsSync(EVAL)) {
  const rows = fs.readFileSync(EVAL, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  // SPLIT=tune|score: only the even (tune) or odd (score) lines, so a fix tuned on one half is scored on the other (#130).
  const half = rows.map((r, i) => ({ ...r, line: i + 1 })).filter((r) => !process.env.SPLIT || (process.env.SPLIT === 'tune' ? r.line % 2 === 0 : r.line % 2 === 1));
  CASES.splice(0, CASES.length, ...half.map((r) => [r.text, r.situations, neverFor(r), r.author || 'unknown']));
} else CASES.push(...fixture('worries-dev'));

const now = () => Number(process.hrtime.bigint() / 1000n) / 1000;
const pct = (n, d) => `${Math.round((100 * n) / d)}%`;

const t0 = now();
const smart = Embed.create({ modelPath, modelId: cfg.embedder.id, vectorFiles: [vecPath], data });
for (const s of SKINS) await smart.warm(s);
const loadMs = now() - t0;
const judge = judgePath ? Embed.create({ modelPath: judgePath, modelId: cfg.embedder.id, vectorFiles: [judgeVec], data }) : null;
if (judge) for (const s of SKINS) await judge.warm(s);
const judgeRows = {};
if (judge) for (const s of SKINS) judgeRows[s] = Embed.readVectors(judgeVec).skins[s].rows;
const lineIndex = {};
for (const s of SKINS) { lineIndex[s] = new Map(); Embed.bankLines(data, s).forEach((x, r) => lineIndex[s].set(x.text, r)); }

function judgeScore(q, skin, text) {
  const r = lineIndex[skin].get(text.replace(/,? ?\{n\}/g, ''));
  if (r == null || !q) return null;
  const rows = judgeRows[skin];
  let s = 0;
  for (let d = 0; d < q.length; d++) s += q[d] * rows[r * q.length + d];
  return s / 16129;
}
// The bank line a reply starts with (closers are added after it).
function bankLine(skin, text) {
  for (const t of lineIndex[skin].keys()) if (text.startsWith(t.replace(/\{n\}/g, ''))) return t;
  return null;
}

const methods = OLD ? ['old', 'rules', 'smart'] : ['rules', 'smart'];
const blank = () => Object.fromEntries(methods.map((m) => [m, { right: 0, general: 0, generalOk: 0, wrong: 0, bad: 0, good: 0, n: 0, sim: 0, simN: 0 }]));
const stats = blank();
const byAuthor = {}; // SET=eval: the same scores for each author's worries (#129)
const matchMs = [];
const examples = [];
for (const [text, ok, bad, author] of CASES) {
  const A = author ? (byAuthor[author] ||= blank()) : null;
  const q = judge ? Embed.toInt8(await judge.embed(text)) : null;
  const row = { text, out: {} };
  for (const skin of SKINS) {
    const t1 = now();
    const ranked = await smart.match(text, skin);
    matchMs.push(now() - t1);
    for (const m of methods) {
      const S = stats[m];
      globalThis.WorryBank = m === 'old' ? OLD : Rules;
      for (let i = 0; i < RUNS; i++) {
        const r = Worry.respond(text, '', 'en', null, skin, m === 'smart' ? { ranked } : {});
        if (!r.bank) continue;
        S.n++;
        const AS = A && A[m];
        if (AS) AS.n++;
        const ruledOut = bad.some((re) => re.test(r.comfort));
        const kind = r.bank === 'general' ? 'general' : ok.includes(r.bank) ? 'right' : 'wrong';
        S[kind]++;
        if (AS) AS[kind]++;
        if (kind === 'general' && ok.includes('general')) S.generalOk++;
        // Fits: the right situation, or the neutral line for a worry too vague to name one, and nothing ruled out.
        if ((ok.includes(r.bank)) && !ruledOut) { S.good++; if (AS) AS.good++; }
        if (ruledOut && AS) AS.bad++;
        if (ruledOut) { S.bad++; if (process.env.DEBUG) console.error('RULED OUT', m, text, '->', r.comfort); }
        if (process.env.DEBUG && !ok.includes(r.bank) && i === 0) console.error('WRONG', m, skin, text, '->', r.bank);
        const line = judge && r.bank !== 'general' ? bankLine(skin, r.comfort) : null;
        const sim = line ? judgeScore(q, skin, line) : null;
        if (sim != null) { S.sim += sim; S.simN++; }
        if (skin === 'smoke' && i === 0) row.out[m] = `[${r.bank}] ${r.comfort}`;
      }
    }
  }
  examples.push(row);
}
globalThis.WorryBank = Rules;

console.log(`Cases: ${CASES.length} worries x ${SKINS.length} buddies x ${RUNS} picks\n`);
console.log('| | fits (score) | right situation | general (safe, unspecific) | wrong situation | says something the worry rules out |' + (judge ? ' closeness (judge model) |' : ''));
console.log('|---|---|---|---|---|---|' + (judge ? '---|' : ''));
const p1 = (n, d) => `${Math.round((1000 * n) / d) / 10}%`;
for (const m of methods) {
  const S = stats[m];
  console.log(`| ${m} | ${p1(S.good, S.n)} | ${p1(S.right, S.n)} | ${p1(S.general, S.n)} | ${p1(S.wrong, S.n)} | ${p1(S.bad, S.n)} |` + (judge ? ` ${S.simN ? (S.sim / S.simN).toFixed(3) : '-'} |` : ''));
}
if (Object.keys(byAuthor).length) {
  console.log('\nBy author:\n\n| author | method | worries | fits | right situation | general | wrong situation | rules out |\n|---|---|---|---|---|---|---|---|');
  for (const [a, st] of Object.entries(byAuthor)) {
    const n = CASES.filter((c) => c[3] === a).length;
    for (const m of methods) { const S = st[m]; console.log(`| ${a} | ${m} | ${n} | ${p1(S.good, S.n)} | ${p1(S.right, S.n)} | ${p1(S.general, S.n)} | ${p1(S.wrong, S.n)} | ${p1(S.bad, S.n)} (${S.bad}) |`); }
  }
}
matchMs.sort((a, b) => a - b);
const q = (p) => matchMs[Math.floor(p * (matchMs.length - 1))].toFixed(1);
console.log(`\nLoad (model + ${SKINS.length} buddies' vectors): ${Math.round(loadMs)} ms. Match per worry: median ${q(0.5)} ms, p95 ${q(0.95)} ms.`);
console.log(`Model file: ${(fs.statSync(modelPath).size / 1e6).toFixed(1)} MB. Vectors: ${(fs.statSync(vecPath).size / 1e6).toFixed(1)} MB.\n`);
if (process.env.EXAMPLES) {
  for (const e of examples) {
    console.log(`**${e.text}**`);
    for (const m of methods) console.log(`- ${m}: ${e.out[m] || '(no bank reply)'}`);
    console.log('');
  }
}
await smart.unload();
if (judge) await judge.unload();
