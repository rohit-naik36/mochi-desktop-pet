// Small pure helpers for the Pulse page: how a change is coloured, how the
// team table sorts, and how flagged issues are grouped. Kept apart from the
// drawing code so they can be tested in Node.
(function (root) {
  // How far a change must move before it counts as better or worse, so a
  // wobble such as a mood change of -0.01 is not painted red.
  const DEADBAND = { mood: 0.05, pts: 1, ratio: 0.03, count: 0.03 };

  // 'good', 'bad' or 'flat'. `higherIsBetter` says which way is good.
  function tone(change, kind, higherIsBetter) {
    const v = Number(change);
    if (!Number.isFinite(v) || Math.abs(v) < (DEADBAND[kind] || 0)) return 'flat';
    return (v > 0) === higherIsBetter ? 'good' : 'bad';
  }

  // Sorts team rows by one column. Text sorts A to Z, numbers low to high;
  // 'desc' flips it. Ties keep their order.
  function sortRows(rows, key, dir) {
    const sign = dir === 'desc' ? -1 : 1;
    return rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => {
        const x = a.r[key], y = b.r[key];
        const nx = Number(x), ny = Number(y);
        const c = (Number.isFinite(nx) && Number.isFinite(ny) && x !== '' && y !== '')
          ? nx - ny
          : String(x).localeCompare(String(y));
        return c * sign || a.i - b.i;
      })
      .map((o) => o.r);
  }

  // A column's first click: figures where high is the worry sort high first,
  // names sort A to Z.
  function firstDir(key) {
    return key === 'team' || key === 'top_theme' ? 'asc' : 'desc';
  }

  // Splits flagged issues into ones that need action and ones going well,
  // and folds the going-well ones that share a headline into one entry.
  function groupIssues(issues) {
    const needs = issues.filter((i) => i.level !== 'good');
    const byIssue = new Map();
    for (const i of issues.filter((x) => x.level === 'good')) {
      if (!byIssue.has(i.issue)) byIssue.set(i.issue, { issue: i.issue, initiative: i.initiative, items: [] });
      byIssue.get(i.issue).items.push({ area: i.area, evidence: i.evidence });
    }
    return { needs, good: [...byIssue.values()] };
  }

  // Weekly values for each headline tile, oldest first.
  function tileSeries(weekly) {
    const n = (r, f) => Number(r[f]);
    return {
      active: weekly.map((r) => n(r, 'active')),
      mood: weekly.map((r) => n(r, 'avg_mood')),
      away: weekly.map((r) => n(r, 'breaks_away') / n(r, 'breaks_prompted')),
      late: weekly.map((r) => n(r, 'late_night_share')),
      worry: weekly.map((r) => n(r, 'worry_chats')),
      calls: weekly.map((r) => n(r, 'call_hours_per_person')),
    };
  }

  // Mood check-ins are faces scored 1 to 5 (server/supabase/functions/_shared/pulse.ts).
  const MOOD_NAMES = ['Very low', 'Low', 'Okay', 'Good', 'Great'];

  // Where an average sits on the 1 to 5 scale, in words.
  function moodLabel(avg) {
    const v = Number(avg);
    if (!Number.isFinite(v)) return '';
    const lo = Math.min(5, Math.max(1, Math.floor(v))), hi = Math.min(5, lo + 1);
    if (v - lo < 0.15 || lo === hi) return 'About ' + MOOD_NAMES[lo - 1];
    if (hi - v < 0.15) return 'About ' + MOOD_NAMES[hi - 1];
    return 'Between ' + MOOD_NAMES[lo - 1] + ' and ' + MOOD_NAMES[hi - 1];
  }

  // What a change in average mood means: a 0.1 move is the same as 1 in 10
  // check-ins moving one face up or down.
  function moodPhrase(change) {
    const v = Number(change);
    if (!Number.isFinite(v)) return '';
    if (Math.abs(v) < DEADBAND.mood) return 'About the same as the first 4 weeks';
    const n = Math.min(10, Math.max(1, Math.round(Math.abs(v) * 10)));
    return 'Like ' + n + ' in 10 check-ins moving one face ' + (v > 0 ? 'up' : 'down');
  }

  const api = { DEADBAND, MOOD_NAMES, tone, sortRows, firstDir, groupIssues, tileSeries, moodLabel, moodPhrase };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PulseView = api;
})(typeof window !== 'undefined' ? window : globalThis);
