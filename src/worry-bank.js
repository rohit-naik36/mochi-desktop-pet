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
    ['relationships', /\b(partner|wife|husband|girlfriend|boyfriend|marriage|breakup|broke up|my (mom|mum|dad|parents|family|sister|brother|in-?laws?)|fight with)\b/],
    ['sleep_late', /\b(can'?t sleep|cannot sleep|insomnia|awake at|up late|late night|no sleep|sleepless)\b/],
    ['exams_interviews', /\b(exam|exams|interview|interviews|test tomorrow|results day|viva|presentation|presenting|give a speech|my speech)\b/],
    ['health_worry', /\b(test results|doctor|hospital|diagnos|scan|biopsy|symptom|sick|ill|pain)\b/],
    ['self_criticism', /\b(i'?m (so )?(useless|stupid|worthless|a failure|pathetic|an idiot)|hate myself|i'?m not enough|i ruin)\b/],
    ['stuck_bored', /\b(bored|boring|stuck in a rut|monotonous|same thing every day|unmotivated)\b/],
    ['venting', /\b(rant|vent|need to vent|just need to say)\b/],
    ['bad_day', /\b(bad|rough|awful|terrible|horrible|long|hard|tough|rubbish|worst|crappy) day\b|\btoday (was|has been|sucked)\b/],
  ];
  // When no situation word matches, fall back by worry.js topic.
  // Topics too broad to guess a situation from get the general lines below.
  const BY_TOPIC = { deadline: 'deadline', work: 'general', study: 'exams_interviews', money: 'money', people: 'relationships', health: 'health_worry', self: 'self_criticism', future: 'future_uncertainty', general: 'general', low: 'general', good: 'good_news' };

  // Safe for any worry, any buddy, any time of day: they assume nothing about what happened or when.
  // Used when no situation fits, or when every line in the situation assumes something the worry didn't say.
  const GENERAL = [
    ["That sounds like a lot to carry{n}. It makes sense that it's on your mind.", 0],
    ["Thank you for handing that one over. Whatever it is, you don't have to hold it alone right now.", 2],
    ["I hear you{n}. That feeling is allowed to be here.", 0],
    ["That's a real worry, and it's okay that it's taking up space. Want to take one slow breath with me?", 1],
    ["Worries feel biggest when they're stuck in your head. Saying it out loud already made it a bit smaller.", 2],
    ["Of course that's weighing on you. It matters to you, and that's why.", 0],
    ["That's a heavy thought to be holding. What's one small thing that might help, even a little?", 1],
    ["You don't need to solve all of it right now. Just this moment, and then the next one.", 2],
    ["I'm glad you told me{n}. Want to say a little more about the loudest part?", 1],
    ["It's okay to feel unsettled about this. You've got through unsettled moments before.", 2],
    ["*munches it carefully* Noted, and taken seriously. Your worry makes sense.", 0],
    ["That one sounds tiring to think about. Could you loosen your shoulders for a second?", 1],
  ];

  // What the worry says about timing and kind of event, so lines that assume otherwise are skipped.
  // when: 'tomorrow' | 'today' | 'after' | 'later' | null (not said).
  const EVENT_SITUATIONS = new Set(['exams_interviews', 'deadline']);
  function worryFacts(t) {
    let when = null;
    if (/\b(tomorrow|tmrw|tmr|tmrrw|night before|first thing in the morning)\b/.test(t)) when = 'tomorrow';
    else if (/\b(today|this (morning|afternoon|evening)|tonight|right now|in (an|a few|one|two|three|\d+) (hour|hours|hrs?|mins?|minutes)|in a bit|later today|about to|starts? soon|is soon|in a while)\b/.test(t)) when = 'today';
    else if (/\b(waiting (for|on|to hear)|heard back|hear back|results?|just (had|did|finished|gave)|went (badly|bad|terribly|horribly|awful|wrong)|after the|how it went|didn'?t go well|bombed|blew it)\b/.test(t)) when = 'after';
    else if (/\b(next (week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|in (a few|two|three|\d+) (days|weeks)|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|coming up|upcoming|this week)\b/.test(t)) when = 'later';
    const kinds = new Set();
    if (/\b(exams?|tests?|quiz|finals|midterms?|viva|boards|papers?|revision|revise|revising|studying|study)\b/.test(t)) kinds.add('exam');
    if (/\binterview/.test(t)) kinds.add('interview');
    if (/\b(presentation|presenting|present|pitch|speech)\b/.test(t)) kinds.add('talk');
    return { when, kinds, t };
  }

  // Details a line takes for granted. A line naming one is only used if the worry mentions it too.
  const DETAILS = [
    [/\bretake\b/, /\b(retake|resit|re-?sit|again|second attempt|another attempt)\b/],
    [/\b(online test|your setup|the call)\b/, /\b(online|zoom|teams|meet|video|virtual|remote|call)\b/],
    [/\bgroup interview\b/, /\bgroup\b/],
    [/\boutfit\b/, /\b(outfit|wear|clothes|dress|suit)\b/],
    [/\b(late or lost|your route)\b/, /\b(late|lost|commute|traffic|get there|find the)\b/],
    [/\bwaiting room\b/, /\bwaiting room\b/],
    [/\bpractical\b/, /\b(practical|lab)\b/],
    [/\bformat\b/, /\bformat\b/],
    [/\bpanel\b/, /\bpanel\b/],
    [/\b(blank|freeze|forgotten everything|forgetting)\b/, /\b(blank|freeze|froze|forget|forgot|forgetting)\b/],
    [/\b(other candidates|everyone else's|comparing)\b/, /\b(compar|other candidates|everyone else|better than me)\b/],
    [/\blet people down\b/, /\b(let (people|them|everyone|my \w+) down|disappoint)\b/],
    [/\b(talking about yourself|speaking in front)\b/, /\b(talk about myself|speak|speaking|in front of)\b/],
    [/\b(cramming|flashcards)\b/, /\b(cram|cramming|flashcards?|studying|revising)\b/],
  ];

  // Does this line fit what the worry told us? Pure text checks on the line itself.
  function fits(line, situation, facts, hour) {
    const l = line.toLowerCase();
    const { when } = facts;
    const event = EVENT_SITUATIONS.has(situation);
    // Lines that assume the event is tomorrow (the night before, packing, laying things out).
    if (/\b(tomorrow|night before|pack your bag|lay out|set out your things|plan your route|early night)\b/.test(l) && when !== 'tomorrow') return false;
    // Evening lines: fine on the eve of the event, or for everyday worries late in the day.
    if (/\b(tonight|this evening|before bed|calm evening)\b/.test(l)) {
      const early = hour != null && hour < 16;
      if (event ? when !== 'tomorrow' : early && when !== 'tomorrow') return false;
    }
    // Lines set on the day itself.
    if (/\b(morning-of|this morning|test day)\b/.test(l) && when !== 'today') return false;
    // Lines set after the event, or while waiting for results.
    const afterLine = /\b(waiting to hear|after an interview|replaying|waiting for (exam )?results|the results|the outcome|about the result|doubting your answers|the waiting is|showed up and tried)\b/.test(l);
    if (afterLine && when !== 'after') return false;
    // Once the event has happened, only lines written for afterwards fit (most assume it is still ahead).
    if (when === 'after' && event && !afterLine) return false;
    if (when === 'after' && /\b(coming up|is close|so close|is soon|looming|nearly here|walk into|before (it|the|an?|something)|the big day|you'll|going to|after it's done|one question at a time|doing your best|do your best|won't go|will be just right)\b/.test(l)) return false;
    if (situation === 'exams_interviews') {
      const kinds = new Set();
      if (/\b(exams?|tests?|tested|studying|studied|study|revision|revise|cramming|flashcards|notes|topic|practice question)\b/.test(l)) kinds.add('exam');
      if (/\b(interviews?|interviewers?|candidates?|panel)\b/.test(l)) kinds.add('interview');
      if (/\b(present(ing|ation)?|audience)\b/.test(l)) kinds.add('talk');
      if (kinds.size && ![...kinds].some((k) => facts.kinds.has(k))) return false;
    }
    for (const [lineRe, worryRe] of DETAILS) if (lineRe.test(l) && !worryRe.test(facts.t)) return false;
    return true;
  }


  const norm = (text) => ' ' + String(text || '').toLowerCase().replace(/[’']/g, "'") + ' ';

  // The situation a worry names outright (a situation word, or good news), or null.
  function namedSituation(text, topicId) {
    if (topicId === 'good') return 'good_news';
    const t = norm(text);
    for (const [key, re] of SITUATIONS) if (re.test(t)) return key;
    return null;
  }
  function situationFor(text, topicId) {
    return namedSituation(text, topicId) || BY_TOPIC[topicId] || 'general';
  }

  // Smart matching (worry-embed.js): a small classifier, trained on example worries, scores each
  // situation (and 'general' for worries too vague to name one), plus the closest lines in each.
  // A situation the worry names outright wins if the classifier also ranks it near the top.
  // Otherwise the classifier's pick is used; when it is unsure, the rules below decide as before.
  // Within the situation, the same fit rules apply, and Mochi picks among the few closest lines.
  const SMART = { margin: 0, trustNamed: 3, pickFrom: 4, within: 0.08 };
  // A wrong guess here hurts most ("I'm so sorry for your loss" to someone who got promoted), so
  // these need a clear lead. Good news is never guessed: worry.js decides that from the words.
  const SENSITIVE = { grief: 0.15, job_loss: 0.15, good_news: Infinity };
  function smartSituation(ranked, opts) {
    const list = ranked.situations || [];
    const named = namedSituation(opts.text, opts.topic);
    if (named && (named === 'good_news' || list.slice(0, SMART.trustNamed).some((x) => x.s === named))) return named;
    const [first, second] = list;
    if (!first) return named;
    const lead = second ? first.score - second.score : Infinity;
    if (lead < Math.max(SMART.margin, SENSITIVE[first.s] || 0)) return named;
    return first.s;
  }
  function smartPick(ranked, data, opts, facts, hour) {
    if (!ranked || !Array.isArray(ranked.lines)) return null;
    const situation = smartSituation(ranked, opts);
    if (!situation) return null;
    if (situation === 'general') return { situation, intensity: 'everyday', pool: GENERAL };
    const lines = data[situation] || {};
    const want = opts.heavy ? 'heavy' : null;
    const pool = [];
    for (const r of ranked.lines) {
      if (r.s !== situation) continue;
      const line = (lines[r.l] || [])[r.i];
      if (line && fits(line[0], situation, facts, hour)) pool.push({ line, l: r.l, score: r.score + (want && r.l === want ? 0.05 : 0) });
    }
    if (!pool.length) return null;
    pool.sort((a, b) => b.score - a.score);
    const best = pick(pool.filter((p) => p.score >= pool[0].score - SMART.within).slice(0, SMART.pickFrom));
    return { situation, intensity: best.l, pool: [best.line] };
  }

  // { text, endsWithStep, situation, intensity } or null when there is no bank.
  // opts.hour (0-23, the user's local hour) lets evening lines wait for the evening.
  function reply(opts) {
    const data = root.WorryBankData;
    const skin = SKINS.includes(opts.skin) ? opts.skin : 'smoke';
    if (!data || !data[skin]) return null;
    const facts = worryFacts(norm(opts.text));
    const hour = Number.isInteger(opts.hour) ? opts.hour : null;
    // opts.ranked: lines ranked by meaning (worry-embed.js). Without it, or when nothing ranked
    // fits, the rules below pick as before.
    const smart = smartPick(opts.ranked, data[skin], opts, facts, hour);
    let situation = smart ? smart.situation : situationFor(opts.text, opts.topic);
    let intensity = smart ? smart.intensity : null;
    let pool = smart ? smart.pool : [];
    if (!smart) {
      const lines = data[skin][situation] || {};
      const order = opts.heavy ? ['heavy', 'everyday', 'light'] : ['everyday', 'light', 'heavy'];
      for (const lvl of order) {
        pool = (lines[lvl] || []).filter(([t]) => fits(t, situation, facts, hour));
        if (pool.length) { intensity = lvl; break; }
      }
    }
    if (!pool.length) { situation = 'general'; intensity = 'everyday'; pool = GENERAL; }
    const [raw, flags] = pick(pool);
    const opens = (flags & 1) === 1;
    const lightens = (flags & 2) === 2;
    // A line that stops after "that makes sense" gets a short closer in the buddy's own voice:
    // staying with them on heavy worries, listening when they vent, a tiny optional door otherwise.
    const closers = data[skin]._closers || {};
    const fitting = (arr) => (arr || []).filter((t) => fits(t, situation, facts, hour));
    let closer = '';
    if (situation === 'venting') closer = !opens && closers.listen ? pick(closers.listen) : '';
    else if (situation === 'good_news') closer = '';
    else if (intensity === 'heavy') closer = !opens && fitting(closers.presence).length ? pick(fitting(closers.presence)) : '';
    else if (!opens && !lightens && fitting(closers.door).length) closer = pick(fitting(closers.door));
    const name = String(opts.name || '').trim();
    const text = (raw + (closer ? ' ' + closer : '')).replace(/\{n\}/g, name ? ', ' + name : '');
    return { text, endsWithStep: opens || (!!closer && intensity !== 'heavy' && situation !== 'venting'), situation, intensity, smart: !!smart };
  }

  root.WorryBank = { reply, situationFor, namedSituation, worryFacts, fits, SKINS, GENERAL, SMART };
  if (typeof module !== 'undefined') module.exports = root.WorryBank;
})(typeof window !== 'undefined' ? window : globalThis);
