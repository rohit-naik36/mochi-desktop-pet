const petEl = document.getElementById('pet');
const fx = document.getElementById('fx');
const bubble = document.getElementById('bubble');
const bubbleText = document.getElementById('bubble-text');
const bubbleActions = document.getElementById('bubble-actions');

let S = null;              // persisted state from main
let mode = 'idle';         // idle | walk | sleep | happy | eat | stretch
let dir = 1;               // 1 = right, -1 = left
let vy = 0;                // vertical drift while wandering
let modeUntil = 0;
let dragging = null;
let bubbleTimer = null;
let bubbleSticky = false;
let overPet = false, overBubble = false; // where the pointer is
let pointerOver = false;  // the pointer is on Mochi or its bubble
let calmUntil = 0;        // stay put until then (just after an answer)
let questionOpen = null;  // id of the company question being asked, if any
const timers = {};

const MIN = 60_000;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v) => Math.max(0, Math.min(100, v));
// The user's name, for friendlier lines. ", Rohit" / "" and "Rohit" / "friend".
const n = () => (S && S.userName ? ', ' + S.userName : '');
// T('water.lines') -> a line in the chosen language with name/pet filled in.
const T = (key, extra = {}) => window.I18N.t((S && S.lang) || 'en', key, { name: S && S.userName, pet: S && S.name, gender: S && S.petGender, skin: S && S.skin, ...extra });

// ---------- rendering ----------

function setMode(m, ms) {
  mode = m;
  modeUntil = Date.now() + (ms ?? 0);
  petEl.className = m;
  if (dir < 0) petEl.classList.add('facing-left');
  if (S && S.happiness < 30 && m !== 'sleep') petEl.classList.add('sad');
}

function float(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.textContent = text;
  el.style.left = rand(30, 80) + 'px';
  el.style.top = rand(0, 30) + 'px';
  fx.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function say(text, { actions = [], ms = 6000, sticky = false, input = null } = {}) {
  // A reminder or question is waiting for an answer: small talk (after a
  // drag, a pat, a nap) must not replace it. Show a sparkle instead.
  if (bubbleSticky && !sticky && !bubble.classList.contains('hidden')) { float(pick(['✨', '💛'])); return; }
  clearTimeout(bubbleTimer);
  questionOpen = null; // a new bubble replaces any open question
  bubbleText.textContent = text;
  bubbleActions.innerHTML = '';
  bubble.querySelector('input')?.remove();
  if (input) {
    const field = document.createElement('input');
    field.placeholder = input.placeholder || '';
    field.maxLength = input.maxLength || 30;
    field.value = input.value || '';
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && field.value.trim()) { hideBubble(true); input.onSubmit(field.value.trim()); }
      if (e.key === 'Escape') hideBubble(true);
    });
    bubbleText.after(field);
    window.pet.focus();
    setTimeout(() => field.focus(), 60);
    actions = [{ label: input.button || 'Save', primary: true, keepOpen: true, run: () => { if (field.value.trim()) { hideBubble(true); input.onSubmit(field.value.trim()); } else field.focus(); } }, ...actions];
  }
  for (const a of actions) {
    const b = document.createElement('button');
    b.textContent = a.label;
    if (a.primary) b.className = 'primary';
    b.onclick = (e) => { e.stopPropagation(); if (!a.keepOpen) hideBubble(true); a.run && a.run(); };
    bubbleActions.appendChild(b);
  }
  bubble.classList.remove('hidden');
  bubbleSticky = sticky;
  if (mode === 'idle') { petEl.classList.add('talk'); setTimeout(() => petEl.classList.remove('talk'), 900); }
  if (!sticky) bubbleTimer = setTimeout(() => hideBubble(), ms);
}

function hideBubble(force = false) {
  if (bubbleSticky && !force) return;
  if (bubbleSticky) calmUntil = Date.now() + window.PetRules.STILL_AFTER_MS; // a second click should still land
  bubbleSticky = false;
  questionOpen = null;
  overBubble = false; pointerOver = overPet; // a hidden bubble can't be hovered, and no mouseleave comes
  bubble.classList.add('hidden');
}

// ---------- stats ----------

function change(delta) {
  for (const k of Object.keys(delta)) S[k] = clamp(S[k] + delta[k]);
  window.pet.save({ happiness: S.happiness, hunger: S.hunger, energy: S.energy });
}

function catchUpWhileAway() {
  const awayMin = Math.min((Date.now() - (S.lastSeen || Date.now())) / MIN, 12 * 60);
  if (awayMin > 1) {
    S.hunger = clamp(S.hunger + awayMin / 10);
    S.happiness = clamp(S.happiness - awayMin / 15);
    S.energy = clamp(S.energy + awayMin / 5);
  }
}

// Every minute: get a little hungrier, a little lonelier.
function minuteTick() {
  const sleeping = mode === 'sleep';
  change({
    hunger: 1 / 6,
    happiness: S.hunger > 70 ? -0.6 : -0.2,
    energy: sleeping ? 4 : -0.3,
  });
  dailyCheckIns();
  scheduleTick();
  if (asleep || focusUntil > Date.now() || hushed()) return; // no tummy grumbles while you sleep, focus or talk
  if (S.hunger > 75 && !bubbleSticky && Math.random() < 0.15) {
    say(T('hungry'), { actions: [{ label: T('feedBtn'), primary: true, run: feed }, { label: T('laterBtn') }], sticky: true });
  }
}

// ---------- interactions ----------

