const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { STEPS, initialTourState, shouldStartTour } = require('../src/tour-rules');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const ready = { demo: false, tourDone: false, userName: 'Sam', petGender: 'female', noticeOpen: false, tourOpen: false };

test('a fresh install gets the tour; an existing user does not', () => {
  assert.strictEqual(initialTourState({ userName: null }), false);
  assert.strictEqual(initialTourState({}), false);
  assert.strictEqual(initialTourState(null), false);
  assert.strictEqual(initialTourState({ userName: 'Sam' }), true, 'already answered the name question');
  assert.strictEqual(initialTourState({ userName: '' }), true, 'skipped the name question long ago');
});

test('shown on first start only', () => {
  assert.strictEqual(shouldStartTour(ready), true);
  assert.strictEqual(shouldStartTour({ ...ready, tourDone: true }), false, 'finished or skipped');
  assert.strictEqual(initialTourState({ tourDone: true, userName: null }), true, 'a saved "done" sticks');
  assert.strictEqual(initialTourState({ tourDone: false, userName: 'Sam' }), false, 'still pending after a restart');
  assert.strictEqual(shouldStartTour({ ...ready, tourDone: null }), false, 'undecided never shows');
});

test('waits for the name question, then the gender question', () => {
  assert.strictEqual(shouldStartTour({ ...ready, userName: null }), false);
  assert.strictEqual(shouldStartTour({ ...ready, userName: undefined }), false);
  assert.strictEqual(shouldStartTour({ ...ready, userName: '' }), true, 'skipping the name still counts as answered');
  assert.strictEqual(shouldStartTour({ ...ready, petGender: null }), false);
});

test('never at the same time as the Mac update notice or another tour', () => {
  assert.strictEqual(shouldStartTour({ ...ready, noticeOpen: true }), false);
  assert.strictEqual(shouldStartTour({ ...ready, tourOpen: true }), false);
});

test('the demo app never shows it (it has its own tour)', () => {
  assert.strictEqual(shouldStartTour({ ...ready, demo: true }), false);
});

test('steps are short, plain and make no health claims', () => {
  assert.ok(STEPS.length >= 3 && STEPS.length <= 6);
  for (const s of STEPS) {
    assert.ok(s.id && s.title && s.text);
    assert.doesNotMatch(s.title + ' ' + s.text, /therap|treat|cure|diagnos|anxiety|depress|clinical/i);
  }
});

test('skip and Done both finish the tour, and the window stays locked down', () => {
  const js = read('src/tour/tour.js');
  assert.match(js, /skip.*addEventListener\('click', \(\) => window\.tour\.done\(\)\)/s);
  const main = read('src/main.js');
  assert.match(main, /tourWin\.on\('closed'.*state\.tourDone = true/s, 'any close marks it done');
  assert.match(main, /preload: path\.join\(__dirname, 'tour', 'tour-preload\.js'\), contextIsolation: true, nodeIntegration: false, sandbox: true/);
  assert.match(read('src/tour/tour.html'), /default-src 'none'/);
  assert.doesNotMatch(read('src/tour/tour.js') + read('src/tour/tour-preload.js'), /fetch|XMLHttp|https?:/);
});

test('the Mac notice holds the tour back until it is dismissed', () => {
  const main = read('src/main.js');
  assert.match(main, /noticeOpen = true;/);
  assert.match(main, /noticeOpen = false; done\(r\.response === 1\); refreshTrayMenu\(\); maybeStartTour\(\)/);
});

test('the tour is packaged in normal builds, not left out like src/demo', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.build.files.includes('src/**/*'));
  assert.ok(!pkg.build.files.some((f) => /tour/.test(f)));
});
