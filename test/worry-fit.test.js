// Feed me a worry: the reply has to fit what the worry actually says (what it is about, and when).
const test = require('node:test');
const assert = require('node:assert');
require('../src/worry-bank-data');
const Bank = require('../src/worry-bank');
const Worry = require('../src/worry');

const SKINS = Bank.SKINS;
const RUNS = 60; // lines are picked at random, so sample each worry many times per buddy

// Every reply Mochi might give this worry, across all buddies.
function replies(text, { topic = null, hour = 10, heavy = false } = {}) {
  const out = [];
  for (const skin of SKINS) for (let i = 0; i < RUNS; i++) out.push(Bank.reply({ skin, text, topic, heavy, hour, name: '' }));
  return out;
}
function never(text, re, opts) {
  for (const r of replies(text, opts)) assert.ok(!re.test(r.text), `"${text}" got: ${r.text}`);
}

const NIGHT_BEFORE = /\b(tomorrow|night before|pack your bag|lay out|set out your things|plan your route|early night|tonight)\b/i;
const STUDY_WORDS = /\b(exams?|tests?|studying|revision|flashcards|notes|cramming)\b/i;
// "a big test or interview" is fine for either; a line only about studying is not, for an interview.
const STUDY = { test: (t) => STUDY_WORDS.test(t) && !/\binterview/i.test(t) };

test('the reported bug: an interview today never gets night-before or exam lines', () => {
  const text = 'I am nervous about an interview today';
  assert.strictEqual(Bank.situationFor(text, 'study'), 'exams_interviews');
  never(text, NIGHT_BEFORE, { topic: 'study', hour: 9 });
  never(text, STUDY, { topic: 'study', hour: 9 });
  never(text, /pack your bag/i, { topic: 'study', hour: 21 });
});

test('the same reply through worry.js, as the app calls it', () => {
  for (const skin of SKINS) for (let i = 0; i < RUNS; i++) {
    const r = Worry.respond('I am nervous about an interview today', 'Rohit', 'en', null, skin);
    assert.ok(r.bank, 'bank used');
    assert.ok(!NIGHT_BEFORE.test(r.comfort) && !STUDY.test(r.comfort), r.comfort);
  }
});

test('an exam tomorrow can get night-before lines, but no interview lines', () => {
  const texts = replies('I have an exam tomorrow and I am scared', { topic: 'study' }).map((r) => r.text);
  assert.ok(texts.some((t) => NIGHT_BEFORE.test(t)), 'night-before lines are allowed and used');
  for (const t of texts) assert.ok(!/\b(interview|candidate|panel)\b/i.test(t) || /\b(test|exam)\b/i.test(t), t);
});

test('timing is read from the worry', () => {
  const when = (t) => Bank.worryFacts(' ' + t.toLowerCase() + ' ').when;
  assert.strictEqual(when('interview tomorrow morning'), 'tomorrow');
  assert.strictEqual(when('my presentation is in an hour'), 'today');
  assert.strictEqual(when('interview this afternoon and my hands are shaking'), 'today');
  assert.strictEqual(when('still waiting for my exam results'), 'after');
  assert.strictEqual(when('the interview went badly'), 'after');
  assert.strictEqual(when('big test next week'), 'later');
  assert.strictEqual(when('nervous about an interview'), null);
});

test('when the day is not said, Mochi does not guess it', () => {
  never('nervous about my job interview', /\b(tomorrow|night before|pack your bag|morning-of|test day|tonight)\b/i, { topic: 'study' });
});

test('after the interview, no "you can do it" lines for something still ahead', () => {
  never('my interview went badly and I keep thinking about it', /\b(coming up|nearly here|walk into|the big day|you'll|practise|tomorrow|tonight)\b/i, { topic: 'study' });
  const texts = replies('still waiting for my interview results', { topic: 'study' }).map((r) => r.text);
  for (const t of texts) assert.ok(!NIGHT_BEFORE.test(t) && !STUDY.test(t), t);
});

test('a presentation is not treated as an exam or an interview', () => {
  const text = 'I have to give a presentation in an hour';
  assert.strictEqual(Bank.situationFor(text, 'work'), 'exams_interviews');
  never(text, /\b(tomorrow|tonight)\b/i, { topic: 'work' });
  for (const r of replies(text, { topic: 'work' })) {
    const other = /\b(exams?|studying|revision|interview|candidate)\b/i.test(r.text);
    assert.ok(!other || /\bpresent/i.test(r.text), r.text);
  }
});

test('lines do not invent details the worry never mentioned', () => {
  never('worried about my interview today', /\b(retake|online test|group interview|outfit|waiting room|late or lost|panel|other candidates)\b/i, { topic: 'study' });
  // ...but fit when the worry does mention them.
  const t = 'my online test is today and I am worried my setup will break';
  assert.ok(Bank.fits('You\'re nervous about the online test. Makes sense.', 'exams_interviews', Bank.worryFacts(' ' + t + ' '), 10));
});

test('evening lines wait for the evening for everyday worries', () => {
  const facts = Bank.worryFacts(' work is stressing me out ');
  const line = 'Is there one small comfort you could give yourself tonight?';
  assert.strictEqual(Bank.fits(line, 'bad_day', facts, 9), false);
  assert.strictEqual(Bank.fits(line, 'bad_day', facts, 20), true);
});

test('unsure worries get general supportive lines, not "rough day"', () => {
  for (const r of replies('work is stressing me out', { topic: 'work' })) {
    assert.strictEqual(r.situation, 'general');
    assert.ok(Bank.GENERAL.some(([t]) => r.text.startsWith(t.replace(/\{n\}/g, ''))), r.text);
  }
});

test('when no line in the situation fits, the general lines take over', () => {
  // Cinder has no line written for after a bad interview that is not about something still ahead.
  const r = Bank.reply({ skin: 'cinder', text: 'my interview went badly', topic: 'study', hour: 10 });
  assert.ok(['exams_interviews', 'general'].includes(r.situation));
  for (let i = 0; i < RUNS; i++) {
    const x = Bank.reply({ skin: 'cinder', text: 'my interview went badly', topic: 'study', hour: 10 });
    assert.ok(x && x.text, 'always replies');
  }
});

test('general lines stay neutral and safe', () => {
  const banned = /\b(today|tonight|tomorrow|day|exam|interview|at least|anxiety|therap|you (should|must|need to)|i promise)\b/i;
  for (const [t, flags] of Bank.GENERAL) {
    assert.ok(!banned.test(t), t);
    assert.ok([0, 1, 2].includes(flags), t);
  }
});

test('other worries keep their own situation and still fit', () => {
  never('my grandma passed away last night', /\b(exam|interview|tomorrow)\b/i, { topic: 'people', heavy: true });
  never('rent is due tomorrow and I have no money', /\b(exam|interview)\b/i, { topic: 'money' });
  never('my boss yelled at me in the meeting today', /\b(tomorrow|night before|exam|interview)\b/i, { topic: 'work' });
});