function feed() {
  if (asleep) return sleepyNo();
  setMode('eat', 2200);
  for (let i = 0; i < 3; i++) setTimeout(() => float(pick(['🍙', '🍓', '🐟', '🍪'])), i * 350);
  change({ hunger: -35, happiness: 6 });
  window.pet.track('feed');
  setTimeout(() => say(T('fed')), 1200);
}

function play() {
  if (asleep) return sleepyNo();
  setMode('happy', 1200);
  for (let i = 0; i < 4; i++) setTimeout(() => float(pick(['⭐', '🎾', '✨'])), i * 200);
  change({ happiness: 12, energy: -8 });
  say(pick(['Wheee!', 'Again! Again!', 'Best. Coworker. Ever.']));
}

function petIt() {
  if (mode === 'sleep') {
    say(T('sleepyPet'), { ms: 3000 });
    float('💤', 'zzz');
    return;
  }
  if (focusUntil > Date.now()) { float('🤫'); say(T('focusShh'), { ms: 2500 }); return; }
  setMode('happy', 1000);
  float('❤️'); setTimeout(() => float('💕'), 200);
  change({ happiness: 4 });
  window.pet.track('pet');
  if (Math.random() < 0.35) say(T('petted'), { ms: 3500 });
}

function sleep() {
  setMode('sleep', rand(3, 6) * MIN);
  say(T('nap'), { ms: 2500 });
}

// Gains from the play room.
window.pet.onReward(({ delta }) => change(delta));

window.pet.onAction((a) => {
  if (a === 'feed') feed();
  else if (a === 'play') play();
  else if (a === 'sleep') sleep();
  else if (a === 'pet') petIt();
  else if (a === 'play-opened') { setMode('happy', 900); hideBubble(true); }
  else if (a === 'play-closed') say(T('playClosed'), { ms: 3500 });
  else if (a === 'switched') { setMode('happy', 900); say(T('switched'), { ms: 3500 }); }
  else if (a === 'back-from-hiding') { setMode('idle', 3000); say(T('backFromHiding'), { ms: 6000 }); }
  else if (a === 'ask-name') askName(true);
  else if (a === 'focus-25' || a === 'focus-50') startFocus(+a.slice(6));
  else if (a === 'focus-stop') stopFocus();
  else if (a === 'mood') askMood();
  else if (a === 'gratitude') askGratitude();
  else if (a === 'big-call') bigCall();
  else if (a.startsWith('demo-nudge-') && NUDGES[a.slice(11)]) fireNudge(a.slice(11)); // sent by the demo app only
  else if (a.startsWith('app-') && !bubbleSticky && !hushed() && !asleep) { setMode('happy', 900); say(T('apps.' + a.slice(4)), { ms: 8000 }); }
  else if (a.startsWith('sneaky-') && !bubbleSticky && !hushed()) { float('👀'); say(T('sneaky.' + a.slice(7)), { ms: 7000 }); }
  else if (a === 'schedule-changed') {
    if (asleep === 'bed' && (S.schedule === 'night' || !inBedtime())) wakeUp(0);
    setMode('happy', 1200);
    say(S.schedule === 'night' ? T('nightShiftOn') : T('scheduleDay', { count: bedLabel(S.bedtime ?? 23) }), { ms: 6000 });
  }
  else if (a === 'gender-changed') { setMode('happy', 1200); float('💛'); say(T('genderSaved.' + S.petGender), { ms: 4000 }); }
});

// ---------- Mochi for Teams: campaigns and the weekly question ----------

// Only when Mochi isn't busy: no reminder waiting, no focus session, not on
// a call, not asleep and someone is at the desk. Main is told either way.
function companyBusy() {
  return bubbleSticky || upsetKey || focusUntil > Date.now() || hushed() || asleep || idleSec >= 5 * 60;
}

const CAMPAIGN_GO = {
  stretch: () => setMode('stretch', 3200),
  gratitude: () => askGratitude(),
  worry: () => window.pet.openPlay('worry'),
  breathe: () => window.pet.openPlay('breathe'),
};

window.pet.onCompany((m) => {
  const shown = !companyBusy();
  window.pet.companyShown(m.kind, m.id, shown);
  if (!shown) return;
  if (mode === 'sleep') setMode('idle', 0);
  setMode('happy', 1200);
  if (m.kind === 'question') {
    // Asked and answered right here: one tap, then Mochi says thanks. The
    // Mochi for Teams window only shows the answer afterwards.
    const actions = window.PetRules.questionActions(m, T('company.skip'), (a) => {
      window.pet.companyAnswer(m.id, a);
      say(T(a < 0 ? 'company.skipped' : 'company.thanks'), { ms: 6000 });
      setMode('happy', 1200);
    });
    if (!actions.length) return;
    say(window.PetRules.questionLine(T('company.asking', { text: m.company }), m.text), { sticky: true, actions });
    questionOpen = m.id;
    // Not answered after a minute and a half: step aside; Mochi asks again later.
    setTimeout(() => { if (questionOpen === m.id && bubbleSticky) hideBubble(true); }, 90_000);
  } else {
    // The company's own note the first time, Mochi's line on other days.
    const go = CAMPAIGN_GO[m.action];
    say(m.note ? `${T('company.from', { text: m.company })} ${m.note}` : m.text,
      { ms: 12000, actions: go ? [{ label: T('company.go.' + m.action), primary: true, run: go }] : [] });
  }
});

// ---------- reminders ----------

const UPSET_AFTER_MIN = 3; // ignore a reminder this long and Mochi gets upset

const NUDGES = {
  water: { every: () => S.waterEveryMin },
  stretch: { every: () => S.stretchEveryMin, anim: 'stretch' },
  eyes: { every: () => S.eyesEveryMin },
};

const upsetTimers = {};
let upsetKey = null;

