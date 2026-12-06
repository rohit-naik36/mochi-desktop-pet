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
