const test = require('node:test');
const assert = require('node:assert');
const { place } = require('../src/placement.js');

const wa = { x: 0, y: 0, width: 1920, height: 1040 };
const W = 220, H = 260;

test('a window fully on screen is left alone', () => {
  const p = place(500, 300, wa, W, H);
  assert.deepStrictEqual([p.x, p.y, p.flipped, p.shift], [500, 300, false, 0]);
});

test('the buddy can reach the very top: window may hang above the work area', () => {
  const p = place(500, -5000, wa, W, H);
  assert.strictEqual(p.y, -(H - 120)); // buddy top edge at the work area top
  assert.ok(p.flipped);
  assert.strictEqual(p.shift, H - 120);
  assert.strictEqual(p.y + p.shift, 0); // flipped window starts on screen
});

test('the bubble flips only when the window top is above the work area', () => {
  assert.ok(!place(0, 0, wa, W, H).flipped);
  assert.ok(place(0, -1, wa, W, H).flipped);
});

test('bottom clamp is unchanged: window bottom stays on the work area', () => {
  const p = place(500, 5000, wa, W, H);
  assert.strictEqual(p.y, wa.y + wa.height - H);
  assert.ok(!p.flipped);
});

test('side clamp keeps 40px slack and respects a work area offset', () => {
  const w2 = { x: 1920, y: 30, width: 1280, height: 720 };
  assert.strictEqual(place(-9999, 100, w2, W, H).x, 1920 - 40);
  assert.strictEqual(place(9999, 100, w2, W, H).x, 1920 + 1280 - W + 40);
  assert.strictEqual(place(2000, -9999, w2, W, H).y, 30 - 140);
});

test('coordinates are rounded to whole pixels', () => {
  const p = place(10.6, 20.4, wa, W, H);
  assert.deepStrictEqual([p.x, p.y], [11, 20]);
});
