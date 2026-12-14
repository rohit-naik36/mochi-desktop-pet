const test = require('node:test');
const assert = require('node:assert');
const View = require('../pulse/view');

test('small wobbles are shown as flat, real moves as good or bad', () => {
  assert.strictEqual(View.tone(-0.01, 'mood', true), 'flat');
  assert.strictEqual(View.tone(-0.4, 'mood', true), 'bad');
  assert.strictEqual(View.tone(0.2, 'mood', true), 'good');
  assert.strictEqual(View.tone(5, 'pts', false), 'bad', 'more after bedtime is worse');
  assert.strictEqual(View.tone(-2.4, 'pts', true), 'bad');
  assert.strictEqual(View.tone(0.5, 'pts', true), 'flat');
  assert.strictEqual(View.tone(0, 'ratio', false), 'flat');
  assert.strictEqual(View.tone(NaN, 'ratio', false), 'flat');
});

test('team rows sort by numbers or names, both ways, keeping ties in order', () => {
  const rows = [
    { team: 'Sales', late: 0.12 }, { team: 'Design', late: 0.14 },
    { team: 'Engineering', late: 0.29 }, { team: 'Finance', late: 0.12 },
  ];
  assert.deepStrictEqual(View.sortRows(rows, 'late', 'desc').map((r) => r.team), ['Engineering', 'Design', 'Sales', 'Finance']);
  assert.deepStrictEqual(View.sortRows(rows, 'late', 'asc').map((r) => r.team), ['Sales', 'Finance', 'Design', 'Engineering']);
  assert.deepStrictEqual(View.sortRows(rows, 'team', 'asc').map((r) => r.team), ['Design', 'Engineering', 'Finance', 'Sales']);
  assert.deepStrictEqual(rows.map((r) => r.team), ['Sales', 'Design', 'Engineering', 'Finance'], 'the input is left alone');
  assert.strictEqual(View.firstDir('team'), 'asc');
  assert.strictEqual(View.firstDir('late_night_share'), 'desc');
});

test('issues going well are folded into one entry per headline', () => {
  const issues = [
    { level: 'high', area: 'Engineering', issue: 'Late nights', evidence: 'e1', initiative: 'i1' },
    { level: 'good', area: 'Sales', issue: 'Mood is improving', evidence: 'up 0.1', initiative: 'Ask' },
    { level: 'watch', area: 'Ops', issue: 'Breaks', evidence: 'e2', initiative: 'i2' },
    { level: 'good', area: 'Design', issue: 'Mood is improving', evidence: 'up 0.2', initiative: 'Ask' },
  ];
  const g = View.groupIssues(issues);
  assert.deepStrictEqual(g.needs.map((i) => i.area), ['Engineering', 'Ops']);
  assert.strictEqual(g.good.length, 1);
  assert.deepStrictEqual(g.good[0].items, [{ area: 'Sales', evidence: 'up 0.1' }, { area: 'Design', evidence: 'up 0.2' }]);
});

test('tile trends come from the weekly totals', () => {
  const weekly = [
    { active: 10, avg_mood: 3.5, breaks_away: 20, breaks_prompted: 100, late_night_share: 0.1, worry_chats: 5, call_hours_per_person: 9 },
    { active: 12, avg_mood: 3.6, breaks_away: 30, breaks_prompted: 100, late_night_share: 0.2, worry_chats: 7, call_hours_per_person: 10 },
  ];
  const s = View.tileSeries(weekly);
  assert.deepStrictEqual(s.active, [10, 12]);
  assert.deepStrictEqual(s.away, [0.2, 0.3]);
  assert.deepStrictEqual(s.calls, [9, 10]);
});

test('mood figures are put into plain words', () => {
  assert.strictEqual(View.moodLabel(3.58), 'Between Okay and Good');
  assert.strictEqual(View.moodLabel(3.9), 'About Good');
  assert.strictEqual(View.moodLabel(3.05), 'About Okay');
  assert.strictEqual(View.moodLabel(5), 'About Great');
  assert.strictEqual(View.moodPhrase(-0.01), 'About the same as the first 4 weeks');
  assert.strictEqual(View.moodPhrase(0.27), 'Like 3 in 10 check-ins moving one face up');
  assert.strictEqual(View.moodPhrase(-0.1), 'Like 1 in 10 check-ins moving one face down');
  assert.strictEqual(View.moodPhrase(-0.4), 'Like 4 in 10 check-ins moving one face down');
});
