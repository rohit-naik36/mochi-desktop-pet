const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../src/pet-rules');

test('Mochi stays still while waiting for an answer, or while you aim at it', () => {
  const now = 1_000_000;
  assert.equal(Rules.shouldStayStill({ now }), false, 'free to wander');
  assert.equal(Rules.shouldStayStill({ bubbleSticky: true, now }), true, 'a reminder or question is waiting');
  assert.equal(Rules.shouldStayStill({ pointerOver: true, now }), true, 'the pointer is on Mochi or its bubble');
  assert.equal(Rules.shouldStayStill({ upset: true, now }), true);
  assert.equal(Rules.shouldStayStill({ calmUntil: now + 1, now }), true, 'just after an answer');
  assert.equal(Rules.shouldStayStill({ calmUntil: now, now }), false, 'the calm period is over');
});

test('the stay-put time after an answer is a few seconds, not minutes', () => {
  assert.ok(Rules.STILL_AFTER_MS >= 2000 && Rules.STILL_AFTER_MS <= 10000);
});

test('the question bubble has the options, then Skip, and reports the choice', () => {
  const picked = [];
  const acts = Rules.questionActions({ options: ['Very', 'Mostly', 'Not really', 'Not at all'] }, 'Skip', (a) => picked.push(a));
  assert.deepEqual(acts.map((a) => a.label), ['Very', 'Mostly', 'Not really', 'Not at all', 'Skip']);
  acts[2].run();
  acts[4].run();
  assert.deepEqual(picked, [2, -1]);
});

test('a question with too few or too many options gets no buttons', () => {
  assert.deepEqual(Rules.questionActions({ options: ['Only one'] }, 'Skip', () => {}), []);
  assert.deepEqual(Rules.questionActions({ options: ['a', 'b', 'c', 'd', 'e', 'f'] }, 'Skip', () => {}), []);
  assert.deepEqual(Rules.questionActions({}, 'Skip', () => {}), []);
  assert.deepEqual(Rules.questionActions(null, 'Skip', () => {}), []);
});

test('the question line says who asks, then the question', () => {
  assert.equal(Rules.questionLine('Acme asks, anonymously:', 'How was your week?'), 'Acme asks, anonymously: How was your week?');
});

test('every language has the words the question bubble needs', () => {
  const { STRINGS } = require('../src/i18n');
  for (const lang of Object.keys(STRINGS)) {
    const c = STRINGS[lang].company;
    for (const k of ['asking', 'skip', 'thanks', 'skipped']) assert.ok(c[k], `${lang} is missing company.${k}`);
  }
});

// A Mac screen: menu bar at the top, window 220 x 330 (bubble room above the buddy).
const WA = { x: 0, y: 25, width: 1440, height: 875 };
const walk = (win, dir, vy, steps = 133) => { // about 4 seconds of wandering
  let s = { ...win, dir, vy };
  let turns = 0;
  for (let i = 0; i < steps; i++) {
    const n = Rules.wanderStep({ x: s.x, y: s.y, width: 220, height: 330 }, WA, s.dir, s.vy, 1.2);
    if (n.dir !== s.dir) turns++;
    s = n;
  }
  return { ...s, turns };
};

test('a buddy dropped at a screen edge wanders back in instead of flickering', () => {
  // Dragging to an edge can leave the window past the wander limit (here 50px off the left).
  const left = walk({ x: -50, y: 300 }, -1, 0);
  assert.equal(left.turns, 1, 'turns once, not on every step');
  assert.ok(left.x > -30, 'and drifts back on screen');
  const right = walk({ x: 1440 - 220 + 50, y: 300 }, 1, 0);
  assert.equal(right.turns, 1);
  assert.ok(right.x + 220 < 1440 + 30);
});

test('a buddy past an edge but already heading in just keeps going', () => {
  const s = walk({ x: -50, y: 300 }, 1, 0);
  assert.equal(s.turns, 0);
});

test('near the top it turns down once; over the Dock it drifts along it', () => {
  const top = walk({ x: 600, y: -200 }, 1, -0.5);
  assert.ok(top.vy > 0, 'heads down');
  assert.ok(top.y > -200);
  const dock = walk({ x: 600, y: 25 + 875 - 330 + 60 }, 1, 0.5);
  assert.equal(dock.vy, 0, 'stops sinking');
  assert.ok(dock.x > 600, 'still wanders sideways');
});

test('inside the screen it turns back at the wander limit', () => {
  const s = walk({ x: 40, y: 300 }, -1, 0, 200);
  assert.equal(s.turns, 1);
  assert.equal(s.dir, 1);
});
