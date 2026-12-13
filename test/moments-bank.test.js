// The response bank beyond worries: play invites, upset reminders and caught-cheating lines,
// and the focus-slip check that reads only the name of the app in front.
const test = require('node:test');
const assert = require('node:assert');
const I18N = require('../src/i18n');
require('../src/persona');
const Bank = require('../src/moments-bank');
const Apps = require('../src/apps');

const SKINS = ['smoke', 'cinder', 'mist', 'dusk', 'hope'];
const REMINDERS = ['water', 'stretch', 'eyes'];
const lists = (b) => [
  ['playInvite', b.playInvite],
  ...REMINDERS.map((r) => [r + '.upset', b[r].upset]),
  ...REMINDERS.map((r) => ['sneaky.' + r, b.sneaky[r]]),
  ['sneaky.focus', b.sneaky.focus],
];
const all = () => SKINS.flatMap((s) => lists(Bank[s]).flatMap(([, l]) => l));

test('every buddy has its own lines for play, upset and caught moments', () => {
  assert.deepStrictEqual(Object.keys(Bank).sort(), [...SKINS].sort());
  for (const s of SKINS) {
    const b = Bank[s];
    assert.ok(b.playInvite.length >= 10, s + ' playInvite');
    for (const r of REMINDERS) {
      assert.ok(b[r].upset.length >= 5, `${s} ${r}.upset`);
      assert.ok(b.sneaky[r].length >= 3, `${s} sneaky.${r}`);
    }
    assert.ok(b.sneaky.focus.length >= 6, s + ' sneaky.focus');
  }
});

test('no duplicates, only known placeholders, nothing shaming or clinical', () => {
  const lines = all();
  assert.strictEqual(new Set(lines).size, lines.length);
  const banned = /\b(stupid|lazy|useless|pathetic|idiot|loser|shame on|liar|anxiety|depress|therap|diagnos|i promise|guarantee)\b/i;
  for (const t of lines) {
    assert.ok(t.trim().length > 10, t);
    assert.ok(!banned.test(t), t);
    for (const p of t.match(/\{[^}]*\}/g) || []) assert.ok(['{n}', '{you}'].includes(p), `${p} in ${t}`);
  }
});

test('the bank is merged into each buddy voice and picked by T()', () => {
  for (const s of SKINS) {
    const p = I18N.persona.en[s];
    for (const [key, l] of lists(Bank[s])) {
      const got = key.split('.').reduce((o, k) => o[k], p);
      for (const line of l) assert.ok(got.includes(line), `${s} ${key}`);
    }
    // T() picks the buddy's own focus line most of the time, the shared one otherwise.
    const own = new Set(Bank[s].sneaky.focus.map((t) => I18N.fill('en', t, { name: 'Sam' })));
    const shared = new Set(I18N.STRINGS.en.sneaky.focus.map((t) => I18N.fill('en', t, { name: 'Sam' })));
    let mine = 0;
    for (let i = 0; i < 200; i++) {
      const line = I18N.t('en', 'sneaky.focus', { skin: s, name: 'Sam' });
      assert.ok(own.has(line) || shared.has(line), line);
      if (own.has(line)) mine++;
    }
    assert.ok(mine > 100, `${s}: ${mine}/200 in its own voice`);
  }
  // The older persona lines are kept, not replaced.
  assert.ok(I18N.persona.en.smoke.playInvite.includes('I found some bubbles... want to pop them together? 🫧'));
  // Hindi and Hinglish fall back to their own shared line.
  assert.match(I18N.t('hi', 'sneaky.focus', { skin: 'cinder' }), /पकड़ लिया/);
  assert.match(I18N.t('hinglish', 'sneaky.focus', { skin: 'cinder' }), /Pakad liya/);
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