function scheduleNudge(key, delayMin) {
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => fireNudge(key), delayMin * MIN);
}

function nudgeButtons(key) {
  return [
    { label: T('doneBtn'), primary: true, run: () => nudgeDone(key) },
    { label: T('snoozeBtn'), run: () => nudgeSnoozed(key) },
  ];
}

function fireNudge(key) {
  const nd = NUDGES[key];
  if (!S.nudges[key]) return scheduleNudge(key, nd.every());
  if (bubbleSticky || upsetKey) return scheduleNudge(key, 2); // don't stack reminders
  if (focusUntil > Date.now()) return scheduleNudge(key, (focusUntil - Date.now()) / MIN + 1); // wait for the break
  if (hushed()) return scheduleNudge(key, 3); // on a call or in silent mode: try again after
  if (asleep) return scheduleNudge(key, nd.every()); // you're away or it's bedtime
  if (idleSec >= 5 * 60) return scheduleNudge(key, 5); // nobody at the desk right now
  if (mode === 'sleep') setMode('idle', 0);
  if (nd.anim) setMode(nd.anim, 3200);
  say(T(key + '.lines'), { sticky: true, actions: nudgeButtons(key) });
  window.pet.insight('shown', key);
  clearTimeout(upsetTimers[key]);
  upsetTimers[key] = setTimeout(() => getUpset(key), UPSET_AFTER_MIN * MIN);
  scheduleNudge(key, nd.every());
}

// Ignored for too long: float to the middle of the screen and puff up.
function getUpset(key) {
  if (upsetKey) return;
  upsetKey = key;
  window.pet.glideCenter();
  setMode('upset', Infinity);
  say(T(key + '.upset'), { sticky: true, actions: nudgeButtons(key) });
  // Each buddy sulks its own way: Mochi quietly, Cinder in sparks, Mist in sighs, Dusk in dimmed stars, Hope with a hopeful little pout.
  const puffs = { smoke: ['😶', '💧', '…'], cinder: ['🔥', '💢', '💥', '😤'], mist: ['🌫️', '…', '💨'], dusk: ['🌑', '💫', '😤'], hope: ['🥺', '💗', '…'] }[S.skin] || ['💢', '😤', '💨'];
  const every = { cinder: [500, 900], mist: [1800, 2600] }[S.skin] || [900, 1600];
  const huff = () => { if (upsetKey) { float(pick(puffs), 'huff'); setTimeout(huff, rand(...every)); } };
  huff();
}

function calmDown() {
  if (!upsetKey) return false;
  upsetKey = null;
  setTimeout(() => window.pet.glideHome(), 2600);
  return true;
}

function nudgeDone(key) {
  clearTimeout(upsetTimers[key]);
  calmDown();
  setMode('happy', 2000);
  for (let i = 0; i < 6; i++) setTimeout(() => float(pick(['🎉', '✨', '🌟', '💛'])), i * 160);
  change({ happiness: 8 });
  window.pet.track(key);
  say(T(key + '.done'), { ms: 3500 });
}

function nudgeSnoozed(key) {
  window.pet.insight('snoozed', key);
  clearTimeout(upsetTimers[key]);
  const wasUpset = calmDown();
  setMode('idle', 3000);
  if (wasUpset) say(T('snoozedGrumpy'), { ms: 2500 });
  scheduleNudge(key, 10);
}

// ---------- calls and silent mode ----------

// On a call (the mic or camera is in use) or in silent mode, Mochi fades and
// holds every reminder and line until it's over. Nothing about the call is
// seen or heard; main only says "in use" or not.
let onCall = false;
let quietUntil = 0;
let bigCallAt = 0;
function hushed() { return onCall || quietUntil > Date.now(); }

// Near the top of the screen the buddy is drawn on top and the bubble below.
window.pet.onFlip((f) => document.body.classList.toggle('flip', !!f));
// Next to a screen edge part of the window is off screen: move the bubble in
// so all of it shows, with its tail still pointing at the buddy.
window.pet.onClip((c) => {
  const b = window.Placement.bubbleInsets(c && c.left, c && c.right, window.innerWidth);
  bubble.style.left = b.left + 'px';
  bubble.style.right = b.right + 'px';
  bubble.style.setProperty('--tail-x', b.tail + 'px');
});

window.pet.onQuiet((q) => {
  const was = onCall;
  onCall = !!q.call;
  quietUntil = q.until || 0;
  document.body.classList.toggle('hushed', hushed());
  if (hushed() && (!was || q.manual === 'on')) {
    if (upsetKey) calmDown();
    hideBubble(true);
    if (q.manual === 'on') { float('🤫'); }
  }
  if (q.manual === 'off') say(T('silentEnd'), { ms: 3500 });
  if (was && !onCall && !hushed()) afterCall(q.endedMin || 0);
});

function afterCall(min) {
  if (Date.now() - bigCallAt < 3 * H) {
    bigCallAt = 0;
    const reply = (k) => () => say(T('bigCallHow.' + k), k === 'tough'
      ? { sticky: true, actions: [{ label: T('menu.worry'), primary: true, run: () => window.pet.openPlay('worry') }, { label: T('okay') }] }
      : { ms: 5000 });
    return say(T('bigCallAsk'), { sticky: true, actions: [
      { label: '😄', run: reply('great') }, { label: '😐', run: reply('okay') }, { label: '😞', run: reply('tough') },
    ] });
  }
  if (min >= 20) {
    setMode('stretch', 2000);
    say(T('callDone', { count: min }), { sticky: true, actions: [
      { label: T('stretchNow'), primary: true, run: () => nudgeDone('stretch') },
      { label: T('laterBtn') },
    ] });
  }
}

