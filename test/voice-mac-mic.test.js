const test = require('node:test');
const assert = require('node:assert');
const { ensureMicAccess, blockedCode } = require('../src/voice/mac-mic');

const never = () => { throw new Error('must not be called'); };

test('off a Mac it never asks macOS and lets the recorder start', async () => {
  for (const platform of ['win32', 'linux']) {
    assert.strictEqual(await ensureMicAccess({ platform, getStatus: never, askForAccess: never }), 'ok');
  }
});

test('already granted: no prompt', async () => {
  assert.strictEqual(await ensureMicAccess({ platform: 'darwin', getStatus: () => 'granted', askForAccess: never }), 'ok');
});

test('first use: asks once and follows the answer', async () => {
  let asked = 0;
  const yes = await ensureMicAccess({ platform: 'darwin', getStatus: () => 'not-determined', askForAccess: async () => { asked++; return true; } });
  const no = await ensureMicAccess({ platform: 'darwin', getStatus: () => 'not-determined', askForAccess: async () => { asked++; return false; } });
  assert.deepStrictEqual([yes, no, asked], ['ok', 'denied', 2]);
});

test('denied, restricted or unknown status: blocked without a prompt', async () => {
  for (const s of ['denied', 'restricted', 'unknown', undefined]) {
    assert.strictEqual(await ensureMicAccess({ platform: 'darwin', getStatus: () => s, askForAccess: never }), 'denied', String(s));
  }
});

test('errors from macOS count as blocked, never as allowed', async () => {
  assert.strictEqual(await ensureMicAccess({ platform: 'darwin', getStatus: () => { throw new Error('x'); }, askForAccess: never }), 'denied');
  assert.strictEqual(await ensureMicAccess({ platform: 'darwin', getStatus: () => 'not-determined', askForAccess: async () => { throw new Error('x'); } }), 'denied');
});

test('a blocked mic on a Mac points to macOS settings, elsewhere to Windows settings', () => {
  assert.strictEqual(blockedCode('darwin'), 'denied-mac');
  assert.strictEqual(blockedCode('win32'), 'denied');
});
