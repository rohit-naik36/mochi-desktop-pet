const test = require('node:test');
const assert = require('node:assert');
const { place, bubbleInsets } = require('../src/placement.js');

// A 1920x1080 display with a 40px taskbar at the bottom.
const sb = { x: 0, y: 0, width: 1920, height: 1080 };
const wa = { x: 0, y: 0, width: 1920, height: 1040 };
const W = 220, H = 260;
const SIDE = (W - 120) / 2; // empty window either side of the buddy

test('a window fully on screen is left alone', () => {
  const p = place(500, 300, wa, W, H, sb);
  assert.deepStrictEqual([p.x, p.y, p.flipped, p.shift, p.clipLeft, p.clipRight], [500, 300, false, 0, 0, 0]);
});

test('the buddy can reach the very top: window may hang above the work area', () => {
  const p = place(500, -5000, wa, W, H, sb);
  assert.strictEqual(p.y, -(H - 120)); // buddy top edge at the work area top
  assert.ok(p.flipped);
  assert.strictEqual(p.shift, H - 120);
  assert.strictEqual(p.y + p.shift, 0); // flipped window starts on screen
});

test('the bubble flips only when the window top is above the work area', () => {
  assert.ok(!place(0, 0, wa, W, H, sb).flipped);
  assert.ok(place(0, -1, wa, W, H, sb).flipped);
});

test('the buddy can be dragged down over the taskbar to the screen bottom', () => {
  const p = place(500, 5000, wa, W, H, sb);
  assert.strictEqual(p.y, sb.height - H); // window (and buddy) bottom at the screen bottom
  assert.ok(p.y + H > wa.y + wa.height); // past the work area, over the taskbar
  assert.ok(!p.flipped);
});

test('the buddy can reach the left and right screen edges', () => {
  const left = place(-9999, 300, wa, W, H, sb);
  assert.strictEqual(left.x, -SIDE); // buddy's left edge at x = 0
  assert.strictEqual(left.x + SIDE, sb.x);
  const right = place(9999, 300, wa, W, H, sb);
  assert.strictEqual(right.x + W - SIDE, sb.x + sb.width); // buddy's right edge at the screen edge
});

test('the part of the window off screen is reported for the bubble', () => {
  const right = place(9999, 300, wa, W, H, sb);
  assert.deepStrictEqual([right.clipLeft, right.clipRight], [0, SIDE]);
  const left = place(-9999, 300, wa, W, H, sb);
  assert.deepStrictEqual([left.clipLeft, left.clipRight], [SIDE, 0]);
  const partly = place(1920 - W + 20, 300, wa, W, H, sb);
  assert.deepStrictEqual([partly.clipLeft, partly.clipRight], [0, 20]);
});

test('without screen bounds the work area is used for every edge', () => {
  const p = place(500, 5000, wa, W, H);
  assert.strictEqual(p.y, wa.y + wa.height - H);
});

test('edges follow a second display with an offset and a side taskbar', () => {
  const sb2 = { x: 1920, y: 0, width: 1280, height: 720 };
  const wa2 = { x: 1980, y: 30, width: 1220, height: 690 }; // taskbar on the left, menu bar on top
  assert.strictEqual(place(-9999, 100, wa2, W, H, sb2).x, 1920 - SIDE); // over the side taskbar
  assert.strictEqual(place(9999, 100, wa2, W, H, sb2).x, 1920 + 1280 - W + SIDE);
  assert.strictEqual(place(2000, -9999, wa2, W, H, sb2).y, 30 - 140); // top still uses the work area
  assert.strictEqual(place(2000, 9999, wa2, W, H, sb2).y, 720 - H);
});

test('coordinates are rounded to whole pixels', () => {
  const p = place(10.6, 20.4, wa, W, H, sb);
  assert.deepStrictEqual([p.x, p.y], [11, 20]);
});

test('the bubble keeps its usual margins when the window is on screen', () => {
  assert.deepStrictEqual(bubbleInsets(0, 0, W), { left: 8, right: 8, tail: W / 2 - 8 });
});

test('the bubble moves in from an edge and its tail still points at the buddy', () => {
  for (const [l, r] of [[0, SIDE], [SIDE, 0], [0, 20], [33, 0]]) {
    const b = bubbleInsets(l, r, W);
    assert.ok(b.left >= l, 'bubble starts on screen');
    assert.ok(W - b.right <= W - r, 'bubble ends on screen');
    assert.strictEqual(b.left + b.tail, W / 2, 'tail over the buddy centre');
    assert.ok(W - b.left - b.right >= 120, 'bubble stays readable');
  }
});
