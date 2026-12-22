// #130 error analysis: every recorded cause belongs to a worry in the #129 set, and the experiment
// loader changes only the guard it is asked to (src/ itself is never touched).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const set = path.join(root, 'test/data/worries-eval.jsonl');
const causes = path.join(root, 'docs/ml/miss-causes.json');

test('every miss cause names a worry in the #129 set', { skip: !fs.existsSync(causes) }, () => {
  const texts = new Set(fs.readFileSync(set, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l).text));
  const map = JSON.parse(fs.readFileSync(causes, 'utf8'));
  const missing = Object.keys(map).filter((t) => !texts.has(t));
  assert.deepStrictEqual(missing, []);
  for (const c of Object.values(map)) assert.match(c, /^[a-z_]+$/);
});

test('try-bank-fix.cjs lets the classifier pick good news only when asked', () => {
  const pick = (env) => spawnSync(process.execPath, ['-e', `
    require(${JSON.stringify(path.join(root, 'src/worry-bank-data.js'))});
    const bank = require(${JSON.stringify(path.join(root, 'tools/try-bank-fix.cjs'))})();
    const gn = globalThis.WorryBankData.smoke.good_news;
    const lines = Object.keys(gn).flatMap((l) => gn[l].map((_, i) => ({ s: 'good_news', l, i, score: 0.5 })));
    const ranked = { situations: [{ s: 'good_news', score: 0.3 }, { s: 'money', score: -0.1 }], lines };
    console.log(bank.reply({ skin: 'smoke', text: 'the client signed on the spot', ranked }).situation);`],
  { encoding: 'utf8', env: { ...process.env, GOOD_NEWS_LEAD: '', SENSITIVE_LEAD: '', ...env } });
  assert.notStrictEqual(pick({}).stdout.trim(), 'good_news');           // the app: never guessed
  assert.strictEqual(pick({ GOOD_NEWS_LEAD: '0.2' }).stdout.trim(), 'good_news'); // lead 0.4 >= 0.2
  assert.notStrictEqual(pick({ GOOD_NEWS_LEAD: '0.5' }).stdout.trim(), 'good_news'); // lead 0.4 < 0.5
});
