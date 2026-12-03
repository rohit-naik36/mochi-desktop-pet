// First-run tour: when it may show, and what it says. Pure: no Electron, no
// clock, no network, so it can be unit-tested. The demo app has its own tour
// (src/demo/) and never uses this one.

// Short and plain. No health or therapy claims. Mac users have no right-click
// by default and no Dock icon, so the Mac wording teaches Control-click and the
// menu bar. Labels match the real menu ("Bring pet back", "Quit").
const MEET = { id: 'meet', title: 'Hi, I live here now', text: 'I sit on your desktop. Drag me anywhere, and click me to say hello.' };
const FEED = { id: 'feed', title: 'Snacks', text: 'Double-click me to give me a treat.' };
const REMINDERS = { id: 'reminders', title: 'Gentle reminders', text: 'I nudge you about water, stretching and breaks. Tell me to be quiet any time, and I hold back during calls.' };

const MAC_STEPS = [
  MEET,
  { id: 'menu', title: 'Control-click for everything', text: 'Hold Control and click me, or click me with two fingers on your trackpad. That opens my menu: settings, games, your name, language and quiet time.' },
  { id: 'find', title: 'Find me in the menu bar', text: 'I have no Dock icon. Look for my little face in the menu bar at the top of your screen. It has the same menu, plus Bring pet back if I wander off, and Quit.' },
  FEED,
  REMINDERS,
  { id: 'worry', title: 'A place for a worry', text: 'Control-click me and choose Feed me a worry when something is on your mind. It stays on this Mac.' },
];

const WIN_STEPS = [
  MEET,
  { id: 'menu', title: 'Right-click for everything', text: 'Right-click me (or the Mochi icon by the clock) for settings, games, your name, language and quiet time.' },
  { id: 'find', title: 'Find me by the clock', text: 'If I wander off, use Bring pet back from the Mochi icon by the clock. Quit is there too.' },
  FEED,
  REMINDERS,
  { id: 'worry', title: 'A place for a worry', text: 'Right-click me and choose Feed me a worry when something is on your mind. It stays on this PC.' },
];

function stepsFor(platform) {
  return platform === 'darwin' ? MAC_STEPS : WIN_STEPS;
}
const STEPS = stepsFor('win32');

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

module.exports = { STEPS, stepsFor, initialTourState, shouldStartTour };
