// The light-moments bank, separate from the worry catalogue: play invites, upset reminders and caught-cheating lines,
// and the focus-slip check that reads only the name of the app in front.
const test = require('node:test');
const assert = require('node:assert');
const I18N = require('../src/i18n');
require('../src/persona');
const Data = require('../src/moments-bank-data');
const Bank = require('../src/moments-bank');
const Apps = require('../src/apps');
const WorryData = require('../src/worry-bank-data');

const SKINS = ['smoke', 'cinder', 'mist', 'dusk', 'hope'];
const allCores = (s) => Bank.KEYS.flatMap((k) => Data[s].lines[k]);
const allFlair = (s) => Object.values(Data[s].flair).flatMap((f) => [...f.pre, ...f.post]);


test('every buddy has at least 1,500 distinct lines across play, upset and caught moments', () => {
  assert.deepStrictEqual(Object.keys(Data).sort(), [...SKINS].sort());
  for (const s of SKINS) {
    let n = 0;
    for (const k of Bank.KEYS) n += new Set(Bank.combos(s, k)).size;
    assert.ok(n >= 1500, `${s}: ${n}`);
    // And plenty of whole, hand-written lines underneath, in every moment.
    assert.ok(allCores(s).length >= 300, `${s} written lines`);
    assert.ok(Data[s].lines.playInvite.length >= 60, s);
    for (const r of ['water', 'stretch', 'eyes']) {
      assert.ok(Data[s].lines[r + '.upset'].length >= 30, `${s} ${r}.upset`);
      assert.ok(Data[s].lines['sneaky.' + r].length >= 20, `${s} sneaky.${r}`);
    }
    assert.ok(Data[s].lines['sneaky.focus'].length >= 50, s);
    for (const r of ['water', 'stretch', 'eyes']) assert.ok(Data[s].lines[r + '.done'].length >= 15, `${s} ${r}.done`);
    for (const g of ['play', 'upset', 'caught']) assert.ok(Data[s].flair[g].pre.length && Data[s].flair[g].post.length, `${s} ${g} flair`);
    // Enough asides that nudge you to finish when the buddy is upset or catches you.
    assert.ok(Data[s].flair.upset.post.length >= 12 && Data[s].flair.caught.post.length >= 12, `${s} nudges`);
  }
});

test('no repeated lines, only known placeholders, nothing shaming or clinical', () => {
  const banned = /\b(stupid|lazy|useless|pathetic|idiot|loser|shame on|liar|anxiety|depress|therap|diagnos|medicine|promise|guarantee)\b/i;
  for (const s of SKINS) {
    const cores = allCores(s);
    assert.strictEqual(new Set(cores).size, cores.length, s);
    for (const t of [...cores, ...allFlair(s)]) {
      assert.ok(t.trim().length > 3, t);
      assert.ok(!banned.test(t), t);
      for (const p of t.match(/\{[^}]*\}/g) || []) assert.ok(['{n}', '{you}'].includes(p), `${p} in ${t}`);
    }
  }
});

test('the bank stays separate from the Feed me a worry catalogue', () => {
  const worry = new Set();
  for (const s of SKINS) for (const [k, sit] of Object.entries(WorryData[s])) {
    if (k === '_closers') continue;
    for (const lines of Object.values(sit)) for (const [t] of lines) worry.add(t);
  }
  for (const s of SKINS) for (const t of allCores(s)) assert.ok(!worry.has(t), t);
  assert.strictEqual(WorryData.MomentsBankData, undefined);
});

test('T() answers from the bank most of the time, in the buddy own voice, and fills placeholders', () => {
  for (const s of SKINS) for (const k of Bank.KEYS) {
    const mine = new Set(Bank.combos(s, k).map((t) => I18N.fill('en', t, { name: 'Sam' })));
    let fromBank = 0;
    for (let i = 0; i < 200; i++) {
      const line = I18N.t('en', k, { skin: s, name: 'Sam' });
      assert.ok(typeof line === 'string' && !/\{(n|you)\}/.test(line), line);
      if (mine.has(line)) fromBank++;
    }
    assert.ok(fromBank > 120 && fromBank <= 200, `${s} ${k}: ${fromBank}/200`);
  }
  // Other languages and other keys are untouched.
  assert.match(I18N.t('hi', 'sneaky.focus', { skin: 'cinder' }), /पकड़ लिया/);
  assert.match(I18N.t('hinglish', 'sneaky.focus', { skin: 'cinder' }), /Pakad liya/);
  assert.strictEqual(typeof I18N.t('en', 'letsPlay', { skin: 'smoke' }), 'string');
});

test('the cheer after a real Done is said as written, without asides', () => {
  for (const s of SKINS) for (let i = 0; i < 30; i++) assert.ok(Data[s].lines['water.done'].includes(Bank.line(s, 'water.done')), s);
});

test('a written line is not repeated soon after', () => {
  const key = 'sneaky.water';
  const cores = Data.mist.lines[key];
  const coreOf = (t) => cores.find((c) => t.includes(c));
  const seen = [];
  for (let i = 0; i < 10; i++) seen.push(coreOf(Bank.line('mist', key)));
  assert.strictEqual(new Set(seen).size, 10, seen.join(' | '));
});

test('distractionOf knows games, video and fun chat by app name only', () => {
  assert.strictEqual(Apps.distractionOf('steam'), 'game');
  assert.strictEqual(Apps.distractionOf('RobloxPlayerBeta'), 'game');
  assert.strictEqual(Apps.distractionOf('VLC'), 'video');
  assert.strictEqual(Apps.distractionOf('TV'), 'video');
  assert.strictEqual(Apps.distractionOf('Discord'), 'social');
  for (const work of ['EXCEL', 'Code', 'Google Chrome', 'Slack', 'Microsoft Teams', '', null]) assert.strictEqual(Apps.distractionOf(work), null, String(work));
});

test('focusSlip catches a distraction on two readings in a row, only in focus, at most every 15 minutes', () => {
  const MIN = 60 * 1000;
  const t0 = 1_000_000_000;
  const focusUntil = t0 + 50 * MIN;
  const s = { since: 0, last: 0 };
  assert.strictEqual(Apps.focusSlip(s, 'game', t0, focusUntil), false, 'first reading only starts the clock');
  assert.strictEqual(Apps.focusSlip(s, 'game', t0 + MIN, focusUntil), true, 'second reading catches it');
  assert.strictEqual(Apps.focusSlip(s, 'game', t0 + 2 * MIN, focusUntil), false, 'no second catch soon after');
  assert.strictEqual(Apps.focusSlip(s, 'game', t0 + 17 * MIN, focusUntil), true, 'again after 15 minutes');
  // Back to work resets the clock.
  assert.strictEqual(Apps.focusSlip(s, null, t0 + 33 * MIN, focusUntil), false);
  assert.strictEqual(s.since, 0);
  // Outside a focus session nothing is caught.
  const idle = { since: 0, last: 0 };
  assert.strictEqual(Apps.focusSlip(idle, 'video', t0, 0), false);
  assert.strictEqual(Apps.focusSlip(idle, 'video', t0 + MIN, 0), false);
  assert.strictEqual(Apps.focusSlip(idle, 'video', t0 + 2 * MIN, t0), false, 'focus already over');
});
