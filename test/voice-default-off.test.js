// Voice must be off on a fresh install: no recorder window, no microphone
// request, no voice process, until the user turns it on (issue #137).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createPolicy } = require('../src/voice/permissions');
const { ensureMicAccess } = require('../src/voice/mac-mic');

const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
const count = (re, s = main) => (s.match(re) || []).length;

// The body of `ipcMain.on('voice-hold', ...)`: the only place a hold, and so the mic, can start.
const holdStart = main.indexOf("ipcMain.on('voice-hold'");
const holdEnd = main.indexOf("const recorderSender");
const holdHandler = main.slice(holdStart, holdEnd);

test('a fresh profile has voice off', () => {
  assert(holdStart > 0 && holdEnd > holdStart, 'voice-hold handler found');
  assert(/voice:\s*\{\s*on:\s*false\s*\}/.test(main), 'defaults say voice: { on: false }');
  // Startup normalises whatever was saved to a plain boolean, so a missing or odd value means off.
  assert(/state\.voice\s*=\s*\{\s*on:\s*!!\(state\.voice && state\.voice\.on\)\s*\}/.test(main));
  for (const saved of [undefined, null, {}, { on: 0 }, { on: '' }]) {
    assert.strictEqual(!!(saved && saved.on), false);
  }
});

test('voice is not ready while the switch is off, even if the engine is installed', () => {
  assert(/const voiceReady = \(\) => !!state\.voice\.on && voiceAvailable\(\)/.test(main));
  // A hold with voice not ready returns before any permission or recorder code.
  const notReady = holdHandler.indexOf('if (!voiceReady())');
  assert(notReady > 0);
  for (const later of ['ensureMicAccess', 'ensureRecorder()', 'hold.start()']) {
    assert(holdHandler.indexOf(later) > notReady, later + ' comes after the voiceReady check');
  }
});

test('startup never opens the recorder window or asks for the microphone', () => {
  // One window is built for the recorder, only inside ensureRecorder.
  assert.strictEqual(count(/recorder-preload\.js/g), 1);
  assert.strictEqual(count(/\bensureRecorder\(\)/g), 2, 'defined once, called once');
  assert(holdHandler.includes('ensureRecorder()'), 'only the push-to-talk handler opens the recorder');
  // The macOS microphone calls live only inside the hold handler.
  assert.strictEqual(count(/askForMediaAccess/g), 1);
  assert.strictEqual(count(/getMediaAccessStatus/g), 1);
  assert(holdHandler.includes('askForMediaAccess') && holdHandler.includes('getMediaAccessStatus'));
  assert.strictEqual(count(/ensureMicAccess\(/g), 1);
  // No other code path starts a hold or loads the voice module at startup.
  assert.strictEqual(count(/\bhold\.start\(\)/g), 1);
  assert.strictEqual(count(/require\('\.\/voice'\)/g), 2, 'only voiceAvailable (a file check) and getVoice');
  assert.strictEqual(count(/\bgetVoice\(\)/g), 2, 'defined once, used once to transcribe a hold');
});

test('the recorder page asks for the mic only when a hold starts', () => {
  const rec = fs.readFileSync(path.join(__dirname, '../src/recorder.js'), 'utf8');
  assert.strictEqual(count(/getUserMedia/g, rec), 1);
  const begin = rec.indexOf('async function begin()');
  const nextTop = rec.indexOf('window.recorder.onStart');
  assert(rec.indexOf('getUserMedia') > begin && rec.indexOf('getUserMedia') < nextTop, 'getUserMedia only inside begin()');
  assert(/onStart\(\(\) => \{[^}]*begin\(\)/.test(rec), 'begin() runs only from the start message');
});

test('with no recorder window and no hold, every microphone permission is denied', () => {
  const p = createPolicy({ recorderId: () => null, holdActive: () => false });
  assert.strictEqual(p.request(1, 'media', { mediaTypes: ['audio'] }), false);
  assert.strictEqual(p.check(1, 'media', { mediaType: 'audio' }), false);
  // Even a recorder that exists is denied until a hold is active.
  const idle = createPolicy({ recorderId: () => 7, holdActive: () => false });
  assert.strictEqual(idle.request(7, 'media', { mediaTypes: ['audio'] }), false);
});

test('the Mac microphone prompt is not triggered unless asked, and never off a Mac', async () => {
  const never = () => { throw new Error('must not be called'); };
  for (const platform of ['win32', 'linux']) {
    assert.strictEqual(await ensureMicAccess({ platform, getStatus: never, askForAccess: never }), 'ok');
  }
  // Nothing in the mac-mic module runs by itself on require.
  const src = fs.readFileSync(path.join(__dirname, '../src/voice/mac-mic.js'), 'utf8');
  assert(!/systemPreferences|require\(['"]electron['"]\)/.test(src), 'mac-mic.js never touches electron itself');
});

test('creating the voice facade starts no process and loads no engine', () => {
  const { createVoice, available } = require('../src/voice');
  let spawned = 0;
  const v = createVoice({ packDir: '/none', spawn: () => { spawned++; return {}; } });
  v.shutdown();
  assert.strictEqual(spawned, 0);
  // Not installed on a fresh PC: the mic stays hidden.
  assert.strictEqual(available('/none', { resolve: () => { throw new Error('missing'); }, exists: () => true }), false);
  assert.strictEqual(available('/none', { resolve: () => 'x', exists: () => false }), false);
});
