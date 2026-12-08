const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = require('../src/updater-rules');
const Updater = require('../src/updater');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const NOW = Date.UTC(2026, 11, 1, 12);
const on = { enabled: true, noticeShown: true, lastCheck: 0 };

test('canAutoUpdate: only a packaged, non-MAS, non-demo Mac build', () => {
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: false, packaged: true }), true);
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: true, packaged: true }), false);
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: false, packaged: false }), false);
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: false, packaged: true, demo: true }), false);
  for (const platform of ['win32', 'linux']) {
    assert.strictEqual(R.canAutoUpdate({ platform, mas: false, packaged: true }), false);
  }
  assert.strictEqual(R.canAutoUpdate(), false);
});

test('at most one check per 24 hours', () => {
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW - 23 * 3600e3 }, NOW), false);
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW - R.DAY_MS + 1 }, NOW), false);
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW - R.DAY_MS }, NOW), true);
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: 0 }, NOW), true);
  // clock moved back a little: still counts as just checked
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW + 3600e3 }, NOW), false);
  // absurd future time must not block checks forever
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW + 10 * R.DAY_MS }, NOW), true);
});

test('off switch and missing first-run notice stop every check', () => {
  assert.strictEqual(R.shouldCheck({ ...on, enabled: false }, NOW), false);
  assert.strictEqual(R.shouldCheck({ ...on, noticeShown: false }, NOW), false);
  assert.strictEqual(R.shouldCheck(undefined, NOW), false); // default: notice not shown yet
});

test('defaults: on, notice not shown, never checked; bad data is repaired', () => {
  assert.deepStrictEqual(R.defaultSettings(), { enabled: true, noticeShown: false, lastCheck: 0 });
  assert.deepStrictEqual(R.normalize(null), R.defaultSettings());
  assert.deepStrictEqual(R.normalize({ enabled: 'yes', noticeShown: 1, lastCheck: 'x' }), R.defaultSettings());
  assert.deepStrictEqual(R.normalize({ enabled: false, noticeShown: true, lastCheck: 5 }), { enabled: false, noticeShown: true, lastCheck: 5 });
});

test('user-agent is only Mochi/<version>', () => {
  assert.strictEqual(R.userAgent('1.2.3'), 'Mochi/1.2.3');
  const o = R.updaterOptions('1.2.3');
  assert.deepStrictEqual(o.requestHeaders, { 'User-Agent': 'Mochi/1.2.3' });
  assert.doesNotMatch(o.requestHeaders['User-Agent'], /Electron|Chrome|Mac|Windows/);
});

test('updater options: install on quit, no pre-releases, no downgrades', () => {
  const o = R.updaterOptions('1.0.0');
  assert.strictEqual(o.autoInstallOnAppQuit, true);
  assert.strictEqual(o.allowPrerelease, false);
  assert.strictEqual(o.allowDowngrade, false);
});

test('pre-releases are off by default and on only with the local opt-in file', () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  assert.strictEqual(R.updaterOptions('1.0.0').allowPrerelease, false);
  assert.strictEqual(R.updaterOptions('1.0.0', false).allowPrerelease, false);
  assert.strictEqual(R.updaterOptions('1.0.0', 'yes').allowPrerelease, false);
  assert.strictEqual(R.updaterOptions('1.0.0', true).allowPrerelease, true);
  assert.strictEqual(R.updaterOptions('1.0.0', true).allowDowngrade, false);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mochi-prerelease-'));
  try {
    assert.strictEqual(Updater.prereleaseOptedIn(dir), false);
    assert.strictEqual(Updater.prereleaseOptedIn(path.join(dir, 'missing')), false);
    fs.writeFileSync(path.join(dir, R.PRERELEASE_OPT_IN_FILE), '');
    assert.strictEqual(Updater.prereleaseOptedIn(dir), true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('Updater.start does nothing outside the direct-download Mac build', () => {
  for (const c of [
    { platform: 'win32', mas: false, packaged: true },
    { platform: 'linux', mas: false, packaged: true },
    { platform: 'darwin', mas: true, packaged: true },
    { platform: 'darwin', mas: false, packaged: false },
  ]) {
    let touched = false;
    const state = {};
    const ctx = {
      app: { isPackaged: c.packaged, getVersion: () => '1.0.0' },
      platform: c.platform, mas: c.mas,
      getState: () => { touched = true; return state; },
      saveState: () => { touched = true; },
      showNotice: () => { touched = true; },
    };
    assert.strictEqual(Updater.available(ctx), false);
    assert.strictEqual(Updater.start(ctx), false);
    assert.strictEqual(touched, false);
  }
});

test('package.json: electron-updater is a dependency and publish targets GitHub Releases', () => {
  assert.ok(pkg.dependencies['electron-updater']);
  assert.strictEqual(pkg.build.publish.provider, 'github');
  assert.ok(pkg.build.publish.owner && pkg.build.publish.repo);
  assert.ok((pkg.build.mac.target || []).some((t) => (t.target || t) === 'zip'), 'mac zip target is needed for updates');
});

test('electron-updater is only required inside src/updater.js start path', () => {
  const src = path.join(root, 'src');
  for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.js'))) {
    const text = fs.readFileSync(path.join(src, f), 'utf8');
    if (f === 'updater.js') {
      assert.doesNotMatch(text.split('\n').filter((l) => !/^\s/.test(l)).join('\n'), /require\('electron-updater'\)/, 'must be lazy');
    } else {
      assert.doesNotMatch(text, /electron-updater/, f);
    }
  }
});

test('first run on the Mac build: notice first, no check until it is shown, once only', () => {
  const state = {};
  let saves = 0;
  let finish;
  const ctx = {
    app: { isPackaged: true, getVersion: () => '1.0.0' },
    platform: 'darwin', mas: false,
    getState: () => state, saveState: () => { saves++; },
    showNotice: (done) => { finish = done; },
  };
  assert.strictEqual(Updater.start(ctx), true);
  assert.ok(finish, 'notice was shown');
  assert.strictEqual(state.autoUpdate.noticeShown, true, 'flag persisted when shown');
  assert.strictEqual(state.autoUpdate.lastCheck, 0, 'no check before the notice is dismissed');
  assert.strictEqual(Updater.start(ctx), false, 'second start does nothing');
  finish(true); // user chose "Turn off"
  assert.strictEqual(state.autoUpdate.enabled, false);
  assert.strictEqual(state.autoUpdate.lastCheck, 0, 'off means no check');
});

test('shouldCheck: exact boundaries around the 24 hour rule and the future-time guard', () => {
  // exactly one day ahead is still "just checked"; one ms more is bogus and allows a check
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW + R.DAY_MS }, NOW), false);
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW + R.DAY_MS + 1 }, NOW), true);
  // checked this very instant
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NOW }, NOW), false);
});

