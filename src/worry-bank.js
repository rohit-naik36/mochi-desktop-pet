// Picks a written reply from the buddy's response bank (worry-bank-data.js) for an
// English worry. Pure and offline: nothing is stored or sent. Crisis, harm and
// hopeless worries never reach this: worry.js answers those with its fixed safety replies.
(function (root) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const SKINS = ['smoke', 'cinder', 'mist', 'dusk', 'hope'];

  // More specific situations first. Each test is on the lower-cased worry.
  const SITUATIONS = [
    ['grief', /\b(passed away|died|dying|funeral|lost my (mom|mum|mother|dad|father|grandma|grandmother|grandpa|grandfather|nani|nana|dadi|dada|brother|sister|friend|dog|cat|pet)|grief|grieving|miss (him|her|them) so)\b/],
    ['job_loss', /\b(laid off|layoffs?|got fired|been fired|fired me|lost my job|let go|job loss|terminated|redundan)/],
    ['exhausted', /\b(exhausted|drained|burn(ed|t)? out|running on empty|so tired|always tired|no energy|worn out)\b/],
    ['impostor', /\b(impostor|imposter|fraud|not good enough|don'?t deserve|everyone (is|seems) (smarter|better)|out of my depth)\b/],
    ['mistake', /\b(mistake|messed up|screwed up|my fault|wrong (file|email|person)|i forgot to|blunder|oops)\b/],
    ['criticism', /\b(feedback|criticis|critiqu|bad review|performance review|told off|shouted at me|yelled at me|scolded|tore .* apart)\b/],
    ['work_conflict', /\b(my (boss|manager|lead|colleague|coworker|co-worker|team ?mate)|office politics|argument at work|fight at work)\b/],
    ['loneliness', /\b(lonely|alone|no friends|no one (cares|checks|talks)|nobody (cares|checks|talks)|left out|isolated)\b/],
    ['relationships', /\b(my ex|partner|wife|husband|girlfriend|boyfriend|marriage|breakup|broke up|my (mom|mum|dad|parents|family|sister|brother|in-?laws?)|fight with)\b/],
    ['sleep_late', /\b(can'?t sleep|cannot sleep|insomnia|awake at|up late|late night|no sleep|sleepless)\b/],
    ['exams_interviews', /\b(exam|exams|interview|test tomorrow|results day|viva|presentation tomorrow)\b/],
    ['health_worry', /\b(test results|doctor|hospital|diagnos|scan|biopsy|symptom|sick|ill|pain)\b/],
    ['self_criticism', /\b(i'?m (so )?(useless|stupid|worthless|a failure|pathetic|an idiot)|hate myself|i'?m not enough|i ruin)\b/],
    ['stuck_bored', /\b(bored|boring|stuck in a rut|monotonous|same thing every day|unmotivated)\b/],
    ['venting', /\b(rant|vent|need to vent|just need to say)\b/],
  ];
  // When no situation word matches, fall back by worry.js topic.
  const BY_TOPIC = { deadline: 'deadline', work: 'bad_day', study: 'exams_interviews', money: 'money', people: 'relationships', health: 'health_worry', self: 'self_criticism', future: 'future_uncertainty', general: 'bad_day', low: 'bad_day', good: 'good_news' };

  function situationFor(text, topicId) {
    if (topicId === 'good') return 'good_news';
    if (topicId === 'grief') return 'grief'; // worry.js read it as a death, e.g. "passed suddenly"
    const t = ' ' + String(text || '').toLowerCase().replace(/[’']/g, "'") + ' ';
    for (const [key, re] of SITUATIONS) if (re.test(t)) return key;
    return BY_TOPIC[topicId] || 'bad_day';
  }

  // { text, endsWithStep, situation, intensity } or null when there is no bank or line.
  function reply(opts) {
    const data = root.WorryBankData;
    const skin = SKINS.includes(opts.skin) ? opts.skin : 'smoke';
    if (!data || !data[skin]) return null;
    const situation = situationFor(opts.text, opts.topic);
    const lines = data[skin][situation];
    if (!lines) return null;
    const order = opts.heavy ? ['heavy', 'everyday', 'light'] : ['everyday', 'light', 'heavy'];
    const intensity = order.find((lvl) => lines[lvl] && lines[lvl].length);
    if (!intensity) return null;
    const [raw, flags] = pick(lines[intensity]);
    const opens = (flags & 1) === 1;
    const lightens = (flags & 2) === 2;
    // A line that stops after "that makes sense" gets a short closer in the buddy's own voice:
    // staying with them on heavy worries, listening when they vent, a tiny optional door otherwise.
    const closers = data[skin]._closers || {};
    let closer = '';
    if (situation === 'venting') closer = !opens && closers.listen ? pick(closers.listen) : '';
    else if (situation === 'good_news') closer = '';
    else if (intensity === 'heavy') closer = !opens && closers.presence ? pick(closers.presence) : '';
    else if (!opens && !lightens && closers.door) closer = pick(closers.door);
    const name = String(opts.name || '').trim();
    const text = (raw + (closer ? ' ' + closer : '')).replace(/\{n\}/g, name ? ', ' + name : '');
    return { text, endsWithStep: opens || (!!closer && intensity !== 'heavy' && situation !== 'venting'), situation, intensity };
  }

  root.WorryBank = { reply, situationFor, SKINS };
  if (typeof module !== 'undefined') module.exports = root.WorryBank;
})(typeof window !== 'undefined' ? window : globalThis);
