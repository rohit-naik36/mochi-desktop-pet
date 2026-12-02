const test = require('node:test');
const assert = require('node:assert');
const { overlayExtras } = require('../src/window-options');

test('macOS overlay windows are panels so they never tile or tab', () => {
  assert.deepStrictEqual(overlayExtras('darwin'), { type: 'panel' });
});

test('Windows and Linux overlay windows get no extra options', () => {
  assert.deepStrictEqual(overlayExtras('win32'), {});
  assert.deepStrictEqual(overlayExtras('linux'), {});
});