test('shouldCheck: malformed saved data never enables a check before the notice or when off', () => {
  assert.strictEqual(R.shouldCheck({ enabled: true, noticeShown: 'true', lastCheck: 0 }, NOW), false, 'notice flag must be exactly true');
  assert.strictEqual(R.shouldCheck({ enabled: false, noticeShown: true, lastCheck: NaN }, NOW), false);
  assert.strictEqual(R.shouldCheck('garbage', NOW), false);
  assert.strictEqual(R.shouldCheck([], NOW), false);
  // a non-boolean enabled falls back to the default (on), but only after the notice
  assert.strictEqual(R.shouldCheck({ enabled: 'no', noticeShown: true, lastCheck: 0 }, NOW), true);
  // a non-finite last check is treated as never checked
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: NaN }, NOW), true);
  assert.strictEqual(R.shouldCheck({ ...on, lastCheck: Infinity }, NOW), true);
});

test('normalize: non-object input is repaired and the input is not mutated', () => {
  for (const bad of [undefined, 0, 'x', true, []]) {
    assert.deepStrictEqual(R.normalize(bad), R.defaultSettings());
  }
  const saved = { enabled: false, noticeShown: true, lastCheck: 7, extra: 'kept out' };
  const copy = { ...saved };
  const n = R.normalize(saved);
  assert.deepStrictEqual(saved, copy);
  assert.deepStrictEqual(Object.keys(n).sort(), ['enabled', 'lastCheck', 'noticeShown'], 'unknown keys are dropped');
  assert.notStrictEqual(R.defaultSettings(), R.defaultSettings(), 'defaults are a fresh object each time');
});

test('canAutoUpdate: truthy-but-not-true flags and a missing platform stay off', () => {
  assert.strictEqual(R.canAutoUpdate({ mas: false, packaged: true }), false);
  assert.strictEqual(R.canAutoUpdate({ platform: 'Darwin', mas: false, packaged: true }), false);
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: 1, packaged: true }), false);
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', packaged: true }), true, 'mas unset means not a MAS build');
  assert.strictEqual(R.canAutoUpdate({ platform: 'darwin', mas: false }), false, 'packaged unset means unpackaged');
});

test('updater options: only the minimal user-agent header is set', () => {
  const o = R.updaterOptions('2.3.4');
  assert.deepStrictEqual(Object.keys(o.requestHeaders), ['User-Agent']);
  assert.strictEqual(o.requestHeaders['User-Agent'], 'Mochi/2.3.4');
  assert.strictEqual(o.autoDownload, true);
  assert.strictEqual(R.userAgent(undefined), 'Mochi/undefined'); // never throws; callers pass app.getVersion()
});

test('Updater.start with the switch off and the notice already shown makes no check', () => {
  const state = { autoUpdate: { enabled: false, noticeShown: true, lastCheck: 0 } };
  let saves = 0;
  let noticed = false;
  const ctx = {
    app: { isPackaged: true, getVersion: () => '1.0.0', getPath: () => { throw new Error('must not be reached'); } },
    platform: 'darwin', mas: false,
    getState: () => state, saveState: () => { saves++; },
    showNotice: () => { noticed = true; },
  };
  // start() reports it is running (the hourly timer is unref'd), but no check is recorded or made
  // Use a fresh module copy so the "started" flag from other tests does not matter.
  const modPath = require.resolve('../src/updater');
  delete require.cache[modPath];
  const Fresh = require('../src/updater');
  try {
    assert.strictEqual(Fresh.start(ctx), true);
    assert.strictEqual(noticed, false, 'notice is not shown twice');
    assert.strictEqual(saves, 0, 'no check attempt was recorded');
    assert.strictEqual(state.autoUpdate.lastCheck, 0);
  } finally { delete require.cache[modPath]; }
});