function bigCall() {
  bigCallAt = Date.now();
  setMode('happy', 1500);
  float('⭐');
  say(T('bigCallPep'), { sticky: true, actions: [
    { label: T('breathe1'), primary: true, run: () => window.pet.openPlay('breathe') },
    { label: T('gotThis'), run: () => { float('💪'); say(T('gotThisReply'), { ms: 3500 }); } },
  ] });
}

// ---------- focus with me ----------

// A Pomodoro-style timer. Mochi stays quiet (no chatter, reminders wait),
// shows the time left under itself, and celebrates when it's break time.
let focusUntil = 0;
let focusMin = 0;
let breakUntil = 0;
const pill = document.getElementById('focus-pill');

function startFocus(min, resumeUntil = 0) {
  focusMin = min;
  focusUntil = resumeUntil || Date.now() + min * MIN;
  breakUntil = 0;
  window.pet.save({ focusUntil, focusMin });
  if (!resumeUntil) {
    setMode('happy', 1200);
    float('🛡️');
    say(T('focusStart', { count: min }), { ms: 4000 });
  }
}

function stopFocus() {
  focusUntil = 0;
  breakUntil = 0;
  window.pet.save({ focusUntil: 0 });
  say(T('focusStopped'), { ms: 3500 });
}

function endFocus() {
  focusUntil = 0;
  window.pet.save({ focusUntil: 0 });
  window.pet.track('focus');
  change({ happiness: 10 });
  setMode('happy', 2500);
  for (let i = 0; i < 8; i++) setTimeout(() => float(pick(['🎉', '✨', '🌟', '🏆', '💛'])), i * 150);
  say(T('focusDone', { count: focusMin }), {
    sticky: true,
    actions: [
      { label: T('breakBtn'), primary: true, run: () => { breakUntil = Date.now() + 5 * MIN; say(T('breakStart'), { ms: 4000 }); } },
      { label: T('keepGoing'), run: () => startFocus(focusMin) },
    ],
  });
}

