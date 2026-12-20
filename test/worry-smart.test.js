// Smart worry matching: lines ranked by meaning (worry-embed.js) feed the same fit rules
// (worry-bank.js), and Mochi falls back to the rules whenever the ranking is unsure or missing.
// The real model isn't needed here: a tiny word-hashing embedder stands in for it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
require('../src/worry-bank-data');
const Bank = require('../src/worry-bank');
const Worry = require('../src/worry');
const Embed = require('../src/worry-embed');

const DATA = globalThis.WorryBankData;
const NIGHT_BEFORE = /\b(tomorrow|night before|pack your bag|lay out|set out your things|plan your route|early night|tonight)\b/i;

// Same words -> similar vectors. Enough to test the plumbing, not a language model.
function fakeEmbed(text) {
  const v = new Float32Array(64);
  for (const w of String(text).toLowerCase().match(/[a-z']+/g) || []) {
    let h = 7;
    for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    v[h % 64] += 1;
  }
  return v;
}
const fakeEmbedder = (calls) => ({ getEmbeddingFor: async (t) => { calls.n++; return { vector: fakeEmbed(t) }; } });

// A ranking that puts one situation clearly first, with its lines in bank order.
function rankedFor(skin, situation, { score = 0.6, second = 0.4 } = {}) {
  const lines = Embed.bankLines(DATA, skin).filter((x) => x.s === situation).slice(0, 15).map((x, n) => ({ s: x.s, l: x.l, i: x.i, score: 0.7 - n * 0.01 }));
  return { situations: [{ s: situation, score }, { s: 'general_other', score: second }], lines };
}

test('a clear smart situation is used when the worry names none', () => {
  const text = 'everything feels up in the air since the restructure';
  assert.strictEqual(Bank.namedSituation(text, 'work'), null);
  for (const skin of Bank.SKINS) {
    const r = Bank.reply({ skin, text, topic: 'work', hour: 10, ranked: rankedFor(skin, 'future_uncertainty') });
    assert.strictEqual(r.situation, 'future_uncertainty');
    assert.strictEqual(r.smart, true);
  }
});

test('it picks among the closest lines, not the whole situation', () => {
  const skin = 'smoke';
  const ranked = rankedFor(skin, 'future_uncertainty');
  const top = new Set(ranked.lines.slice(0, Bank.SMART.pickFrom).map((x) => DATA[skin][x.s][x.l][x.i][0]));
  for (let i = 0; i < 40; i++) {
    const r = Bank.reply({ skin, text: 'what happens next', topic: 'future', hour: 10, ranked });
    assert.ok([...top].some((t) => r.text.startsWith(t)), r.text);
  }
});

test('a situation the worry names outright wins when the classifier agrees it is close, and the fit rules still apply', () => {
  const text = 'I am nervous about an interview today';
  for (const skin of Bank.SKINS) for (let i = 0; i < 20; i++) {
    // The classifier puts grief first but exams second; the ranking also offers night-before lines.
    const ranked = rankedFor(skin, 'grief', { score: 0.9, second: 0.8 });
    ranked.situations[1].s = 'exams_interviews';
    ranked.lines.push(...Embed.bankLines(DATA, skin).filter((x) => x.s === 'exams_interviews').map((x) => ({ s: x.s, l: x.l, i: x.i, score: 0.8 })));
    const r = Bank.reply({ skin, text, topic: 'study', hour: 9, ranked });
    assert.ok(['exams_interviews', 'general'].includes(r.situation), r.situation);
    assert.ok(!NIGHT_BEFORE.test(r.text), r.text);
  }
  // A situation word the classifier doesn't rank near the top is a false alarm ("my mum" in a health worry).
  const text2 = 'my mum is in hospital and I am far away';
  assert.strictEqual(Bank.namedSituation(text2, 'people'), 'relationships');
  const r = Bank.reply({ skin: 'smoke', text: text2, topic: 'people', hour: 10, ranked: rankedFor('smoke', 'health_worry') });
  assert.strictEqual(r.situation, 'health_worry');
});

test('a worry the classifier calls vague gets the general lines; no ranking means the rules decide', () => {
  const text = 'work is stressing me out';
  const vague = Bank.reply({ skin: 'smoke', text, topic: 'work', hour: 10, ranked: rankedFor('smoke', 'general') });
  assert.strictEqual(vague.situation, 'general');
  assert.ok(Bank.GENERAL.some(([t]) => vague.text.startsWith(t.replace(/\{n\}/g, ''))), vague.text);
  for (const ranked of [null, { situations: [], lines: [] }]) {
    const r = Bank.reply({ skin: 'smoke', text, topic: 'work', hour: 10, ranked });
    assert.strictEqual(r.situation, 'general');
    assert.strictEqual(r.smart, false);
  }
});

test('loss and good-news lines need a clear lead', () => {
  const text = 'I got promoted but I do not think I deserve this';
  for (const s of ['job_loss', 'grief', 'good_news']) {
    const r = Bank.reply({ skin: 'smoke', text, topic: 'work', hour: 10, ranked: rankedFor('smoke', s, { score: 0.35, second: 0.3 }) });
    assert.notStrictEqual(r.situation, s);
  }
  const clear = Bank.reply({ skin: 'smoke', text: 'we had to put our dog down', topic: null, hour: 10, ranked: rankedFor('smoke', 'grief', { score: 0.6, second: 0.2 }) });
  assert.strictEqual(clear.situation, 'grief');
});

test('"my uncle passed" is a loss, not good news; "I passed my exam" still is', () => {
  for (const t of ['my uncle passed this morning', 'my dog passed last night', 'grandma passed']) assert.notStrictEqual(Worry.feeling(t), 'good', t);
  for (const t of ['I passed my exam!', 'she passed her driving test']) assert.strictEqual(Worry.feeling(t), 'good', t);
});

test('worry.js passes the ranking through and says when it was used', () => {
  const ranked = rankedFor('smoke', 'future_uncertainty');
  const smart = Worry.respond('everything feels up in the air since the restructure', 'Rohit', 'en', null, 'smoke', { ranked });
  assert.strictEqual(smart.smart, true);
  assert.strictEqual(smart.bank, 'future_uncertainty');
  const plain = Worry.respond('everything feels up in the air since the restructure', 'Rohit', 'en', null, 'smoke');
  assert.strictEqual(plain.smart, false);
  // Crisis worries never reach the bank, ranking or not.
  const crisis = Worry.respond('I want to die', 'Rohit', 'en', null, 'smoke', { ranked });
  assert.strictEqual(crisis.topic, 'crisis');
  assert.ok(!crisis.bank);
});

test('vectors: int8 round trip keeps cosine, and the file format reads back', () => {
  const a = Embed.toInt8([3, 4, 0]);
  const b = Embed.toInt8([4, 3, 0]);
  const cos = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / 16129;
  assert.ok(Math.abs(cos - 0.96) < 0.01, String(cos));
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mwv-')), 'v.bin');
  Embed.writeVectors(file, 'm', 3, { smoke: { hash: 'h1', rows: Int8Array.from([...a, ...b]) }, mist: { hash: 'h2', rows: Int8Array.from(a) } });
  const v = Embed.readVectors(file);
  assert.strictEqual(v.model, 'm');
  assert.deepStrictEqual(Array.from(v.skins.smoke.rows), [...a, ...b]);
  assert.deepStrictEqual(Array.from(v.skins.mist.rows), Array.from(a));
  assert.strictEqual(Embed.readVectors(file + '.missing'), null);
});

test('the matcher builds a buddy once, caches it, and ranks within each situation', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mwv-'));
  const cacheFile = path.join(dir, 'cache.bin');
  const calls = { n: 0 };
  const data = { smoke: { money: { everyday: [['rent and bills are scary', 0], ['money worries are heavy', 0]] }, grief: { heavy: [['I am so sorry about your loss', 0]] } } };
  const m = Embed.create({ embedder: fakeEmbedder(calls), modelId: 'fake', vectorFiles: [cacheFile], cacheFile, data });
  assert.strictEqual(await m.match('rent is due', 'smoke'), null, 'not ready before warm');
  await m.warm('smoke');
  const built = calls.n;
  assert.strictEqual(built, 3 + Embed.exampleLines().length);
  const r = await m.match('rent is due and the bills are scary', 'smoke');
  assert.strictEqual(r.lines.length, 3);
  assert.strictEqual(r.lines.find((x) => x.s === 'money').i, 0, 'closest money line first');
  assert.ok(r.situations.length > 5 && r.situations[0].score >= r.situations[1].score);

  // A new start reads the cache instead of working the vectors out again.
  const calls2 = { n: 0 };
  const m2 = Embed.create({ embedder: fakeEmbedder(calls2), modelId: 'fake', vectorFiles: [cacheFile], cacheFile, data });
  await m2.warm('smoke');
  assert.strictEqual(calls2.n, 0);

  // A changed bank (or another model) is not matched against old vectors.
  data.smoke.money.everyday.push(['a new line', 0]);
  const calls3 = { n: 0 };
  const m3 = Embed.create({ embedder: fakeEmbedder(calls3), modelId: 'fake', vectorFiles: [cacheFile], cacheFile, data });
  await m3.warm('smoke');
  assert.strictEqual(calls3.n, 4, 'only the stale buddy is rebuilt');
  assert.strictEqual((await m3.match('rent', 'smoke')).lines.length, 4);
});

test('no model in this build: the matcher stays off', async () => {
  const m = Embed.create({ modelPath: path.join(os.tmpdir(), 'no-such-model.gguf'), modelId: 'x', data: DATA });
  assert.strictEqual(m.available(), false);
  assert.strictEqual(await m.warm('smoke'), false);
});
