const test = require('node:test');
const assert = require('node:assert');
const { stripSubmenuTips } = require('../src/menu-rules');

const tpl = () => [
  { label: 'Feed', toolTip: 'leaf tip', click() {} },
  { label: 'Settings', toolTip: 'x', submenu: [
    { label: 'Language', toolTip: 'covered by submenu', submenu: [{ label: 'English', type: 'radio' }] },
    { label: 'Sleep schedule', toolTip: 'x', submenu: [{ label: '10pm', toolTip: 'leaf in submenu' }] },
    { label: 'Wander', toolTip: 'checkbox tip', type: 'checkbox' },
  ] },
];

function walk(items, fn) { items.forEach((i) => { fn(i); if (i.submenu) walk(i.submenu, fn); }); }

test('no menu item with a submenu keeps a toolTip, at any depth', () => {
  walk(stripSubmenuTips(tpl()), (i) => { if (i.submenu) assert.ok(!('toolTip' in i), i.label); });
});

test('leaf items keep their toolTips and the input is not mutated', () => {
  const input = tpl();
  const out = stripSubmenuTips(input);
  assert.strictEqual(out[0].toolTip, 'leaf tip');
  assert.strictEqual(out[1].submenu[2].toolTip, 'checkbox tip');
  assert.strictEqual(out[1].submenu[1].submenu[0].toolTip, 'leaf in submenu');
  assert.strictEqual(input[1].toolTip, 'x');
});

const { scheduleItems } = require('../src/menu-rules');

const sched = (state, picks = []) => scheduleItems(state, {
  labelFor: (h) => `Bedtime ${h}`, nightLabel: 'Night shifts', pick: (...a) => picks.push(a),
});

test('sleep schedule is one radio group: no separator between bedtimes and night shifts', () => {
  const items = sched({ schedule: 'day', bedtime: 23 });
  assert.ok(items.every((i) => i.type === 'radio'), 'every item is a radio, so Electron makes one group');
  assert.strictEqual(items.length, 5);
});

test('night shifts unticks every bedtime', () => {
  for (const bedtime of [22, 23, 0, 1]) {
    const items = sched({ schedule: 'night', bedtime });
    assert.deepStrictEqual(items.filter((i) => i.checked).map((i) => i.label), ['Night shifts']);
  }
});

test('a day schedule ticks only its bedtime', () => {
  const items = sched({ schedule: 'day', bedtime: 0 });
  assert.deepStrictEqual(items.filter((i) => i.checked).map((i) => i.label), ['Bedtime 0']);
});

test('an unknown bedtime falls back to 11 pm so exactly one item is ticked', () => {
  const items = sched({ schedule: 'day', bedtime: 5 });
  assert.deepStrictEqual(items.filter((i) => i.checked).map((i) => i.label), ['Bedtime 23']);
});

test('clicks pass the schedule and hour through', () => {
  const picks = [];
  const items = sched({ schedule: 'day', bedtime: 23 }, picks);
  items[0].click(); items[4].click();
  assert.deepStrictEqual(picks, [['day', 22], ['night']]);
});
