// First-run tour: when it may show, and what it says. Pure: no Electron, no
// clock, no network, so it can be unit-tested. The demo app has its own tour
// (src/demo/) and never uses this one.

// Short and plain. No health or therapy claims.
const STEPS = [
  { id: 'meet', title: 'Hi, I live here now', text: 'I sit on your desktop. Drag me anywhere, and click me to say hello.' },
  { id: 'menu', title: 'Right-click for everything', text: 'Right-click me (or use the tray icon) for settings, games, your name, language and quiet time.' },
  { id: 'reminders', title: 'Gentle reminders', text: 'I nudge you about water, stretching and breaks. Tell me to be quiet any time, and I hold back during calls.' },
  { id: 'worry', title: 'A place for a worry', text: 'Feed me a worry from the menu when something is on your mind. It stays on this computer.' },
];

// Load-time decision, made once from the saved state.
//   tourDone: true = finished or skipped, false = still to show,
//   null/undefined = never decided.
// A first run (the name was never asked) gets the tour. Anyone who already
// answered the name question before this feature existed does not.
function initialTourState(saved) {
  if (saved && saved.tourDone === true) return true;
  if (saved && saved.tourDone === false) return false;
  const answered = !!saved && typeof saved.userName === 'string';
  return answered; // true = nothing to show; false = fresh install, show it
}

// Should the tour open right now?
//   demo: the demo app (own tour, so the tour is never shown twice).
//   noticeOpen: the one-time Mac update notice is on screen.
function shouldStartTour({ demo, tourDone, userName, petGender, noticeOpen, tourOpen } = {}) {
  if (demo || tourDone !== false || noticeOpen || tourOpen) return false;
  if (typeof userName !== 'string') return false; // name question not answered or skipped yet
  if (!petGender) return false; // the buddy-gender question follows the name
  return true;
}

module.exports = { STEPS, initialTourState, shouldStartTour };
