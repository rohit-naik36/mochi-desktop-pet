// Where the pet window may sit. The window is tall (room above the buddy for
// speech bubbles) and wider than the buddy, which is only the bottom-centre
// BUDDY_W x BUDDY_H of it. So the window may hang off the screen as long as
// the buddy itself stays on the display. Pure maths, no Electron, so it can
// be tested.
(function (root) {
  const BUDDY_W = 120; // visible buddy (stage) width, centred in the window
  const BUDDY_H = 120; // visible buddy (stage) height at the bottom of the window
  const BUBBLE_INSET = 8; // the bubble's normal left/right margin in the window

  // x, y: where the caller wants the (un-flipped) window.
  // wa: the display's work area (screen minus taskbar, Dock or menu bar).
  // screenBounds: the whole display. Optional; defaults to the work area.
  //
  // The buddy may go right up to the display's sides and bottom edge, over
  // the taskbar or Dock, like any other window you can drag there. Its top
  // stays inside the work area: when the window top is above the work area a
  // bubble above the buddy would be cut off, so the window is shifted down
  // and drawn flipped (buddy on top, bubble below).
  //
  // Also returns clipLeft / clipRight: how many pixels of the window are off
  // the display on each side, so the bubble can move in and stay on screen.
  function place(x, y, wa, winW, winH, screenBounds) {
    const sb = screenBounds || wa;
    const sideMargin = (winW - BUDDY_W) / 2; // empty window either side of the buddy
    const minX = sb.x - sideMargin;
    const maxX = sb.x + sb.width - winW + sideMargin;
    const nx = Math.round(Math.min(Math.max(x, minX), maxX));
    const minY = wa.y - (winH - BUDDY_H);
    const maxY = Math.max(minY, sb.y + sb.height - winH);
    const ny = Math.round(Math.min(Math.max(y, minY), maxY));
    const flipped = ny < wa.y;
    const clipLeft = Math.max(0, sb.x - nx);
    const clipRight = Math.max(0, nx + winW - (sb.x + sb.width));
    return { x: nx, y: ny, flipped, shift: flipped ? winH - BUDDY_H : 0, clipLeft, clipRight };
  }

  // Where the speech bubble goes inside the window so none of it is off the
  // display, and where its tail sits so it still points at the buddy.
  // Returns left/right insets in px and the tail's x inside the bubble.
  function bubbleInsets(clipLeft, clipRight, winW) {
    const left = BUBBLE_INSET + (clipLeft || 0);
    const right = BUBBLE_INSET + (clipRight || 0);
    const tail = winW / 2 - left; // buddy centre, measured from the bubble's left edge
    return { left, right, tail };
  }

  root.Placement = { place, bubbleInsets, BUDDY_W, BUDDY_H };
  if (typeof module !== 'undefined') module.exports = root.Placement;
})(typeof window !== 'undefined' ? window : globalThis);
