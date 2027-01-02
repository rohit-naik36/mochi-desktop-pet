// The light-moments bank (moments-bank-data.js), separate from the worry catalogue: each buddy's
// lines for asking to play, sulking when a reminder is ignored, and catching a fake Done or a
// slip in focus time, and cheering after a real Done. It sits in front of I18N.t for those keys in
// English, so pet.js keeps calling T('playInvite'), T('water.upset'), T('water.done') and
// T('sneaky.focus') as before. Shared by the Windows and Mac builds.
// Tone: witty, a little sarcastic, joyful. Tease, never shame. When the buddy is upset or catches
// you, the asides nudge you to finish: a tiny first step, keeping your word, an open loop, who
// you are, a fresh start. The cheer after Done closes the loop. Pure text, nothing stored or sent.
(function (root) {
  const data = root.MomentsBankData || (typeof require === 'function' ? require('./moments-bank-data') : null);
  const KEYS = ['playInvite', 'water.done', 'stretch.done', 'eyes.done', 'water.upset', 'stretch.upset', 'eyes.upset', 'sneaky.water', 'sneaky.stretch', 'sneaky.eyes', 'sneaky.focus'];
  const groupOf = (key) => (key === 'playInvite' ? 'play' : key.startsWith('sneaky.') ? 'caught' : key.endsWith('.done') ? 'done' : 'upset');
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // How often the bank answers instead of the older shared and persona lines, and how often a
  // line gets one of the buddy's action beats (pre) or asides (post). When the buddy is upset or
  // has caught you, an aside that nudges you to finish comes more often.
  const BANK_SHARE = 0.8;
  const FLAIR = { play: { pre: 0.15, post: 0.2 }, upset: { pre: 0.15, post: 0.45 }, caught: { pre: 0.15, post: 0.45 }, done: { pre: 0, post: 0 } };

  // A beat goes before a line that doesn't already open with one; an aside goes after.
  function compose(core, flair, mode) {
    if (mode === 'pre' && flair.pre && flair.pre.length && !core.startsWith('*')) return pick(flair.pre) + ' ' + core;
    if (mode === 'post' && flair.post && flair.post.length) return core + ' ' + pick(flair.post);
    return core;
  }

  // Every distinct line a buddy can say for a key (for tests and counting).
  function combos(skin, key) {
    const b = data && data[skin];
    if (!b || !b.lines[key]) return [];
    const f = b.flair[groupOf(key)] || {};
    const out = [];
    for (const core of b.lines[key]) {
      out.push(core);
      if (!core.startsWith('*')) for (const p of f.pre || []) out.push(p + ' ' + core);
      for (const p of f.post || []) out.push(core + ' ' + p);
    }
    return out;
  }

  // Don't reuse a written line until a good share of the others have had a turn.
  const recent = {};
  function line(skin, key) {
    const b = data && data[skin];
    const cores = b && b.lines[key];
    if (!cores || !cores.length) return null;
    const seen = (recent[skin + key] = recent[skin + key] || []);
    const keep = Math.min(20, Math.floor(cores.length / 2));
    let core = pick(cores);
    for (let i = 0; i < 10 && seen.includes(core); i++) core = pick(cores);
    seen.push(core);
    while (seen.length > keep) seen.shift();
    const share = FLAIR[groupOf(key)];
    const r = Math.random();
    const mode = r < share.pre ? 'pre' : r < share.pre + share.post ? 'post' : 'bare';
    return compose(core, b.flair[groupOf(key)] || {}, mode);
  }

  const I18N = root.I18N;
  if (I18N && !I18N.t.momentsBank) {
    const base = I18N.t;
    I18N.t = function (lang, key, ctx = {}) {
      if (lang === 'en' && KEYS.includes(key) && data && data[ctx.skin] && Math.random() < BANK_SHARE) {
        const text = line(ctx.skin, key);
        if (text) return I18N.fill(lang, text, ctx);
      }
      return base(lang, key, ctx);
    };
    I18N.t.momentsBank = true;
  }

  root.MomentsBank = { KEYS, combos, line, groupOf, BANK_SHARE, FLAIR };
  if (typeof module !== 'undefined') module.exports = root.MomentsBank;
})(typeof window !== 'undefined' ? window : globalThis);