function mmss(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

setInterval(() => {
  const now = Date.now();
  if (focusUntil && now >= focusUntil) endFocus();
  if (breakUntil && now >= breakUntil) {
    breakUntil = 0;
    say(T('breakOver'), { sticky: true, actions: [{ label: T('focusAgain'), primary: true, run: () => startFocus(25) }, { label: T('notNow') }] });
  }
  const text = focusUntil ? '🛡️ ' + mmss(focusUntil - now) : breakUntil ? '☕ ' + mmss(breakUntil - now) : '';
  pill.textContent = text;
  pill.classList.toggle('hidden', !text);
}, 500);

// ---------- mood and gratitude ----------

const today = () => window.Progress.dayKey();

// Once a day Mochi asks how you feel (late morning onwards), and in the
// evening asks for one good thing. Both can also be opened from the menu.
let startedAt = Date.now();
function dailyCheckIns() {
  if (bubbleSticky || upsetKey || focusUntil > Date.now() || hushed() || mode === 'sleep') return;
  if (Date.now() - startedAt < 10 * MIN) return; // let them settle in first
  const h = new Date().getHours();
  const moods = S.moods || {};
  const jar = S.gratitude || [];
  if (h >= 10 && h < 21 && !moods[today()]) askMood();
  else if (h >= 18 && h < 23 && !jar.some((g) => g.d === today()) && moods[today()]) askGratitude();
}

function askMood() {
  const faces = ['😞', '🙁', '😐', '🙂', '😄'];
  say(T('moodAsk'), {
    sticky: true,
    actions: faces.map((f, i) => ({ label: f, run: () => saveMood(i + 1) })),
  });
}

function saveMood(score) {
  S.moods = { ...(S.moods || {}), [today()]: score };
  window.pet.save({ moods: S.moods });
  window.pet.track('mood');
  window.pet.insight('mood', score);
  setMode(score >= 4 ? 'happy' : 'idle', 1500);
  if (score >= 4) float(pick(['☀️', '💛', '✨']));
  const jar = S.gratitude || [];
  if (score <= 2) {
    say(T('moodReply.' + score), {
      sticky: true,
      actions: [
        { label: T('menu.worry'), primary: true, run: () => window.pet.openPlay('worry') },
        { label: T('breatheWithMe'), run: () => window.pet.openPlay('breathe') },
        { label: T('okay') },
      ],
    });
    // On a rough day, give back one good thing they saved before.
    if (jar.length) setTimeout(() => { if (!bubbleSticky) say(T('gratitudeBack', { text: pick(jar).t }), { ms: 8000 }); }, 9000);
  } else {
    say(T('moodReply.' + score), { ms: 5000 });
  }
}

function askGratitude() {
  say(T('gratitudeAsk'), {
    sticky: true,
    input: { placeholder: T('gratitudePlaceholder'), button: T('save'), maxLength: 120, onSubmit: (text) => {
      S.gratitude = [...(S.gratitude || []), { d: today(), t: text }].slice(-365);
      window.pet.save({ gratitude: S.gratitude });
      window.pet.track('gratitude');
      setMode('happy', 1500);
      float('🫙'); setTimeout(() => float('💛'), 250);
      say(T('gratitudeSaved', { count: S.gratitude.length }), { ms: 4500 });
    } },
    actions: [{ label: T('notNow') }],
  });
}

// ---------- sleep schedule ----------

// Mochi keeps your hours. On a day schedule it goes to bed at bedtime (11pm
// unless you pick another time). If you're still busy at the computer a while
// later, it asks whether you work nights; on night shifts it simply sleeps
// whenever you're away for long and wakes when you're back. After a real
// sleep it asks how you slept and gives you something nice for the day.
const H = 60 * MIN;
const IDLE_NAP_MIN = 30;   // nobody at the desk this long: doze off
const LONG_SLEEP_H = 3;    // away this long: that was a proper sleep
const ASK_AFTER_MIN = 10;  // still busy this long after Mochi's bedtime: ask about it
let asleep = null;         // null | 'bed' (for the night) | 'away' (you left)
let idleSec = 0;           // seconds since the last mouse or keyboard input
let awaySince = 0;
let lastPoll = Date.now();
let nightBusyMin = 0;
let askingSchedule = false; // the "do you work nights?" question is open
let saidBedtimeSoon = '';
let saidWindDown = '';

const nightKey = () => window.Progress.dayKey(Date.now() - 12 * H); // the evening this night began
function inBedtime(h = new Date().getHours()) {
  const b = S.bedtime ?? 23;
  const w = S.wakeTime ?? 7;
  return b > w ? h >= b || h < w : h >= b && h < w;
}

function sleepyNo() {
  say(T('sleepyPet'), { ms: 3000 });
  float('💤', 'zzz');
}

// Close anything waiting and curl up.
function settle(kind) {
  asleep = kind;
  askingSchedule = false;
  for (const k of Object.keys(upsetTimers)) clearTimeout(upsetTimers[k]);
  if (upsetKey) calmDown();
  hideBubble(true);
  setMode('sleep', Infinity);
  nightBusyMin = 0;
}

function goToBed() {
  settle('bed');
  say(T('goodnight'), { ms: 6000 });
}

function wakeUp(awayMs) {
  const wasAsleep = asleep;
  asleep = null;
  nightBusyMin = 0;
  setMode('happy', 1500);
  for (const k of Object.keys(NUDGES)) scheduleNudge(k, NUDGES[k].every());
  if (awayMs >= LONG_SLEEP_H * H) {
    S.sleepLog = [...(S.sleepLog || []), { from: Date.now() - awayMs, to: Date.now() }].slice(-14);
    window.pet.save({ sleepLog: S.sleepLog });
    askSlept();
  } else if (wasAsleep === 'bed') {
    say(T('morning', { greet: timeGreet() }), { ms: 6000 });
  } else if (awayMs >= IDLE_NAP_MIN * MIN) {
    say(T('welcomeBack'), { ms: 5000 });
  } else if (wasAsleep) {
    say(T('woke'), { ms: 3000 });
  }
}

function askSlept(greet = timeGreet()) {
  setTimeout(() => {
    float('☀️');
    const answer = (key) => () => {
      setMode(key === 'Bad' ? 'idle' : 'happy', 1500);
      say(T('slept' + key + 'Reply'), { ms: 6000 });
      setTimeout(() => { if (!bubbleSticky) say(T('dayBoost'), { ms: 8000 }); }, 6500);
    };
    say(T('sleptAsk', { greet }), {
      sticky: true,
      actions: [
        { label: T('sleptWell'), primary: true, run: answer('Well') },
        { label: T('sleptOkay'), run: answer('Okay') },
        { label: T('sleptBadly'), run: answer('Bad') },
      ],
    });
  }, 1200);
}

function askSchedule() {
  S.askedNight = nightKey();
  window.pet.save({ askedNight: S.askedNight });
  asleep = null;
  askingSchedule = true;
  setMode('idle', 3000);
  float('🦉');
  say(T('askSchedule'), {
    sticky: true,
    actions: [
      { label: T('schedNight'), primary: true, run: () => {
        askingSchedule = false;
        S.schedule = 'night';
        window.pet.save({ schedule: 'night' });
        setMode('happy', 1500);
        float('🦉'); setTimeout(() => float('🌙'), 250);
        say(T('nightShiftOn'), { ms: 8000 });
      } },
      { label: T('schedTonight'), run: () => {
        askingSchedule = false;
        S.stayUp = nightKey();
        window.pet.save({ stayUp: S.stayUp });
        say(T('stayUpTonight'), { ms: 6000 });
      } },
      { label: T('schedSleep'), run: () => { settle('bed'); say(T('backToBed'), { ms: 4000 }); } },
    ],
  });
}

// On night shifts: when you usually go to sleep, judging by the last few
// sleeps (circular average of the start times, so 11pm and 1am give midnight).
function usualSleepMinute() {
  const log = (S.sleepLog || []).slice(-7);
  if (log.length < 2) return null;
  let x = 0, y = 0;
  for (const { from } of log) {
    const d = new Date(from);
    const a = ((d.getHours() * 60 + d.getMinutes()) / 1440) * 2 * Math.PI;
    x += Math.cos(a); y += Math.sin(a);
  }
  return Math.round(((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * 1440);
}

// Once a minute.
function scheduleTick() {
  const now = new Date();
  const h = now.getHours();
  const busy = idleSec < 60;
  if (S.schedule === 'night') {
    const usual = usualSleepMinute();
    const m = h * 60 + now.getMinutes();
    const until = usual === null ? Infinity : (usual - m + 1440) % 1440;
    if (!asleep && busy && until <= 30 && saidWindDown !== window.Progress.dayKey() && !bubbleSticky) {
      saidWindDown = window.Progress.dayKey();
      say(T('windDown'), { ms: 7000 });
    }
    if (asleep === 'bed') asleep = 'away'; // no clock bedtime on night shifts
    return;
  }
  const bed = S.bedtime ?? 23;
  if (!asleep && busy && h === (bed + 23) % 24 && now.getMinutes() >= 45 && saidBedtimeSoon !== nightKey() && !bubbleSticky) {
    saidBedtimeSoon = nightKey();
    say(T('bedtimeSoon'), { ms: 7000 });
  }
  if (inBedtime(h)) {
    if (asleep === 'away') asleep = 'bed';
    else if (!asleep && !askingSchedule && S.stayUp !== nightKey() && !(focusUntil > Date.now())) goToBed();
    else if (asleep === 'bed' && busy && S.askedNight !== nightKey() && ++nightBusyMin >= ASK_AFTER_MIN) askSchedule();
  } else if (asleep === 'bed' && busy) {
    wakeUp(0); // morning, and you're already at it
  }
}

// From main every 15 seconds: how long since the last mouse or keyboard input.
window.pet.onActivity((sec) => {
  if (!S) return;
  const now = Date.now();
  // A long gap between reports means the computer itself was asleep.
  if (now - lastPoll > 5 * MIN && !awaySince) awaySince = lastPoll;
  lastPoll = now;
  idleSec = sec;
  if (sec >= 120) {
    if (!awaySince) awaySince = now - sec * 1000;
    if (!asleep && sec >= IDLE_NAP_MIN * 60 && !(focusUntil > now)) settle('away');
    return;
  }
  if (sec < 60 && awaySince) {
    const awayMs = now - sec * 1000 - awaySince;
    awaySince = 0;
    // Busy at the computer during Mochi's bedtime: stay in bed, the minute
    // check decides whether to ask about night shifts.
    if (asleep === 'bed' && S.schedule !== 'night' && inBedtime()) return;
    if (asleep || awayMs >= IDLE_NAP_MIN * MIN) wakeUp(awayMs);
    else if (awayMs >= 10 * MIN && !bubbleSticky && !(focusUntil > now)) { setMode('happy', 1200); float('👋'); say(T('welcomeBack'), { ms: 4000 }); }
  }
});

const bedLabel = (h) => window.I18N.hourLabel((S && S.lang) || 'en', h);
const timeGreet = () => {
  const h = new Date().getHours();
  return (window.I18N.STRINGS[S.lang || 'en'] || window.I18N.STRINGS.en).timeGreet[h < 12 ? 0 : h < 18 ? 1 : 2];
};

// ---------- achievements ----------

window.pet.onAchievement((id) => {
  const a = window.Progress.ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return;
  setMode('happy', 2000);
  for (let i = 0; i < 6; i++) setTimeout(() => float(pick([a.emoji, '🏆', '✨'])), i * 170);
  // Wait for any open question to be answered first.
  const show = () => (bubbleSticky ? setTimeout(show, 3000) : say(T('achievement', { badge: a.emoji + ' ' + T('badges.' + id + '.name') }), { ms: 6000 }));
  setTimeout(show, 600);
});

// ---------- your name ----------

function askName(changing = false, retry = false) {
  say(retry ? T('notAName') : changing ? T('askNameChange') : T('askName'), {
    sticky: true,
    input: { placeholder: T('namePlaceholder'), value: retry ? '' : S.userName || '', button: T('save'), onSubmit: (name) => {
      if (window.Profanity.analyse(name, S.name).profane) return askName(changing, true);
      S.userName = name;
      window.pet.save({ userName: name });
      setMode('happy', 1200);
      float('💛');
      if (changing) say(T('nameSavedChange'), { ms: 4000 });
      else if (!S.petGender) askGender(() => say(T('nameSaved'), { ms: 7000 }));
      else say(T('nameSaved'), { ms: 7000 });
    } },
    actions: changing ? [{ label: T('cancel') }] : [{ label: T('skip'), run: () => { S.userName = ''; window.pet.save({ userName: '' }); if (!S.petGender) askGender(); } }],
  });
}

// Boy, girl or non-binary: the user decides. It changes how the buddy talks
// about itself in Hindi and Hinglish.
function askGender(then) {
  say(T('askGender'), {
    sticky: true,
    actions: ['male', 'female', 'nonbinary'].map((g) => ({
      label: T('gender.' + g),
      run: () => {
        S.petGender = g;
        window.pet.save({ petGender: g });
        setMode('happy', 1200);
        float('💛');
        say(T('genderSaved.' + g), { ms: 3500 });
        if (then) setTimeout(then, 3600);
      },
    })),
  });
}

// After a move, say something about where it landed: a corner, the top,
// an edge, the middle, a long flight, or "I'm dizzy" after lots of moves.
const recentDrops = [];
async function reactToSpot(distance) {
  const now = Date.now();
  recentDrops.push(now);
  while (recentDrops.length && now - recentDrops[0] > 60_000) recentDrops.shift();
  const { win, workArea: wa } = await window.pet.getBounds();
  const cx = (win.x + win.width / 2 - wa.x) / wa.width;
  const cy = (win.y + win.height / 2 - wa.y) / wa.height;
  const nearX = cx < 0.15 ? 'left' : cx > 0.85 ? 'right' : null;
  const nearY = cy < 0.2 ? 'top' : cy > 0.8 ? 'bottom' : null;
  const h = new Date().getHours();
  let key;
  if (recentDrops.length >= 4) key = 'dizzy';
  else if (distance > 900 && Math.random() < 0.6) key = 'far';
  else if (nearX && nearY) key = 'corner';
  else if (Math.abs(cx - 0.5) < 0.15 && Math.abs(cy - 0.5) < 0.2) key = 'middle';
  else if ((h >= 21 || h < 5) && Math.random() < 0.3) key = 'night';
  else key = Math.random() < 0.75 ? nearY || nearX || 'any' : 'any';
  // Now and then just a little sparkle instead of words, so it never gets old.
  if (key === 'any' && Math.random() < 0.25) return float(pick(['✨', '💛', '☁️']));
  say(T('drop.' + key), { ms: 2600 });
}

function scheduleChatter() {
  setTimeout(() => {
    if (!bubbleSticky && mode !== 'sleep' && !(focusUntil > Date.now()) && !hushed()) {
      const h = new Date().getHours();
      let line;
      if (S.schedule === 'night' && (h >= 22 || h < 6) && Math.random() < 0.5) line = T('nightShiftChatter');
      else if (S.schedule !== 'night' && (h >= 23 || h < 5)) line = T('lateNight');
      else if (h >= 12 && h < 14 && Math.random() < 0.5) line = T('lunch');
      else if (Math.random() < 0.3) {
        say(T('playInvite'), {
          sticky: true,
          actions: [
            { label: T('letsPlay'), primary: true, run: () => window.pet.openPlay() },
            { label: T('notNow') },
          ],
        });
        return scheduleChatter();
      }
      else line = T('chatter');
      say(line, { ms: 5000 });
    }
    scheduleChatter();
  }, rand(...(CHATTY[(S && S.chatty) || 'normal'] || CHATTY.normal)) * MIN);
}

// Minutes between things the buddy says on its own.
const CHATTY = { quiet: [20, 35], normal: [7, 12], chatty: [3, 6] };

// ---------- behaviour loop ----------

let bounds = null;

async function decideNext() {
  if (dragging) return;
  if (stayStill()) return setMode('idle', 1000); // check again in a second
  const tired = S.energy < 25;
  const r = Math.random();
  if (tired && r < 0.5) return sleep();
  const p = pace();
  if (S.walking && r < p.walk) {
    bounds = await window.pet.getBounds();
    // Float off in a random direction, mostly sideways but free to rise or sink.
    dir = Math.random() < 0.5 ? -1 : 1;
    vy = rand(-0.8, 0.8);
    return setMode('walk', rand(2500, 7000));
  }
  if (r < p.walk + p.stretch) return setMode('stretch', 3200);
  setMode('idle', rand(4000, 12000));
}

// How each buddy moves: Cinder can't sit still, Mist barely drifts.
const PACE = {
  smoke: { speed: 1.0, walk: 0.3, stretch: 0.05 },
  cinder: { speed: 1.9, walk: 0.55, stretch: 0.1 },
  mist: { speed: 0.6, walk: 0.2, stretch: 0.03 },
  dusk: { speed: 1.2, walk: 0.35, stretch: 0.05 },
  hope: { speed: 1.1, walk: 0.35, stretch: 0.08 },
};
const pace = () => PACE[(S && S.skin) || 'smoke'] || PACE.smoke;

// Morning or night, for Dusk's groggy mornings and lively nights.
function markTime() {
  const h = new Date().getHours();
  document.body.dataset.time = h >= 5 && h < 10 ? 'morning' : h >= 20 || h < 5 ? 'night' : 'day';
}
markTime();
setInterval(markTime, MIN);

// Mochi holds still while it waits for an answer or while you aim at it.
const stayStill = () => window.PetRules.shouldStayStill({ bubbleSticky, pointerOver, upset: !!upsetKey, calmUntil });

function walkStep() {
  if (!bounds) return;
  const speed = pace().speed;
  const { win, workArea } = bounds;
  const nextX = win.x + dir * speed;
  const nextY = win.y + vy;
  // Turn back only when heading further out: dropped near an edge or over the
  // taskbar it drifts back in instead of flickering in place.
  const outLeft = nextX < workArea.x - 30 && dir < 0;
  const outRight = nextX + win.width > workArea.x + workArea.width + 30 && dir > 0;
  if (outLeft || outRight) {
    dir = -dir;
    petEl.classList.toggle('facing-left', dir < 0);
    return;
  }
  const outTop = nextY < workArea.y - 30 && vy < 0;
  const outBottom = nextY + win.height > workArea.y + workArea.height && vy > 0;
  if (outTop) { vy = -vy; return; }
  if (outBottom) { vy = 0; return; } // over the taskbar or Dock: drift along it
  win.x = nextX;
  win.y = nextY;
  window.pet.moveTo(win.x, win.y);
}

setInterval(() => {
  if (!S || dragging) return;
  if (mode === 'walk') { if (stayStill()) setMode('idle', 1000); else walkStep(); }
  if (mode === 'sleep' && Math.random() < 0.02) float('z', 'zzz');
  if (upsetKey) return;
  // Asleep for the night (or while you're away): after a snack or a game,
  // settle back down instead of waking up.
  if (asleep && mode !== 'sleep' && Date.now() > modeUntil) return setMode('sleep', Infinity);
  if (Date.now() > modeUntil) {
    if (mode === 'sleep') say(T('woke'), { ms: 3000 });
    decideNext();
  }
}, 30);

// Little things to do between reminders, so the buddy never just drifts
// around silently. No words, just a moment of life every minute or two.
const ACTS = {
  common: [
    () => { setMode('talk', 1600); float('🎵'); setTimeout(() => float('🎶'), 500); },
    () => { setMode('idle', 2400); petEl.classList.add('peek'); },
    () => { setMode('talk', 1400); float('🥱'); },
    () => { setMode('happy', 1000); float('✨'); },
    () => { setMode('idle', 2000); petEl.classList.add('spin'); },
    () => { setMode('idle', 1800); float('🫧'); setTimeout(() => float('🫧'), 300); setTimeout(() => float('🫧'), 650); },
    () => { setMode('eat', 1600); float(pick(['🍙', '🍡', '🍪'])); },
    () => { setMode('eat', 1400); float('💧'); },
    () => { setMode('idle', 2200); petEl.classList.add('wiggle'); },
    () => { setMode('stretch', 3200); },
  ],
  smoke: [() => { setMode('idle', 2400); petEl.classList.add('peek'); float('👉👈'); }, () => { setMode('happy', 1000); float('💛'); }],
  cinder: [() => { setMode('stretch', 3200); float('💪'); }, () => { setMode('happy', 1000); float('🔥'); setTimeout(() => float('🔥'), 300); }],
  mist: [() => { setMode('idle', 2600); float('🍃'); }, () => { setMode('idle', 2600); float('🌫️'); }],
  dusk: [() => { setMode('idle', 2400); petEl.classList.add('peek'); float('🔭'); }, () => { setMode('happy', 1000); float('⭐'); setTimeout(() => float('🌙'), 400); }],
  hope: [() => { setMode('happy', 1000); float('💗'); setTimeout(() => float('🌸'), 350); }, () => { setMode('idle', 2200); float('🌷'); }],
};
(function doSomething() {
  setTimeout(() => {
    const free = S && !dragging && !asleep && !upsetKey && !bubbleSticky && !pointerOver && mode !== 'sleep' && !(focusUntil > Date.now()) && !hushed();
    // Only while you're at the computer, and not over a bubble.
    if (free && idleSec < 120 && bubble.classList.contains('hidden')) {
      const own = ACTS[S.skin] || [];
      pick(Math.random() < 0.35 && own.length ? own : ACTS.common)();
    }
    doSomething();
  }, rand(60, 150) * 1000);
})();

// Eyes follow the mouse pointer while awake.
setInterval(async () => {
  if (!S || asleep || !['idle', 'walk', 'talk', 'stretch'].includes(mode)) return petEl.style.removeProperty('--look');
  const c = await window.pet.getCursor();
  if (!c) return;
  const d = Math.hypot(c.dx, c.dy) || 1;
  const k = Math.min(3, d / 60) / d;
  petEl.style.setProperty('--look', `translate(${(c.dx * k * (dir < 0 ? -1 : 1)).toFixed(2)}px, ${(c.dy * k).toFixed(2)}px)`);
}, 200);

// Random blinks while awake.
(function blink() {
  if (['idle', 'walk', 'stretch'].includes(mode)) {
    petEl.classList.add('blink');
    setTimeout(() => petEl.classList.remove('blink'), 140);
  }
  setTimeout(blink, rand(2500, 6000));
})();

// ---------- mouse: hover, click, drag ----------

for (const el of [petEl, bubble]) {
  const isBubble = el === bubble;
  el.addEventListener('mouseenter', () => { if (isBubble) overBubble = true; else overPet = true; pointerOver = true; window.pet.mouseOverPet(true); });
  el.addEventListener('mouseleave', () => {
    if (isBubble) overBubble = false; else overPet = false;
    pointerOver = overPet || overBubble;
    calmUntil = Math.max(calmUntil, Date.now() + 1500); // don't bolt the instant the pointer leaves
    if (!dragging) window.pet.mouseOverPet(false);
  });
}

petEl.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  dragging = { x: e.screenX, y: e.screenY, moved: 0 };
  window.pet.dragStart();
});

window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  const dx = e.screenX - dragging.x;
  const dy = e.screenY - dragging.y;
  dragging.moved += Math.abs(dx) + Math.abs(dy);
  dragging.x = e.screenX; dragging.y = e.screenY;
  if (dragging.moved > 4) {
    petEl.classList.add('dragging');
    window.pet.dragMove();
  }
});

