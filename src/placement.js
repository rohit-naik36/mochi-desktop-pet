// Where the pet window may sit. The window is tall (room above the buddy for
// speech bubbles) but the buddy is only the bottom BUDDY_H of it, so the
// window may hang above the work area as long as the buddy stays on screen.
// Pure maths, no Electron, so it can be tested.
(function (root) {
  const BUDDY_H = 120; // visible buddy (stage) height at the bottom of the window
  const SIDE_SLACK = 40;

  // x, y: where the caller wants the (un-flipped) window. Returns the clamped
  // position and whether the bubble must go below the buddy: when the window
  // top is above the work area a bubble above the buddy would be cut off, so
  // the window is shifted down and drawn flipped (buddy on top, bubble below).
  function place(x, y, wa, winW, winH) {
    const nx = Math.min(Math.max(Math.round(x), wa.x - SIDE_SLACK), wa.x + wa.width - winW + SIDE_SLACK);
    const ny = Math.min(Math.max(Math.round(y), wa.y - (winH - BUDDY_H)), wa.y + wa.height - winH);
    const flipped = ny < wa.y;
    return { x: nx, y: ny, flipped, shift: flipped ? winH - BUDDY_H : 0 };
  }

  root.Placement = { place, BUDDY_H };
  if (typeof module !== 'undefined') module.exports = root.Placement;
})(typeof window !== 'undefined' ? window : globalThis);
