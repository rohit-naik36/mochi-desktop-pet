const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { STEPS, stepsFor, initialTourState, shouldStartTour } = require('../src/tour-rules');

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

test('steps are short, plain and make no health claims (both platforms)', () => {
  for (const platform of ['darwin', 'win32']) {
    const steps = stepsFor(platform);
    assert.ok(steps.length >= 3 && steps.length <= 6);
    for (const s of steps) {
      assert.ok(s.id && s.title && s.text);
      // Only the approved playful phrase is exempt; everything else stays strict.
      const text = (s.title + ' ' + s.text).replace(/give me a treat/gi, '');
      assert.doesNotMatch(text, /therap|treat|cure|diagnos|anxiety|depress|clinical/i);
    }
  }
});

test('Mac steps teach Control-click and the menu bar, never right-click or tray', () => {
  const all = stepsFor('darwin').map((s) => s.title + ' ' + s.text).join('\n');
  assert.doesNotMatch(all, /right[- ]?click|tray|by the clock/i);
  assert.match(all, /Control-click/);
  assert.match(all, /menu bar/);
  assert.match(all, /Bring pet back/);
  assert.match(all, /Quit/);
});

test('Windows steps teach right-click and the icon by the clock', () => {
  const all = stepsFor('win32').map((s) => s.title + ' ' + s.text).join('\n');
  assert.match(all, /Right-click/);
  assert.match(all, /by the clock/);
  assert.doesNotMatch(all, /Control|menu bar|Dock/);
  assert.deepStrictEqual(STEPS, stepsFor('win32'));
});

test('both platforms have the same step ids in the same order; others get Windows wording', () => {
  const ids = (p) => stepsFor(p).map((s) => s.id);
  assert.deepStrictEqual(ids('darwin'), ['meet', 'menu', 'find', 'feed', 'reminders', 'worry']);
  assert.deepStrictEqual(ids('win32'), ids('darwin'));
  assert.deepStrictEqual(stepsFor('linux'), stepsFor('win32'));
  assert.deepStrictEqual(stepsFor(undefined), stepsFor('win32'));
});

test('the tour IPC hands out the steps for the running platform', () => {
  assert.match(read('src/main.js'), /TourRules\.stepsFor\(process\.platform\)/);
  assert.doesNotMatch(read('src/tour/tour.js'), /right-click|tray/i);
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