window.addEventListener('mouseup', () => {
  if (!dragging) return;
  const wasDrag = dragging.moved > 4;
  const distance = dragging.moved;
  dragging = null;
  window.pet.dragEnd();
  petEl.classList.remove('dragging');
  if (wasDrag) {
    window.pet.dragDone();
    window.pet.save({});
    reactToSpot(distance);
    setMode('idle', 3000);
  } else {
    petIt();
  }
});

petEl.addEventListener('dblclick', () => feed());
petEl.addEventListener('contextmenu', (e) => { e.preventDefault(); window.pet.contextMenu(); });

// ---------- boot ----------

let booted = false;
window.pet.onState((s) => {
  S = s;
  document.body.dataset.skin = S.skin || 'smoke';
  if (booted) return;
  booted = true;
  catchUpWhileAway();
  setMode('idle', 3000);
  const greet = timeGreet();
  // Off for hours (overnight, or a night shifter's day): ask how they slept.
  const awayMs = Date.now() - (S.lastSeen || Date.now());
  const h = new Date().getHours();
  const sleptAway = awayMs >= LONG_SLEEP_H * H && (S.schedule === 'night' || (h >= 4 && h < 13));
  if (S.userName === undefined || S.userName === null) setTimeout(() => askName(), 800);
  else if (!S.petGender) setTimeout(() => askGender(() => say(T('greet', { greet }), { ms: 6000 })), 800);
  else if (sleptAway) askSlept(greet);
  else setTimeout(() => say(T('greet', { greet }), { ms: 6000 }), 800);
  scheduleNudge('water', S.waterEveryMin);
  scheduleNudge('stretch', S.stretchEveryMin);
  scheduleNudge('eyes', S.eyesEveryMin);
  scheduleChatter();
  setInterval(minuteTick, MIN);
  if (S.focusUntil > Date.now()) startFocus(S.focusMin || 25, S.focusUntil); // pick up where we left off
  quietUntil = (S.silent && S.silent.until) || 0;
  document.body.classList.toggle('hushed', hushed());
});
