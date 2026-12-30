// Small rules the pet page uses, kept apart so they can be tested without a
// window. Pure functions, no screen, no timers.
(function (root) {
  const STILL_AFTER_MS = 4000; // how long Mochi stays put after an answer, so a second click still lands

  // Mochi must not drift away while it is waiting for a reply (a reminder, a
  // question), while the pointer is over it or its bubble, or just after an
  // answer. calmUntil is the time (ms) before which it stays put.
  function shouldStayStill({ bubbleSticky = false, pointerOver = false, upset = false, calmUntil = 0, now = Date.now() } = {}) {
    return !!(bubbleSticky || pointerOver || upset || now < calmUntil);
  }

  // The buttons for the company's weekly question: its options, then Skip.
  // Only a sane question (2 to 5 short options) produces buttons.
  // onAnswer(index) is called with the option number, or -1 for Skip.
  function questionActions(q, skipLabel, onAnswer) {
    const options = q && Array.isArray(q.options) ? q.options : [];
    if (options.length < 2 || options.length > 5) return [];
    return [
      ...options.map((label, i) => ({ label: String(label), run: () => onAnswer(i) })),
      { label: skipLabel, run: () => onAnswer(-1) },
    ];
  }

  // What the question bubble says: who is asking, then the question.
  function questionLine(intro, text) {
    return `${String(intro).trim()} ${String(text).trim()}`.trim();
  }

  // One wander step (every 30ms). win: where the window is now; workArea: the
  // display's work area when the walk started; dir: -1 left, 1 right; vy:
  // vertical drift. Returns the new x, y, dir and vy, and moved: false when
  // Mochi only turned this step.
  //
  // It turns back only when heading further out. The window may legitimately
  // sit past the wander limits (dropped at a screen edge, over the Dock or
  // taskbar, restored after a display change). Turning whenever it is out
  // flipped Mochi left/right on every step without moving, a rapid mirror
  // flicker that lasted the whole walk.
  const WANDER_SLACK = 30;
  function wanderStep(win, workArea, dir, vy, speed) {
    const nextX = win.x + dir * speed;
    const nextY = win.y + vy;
    const outLeft = nextX < workArea.x - WANDER_SLACK && dir < 0;
    const outRight = nextX + win.width > workArea.x + workArea.width + WANDER_SLACK && dir > 0;
    if (outLeft || outRight) return { x: win.x, y: win.y, dir: -dir, vy, moved: false };
    if (nextY < workArea.y - WANDER_SLACK && vy < 0) return { x: win.x, y: win.y, dir, vy: -vy, moved: false };
    // Over the taskbar or Dock: drift along it.
    if (nextY + win.height > workArea.y + workArea.height && vy > 0) return { x: win.x, y: win.y, dir, vy: 0, moved: false };
    return { x: nextX, y: nextY, dir, vy, moved: true };
  }

  root.PetRules = { shouldStayStill, questionActions, questionLine, wanderStep, STILL_AFTER_MS };
  if (typeof module !== 'undefined') module.exports = root.PetRules;
})(typeof window !== 'undefined' ? window : globalThis);
