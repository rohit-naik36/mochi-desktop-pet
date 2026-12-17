// The response bank: shape, safety, and how worry.js uses it.
const test = require('node:test');
const assert = require('node:assert');
const Data = require('../src/worry-bank-data');
const Bank = require('../src/worry-bank');
const Worry = require('../src/worry');

const SKINS = ['smoke', 'cinder', 'mist', 'dusk', 'hope'];
const SITUATIONS = ['deadline', 'criticism', 'work_conflict', 'mistake', 'job_loss', 'impostor', 'stuck_bored', 'exhausted',
  'loneliness', 'relationships', 'grief', 'health_worry', 'money', 'sleep_late', 'exams_interviews', 'self_criticism',
  'future_uncertainty', 'good_news', 'bad_day', 'venting'];
const lines = (s) => SITUATIONS.flatMap((sit) => Object.values(Data[s][sit]).flat());
const all = () => SKINS.flatMap((s) => [...lines(s).map(([t]) => t), ...Object.values(Data[s]._closers).flat()]);

test('3,000 lines for each of the 5 buddies, in all 20 situations', () => {
  for (const s of SKINS) {
    assert.deepStrictEqual(Object.keys(Data[s]).filter((k) => k !== '_closers').sort(), [...SITUATIONS].sort(), s);
    let n = 0;
    for (const sit of SITUATIONS) for (const lines of Object.values(Data[s][sit])) n += lines.length;
    assert.strictEqual(n, 3000, s);
  }
});

test('no line is clinical, a promise, a crisis word or forced positivity', () => {
  const banned = /\b(at least|anxiety|depress|trauma|disorder|therap|diagnos|symptom|medication|suicid|self[- ]harm|kill|die|dying|emergency|helpline|crisis|i promise|guarantee|stay positive|cheer up|you (should|must|need to))\b/i;
  for (const t of all()) assert.ok(!banned.test(t), t);
});

test('heavy lines have no emoji and no exclamation marks', () => {
  for (const s of SKINS) for (const sit of SITUATIONS) for (const [t] of Data[s][sit].heavy || []) {
    assert.ok(!t.includes('!'), t);
    assert.ok(!/[\u{1F000}-\u{1FAFF}☀-➿]/u.test(t), t);
  }
});

test('situations are recognised from the worry', () => {
  assert.strictEqual(Bank.situationFor('my dog died this morning', 'people'), 'grief');
  assert.strictEqual(Bank.situationFor('I got laid off today', 'work'), 'job_loss');
  assert.strictEqual(Bank.situationFor('my boss yelled at me', 'work'), 'criticism');
  assert.strictEqual(Bank.situationFor('I feel so lonely', null), 'loneliness');
  assert.strictEqual(Bank.situationFor('exam tomorrow and I am scared', 'study'), 'exams_interviews');
  assert.strictEqual(Bank.situationFor("I'll finish later, the deadline is close", 'deadline'), 'deadline');
  assert.strictEqual(Bank.situationFor('rent is due and I have no money', 'money'), 'money');
  assert.strictEqual(Bank.situationFor('whatever', 'good'), 'good_news');
  assert.strictEqual(Bank.situationFor('meh', null), 'general'); // nothing to go on: general lines, not "rough day"
  assert.strictEqual(Bank.situationFor('I had such a rough day', null), 'bad_day');
});

test("the reply is the chosen buddy's own line, and heavy worries get a heavy line", () => {
  for (const skin of SKINS) {
    const b = Bank.reply({ skin, text: 'my grandma passed away', topic: 'people', heavy: true, name: 'Asha' });
    const pool = Data[skin].grief.heavy.map(([t]) => t.replace(/\{n\}/g, ', Asha'));
    assert.ok(pool.some((t) => b.text.startsWith(t)), skin);
    assert.strictEqual(b.intensity, 'heavy');
    assert.ok(!b.text.includes('{n}'));
  }
  const fallback = Bank.reply({ skin: 'unknown', text: 'rough day', topic: null }); // falls back to Mochi
  assert.strictEqual(fallback.situation, 'bad_day');
  assert.ok(Data.smoke.bad_day.everyday.some(([t]) => fallback.text.startsWith(t.replace(/\{n\}/g, ''))));
});

test('worry.js uses the bank for English worries and keeps one question at most', () => {
  for (let i = 0; i < 50; i++) {
    const r = Worry.respond('my manager tore my report apart', 'Sam', 'en', null, 'cinder');
    assert.ok(r.bank, 'bank used');
    assert.strictEqual(r.reflect, '');
    const pool = Object.values(Data.cinder[r.bank]).flat().map(([t]) => t.replace(/\{n\}/g, ', Sam'));
    assert.ok(pool.some((t) => r.comfort.startsWith(t)), r.comfort);
    assert.strictEqual(r.ask, '', 'no unrelated question');
    assert.strictEqual(r.step, '', 'no unrelated tip');
  }
});

test('safety replies never come from the bank', () => {
  const crisis = Worry.respond('I want to die', 'Sam', 'en', null, 'hope');
  assert.strictEqual(crisis.serious, true);
  assert.ok(!crisis.bank);
  assert.ok(crisis.helplines && crisis.helplines.length);
  const harm = Worry.respond('my manager harassed me', 'Sam', 'en', null, 'hope');
  assert.strictEqual(harm.topic, 'harm');
  assert.ok(!harm.bank);
});

test('without a buddy, or for other languages, replies are unchanged', () => {
  assert.ok(!Worry.respond('my deadline is tomorrow', 'Sam', 'en').bank);
  assert.ok(!Worry.respond('mera deadline kal hai yaar, bahut tension hai', 'Sam', 'hinglish', null, 'smoke').bank);
});

test('heavy situations get no munching opener and no task', () => {
  for (let i = 0; i < 30; i++) {
    const r = Worry.respond('I got laid off today', 'Sam', 'en', null, 'hope');
    assert.strictEqual(r.bank, 'job_loss');
    assert.strictEqual(r.opener, '');
    assert.strictEqual(r.step, '');
    assert.strictEqual(r.gentle, true);
  }
});

test('every heavy reply ends with staying, never stops at "that makes sense"', () => {
  for (const skin of SKINS) for (let i = 0; i < 40; i++) {
    const b = Bank.reply({ skin, text: 'I got laid off today', topic: 'work', heavy: true });
    const closers = Data[skin]._closers.presence;
    const hit = Data[skin].job_loss.heavy.find(([t]) => b.text.startsWith(t.replace(/\{n\}/g, '')));
    assert.ok(hit, b.text);
    const flags = hit[1];
    if (!(flags & 1)) assert.ok(closers.some((c) => b.text.endsWith(c)), 'presence closer: ' + b.text);
  }
});

test('venting gets a listening closer, good news gets none', () => {
  for (let i = 0; i < 40; i++) {
    const v = Bank.reply({ skin: 'mist', text: 'I just need to rant', topic: null });
    assert.strictEqual(v.situation, 'venting');
    const raw = Data.mist.venting.everyday.find(([t]) => v.text.startsWith(t.replace(/\{n\}/g, '')));
    if (!(raw[1] & 1)) assert.ok(Data.mist._closers.listen.some((c) => v.text.endsWith(c)), v.text);
    const g = Bank.reply({ skin: 'hope', text: 'yay', topic: 'good' });
    assert.ok(Data.hope.good_news.light.some(([t]) => t.replace(/\{n\}/g, '') === g.text), 'no closer on good news');
  }
});
