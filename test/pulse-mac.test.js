const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n'); // Windows checkouts can have CRLF
const pkg = JSON.parse(read('package.json'));

// Load pulse/main.js against a stand-in for Electron, as if on `platform`.
function startPulse(platform, workArea) {
  const seen = { menu: undefined, win: null, modelId: null };
  const fake = {
    app: {
      name: 'Mochi Pulse',
      setAppUserModelId(id) {
        if (platform !== 'win32') throw new Error('Electron has no setAppUserModelId here');
        seen.modelId = id;
      },
      requestSingleInstanceLock: () => true,
      on() {},
      whenReady: () => ({ then: (fn) => fn() }),
      getPath: () => '/tmp',
    },
    BrowserWindow: function (opts) { seen.win = opts; return { loadFile() {}, webContents: { on() {}, setWindowOpenHandler() {} } }; },
    Menu: { setApplicationMenu(m) { seen.menu = m; }, buildFromTemplate: (t) => t },
    dialog: {}, ipcMain: { handle() {} }, shell: {},
    screen: { getPrimaryDisplay: () => ({ workArea }) },
  };
  const real = Object.getOwnPropertyDescriptor(process, 'platform');
  const load = Module._load;
  const file = require.resolve('../pulse/main.js');
  Object.defineProperty(process, 'platform', { value: platform });
  Module._load = function (request, ...rest) { return request === 'electron' ? fake : load.call(this, request, ...rest); };
  try {
    delete require.cache[file];
    require(file);
  } finally {
    Module._load = load;
    Object.defineProperty(process, 'platform', real);
    delete require.cache[file];
  }
  return seen;
}

test('Pulse starts on a Mac with the standard menus, so the key can be pasted and the app quit', () => {
  const s = startPulse('darwin', { width: 1470, height: 919 });
  assert.strictEqual(s.modelId, null, 'no Windows-only call on a Mac');
  const roles = s.menu.flatMap((m) => m.submenu.map((i) => i.role)).filter(Boolean);
  for (const r of ['paste', 'copy', 'selectAll', 'quit', 'close']) assert.ok(roles.includes(r), r);
  assert.ok(s.win.height <= 919 - 40, 'fits a 13-inch MacBook Air');
});

test('Pulse on Windows is as before: no menu bar, its own taskbar id, full size', () => {
  const s = startPulse('win32', { width: 1920, height: 1040 });
  assert.strictEqual(s.menu, null);
  assert.strictEqual(s.modelId, 'com.mochi.pulse');
  assert.strictEqual(s.win.width, 1320);
  assert.strictEqual(s.win.height, 900);
});

test('Pulse builds for a Mac like Mochi does, and only as a workflow artifact', () => {
  const y = read('pulse/electron-builder.yml');
  const mac = y.slice(y.indexOf('\nmac:'));
  assert.match(mac, /target: dmg/);
  assert.match(mac, /arch: \[universal\]/);
  assert.match(mac, /artifactName: Mochi-Pulse-\$\{version\}-mac\.\$\{ext\}/);
  assert.match(mac, /hardenedRuntime: true/);
  assert.ok(!/LSUIElement/.test(mac), 'Pulse is a normal window app with a Dock icon');
  for (const f of mac.match(/entitlements(?:Inherit)?: (\S+)/g).map((l) => l.split(': ')[1])) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  // A files list of only "!" patterns makes electron-builder pack the whole repo.
  const files = mac.slice(mac.indexOf('files:')).split('\n').slice(1).filter((l) => /^\s+- /.test(l));
  assert.ok(files.some((l) => /- pulse\/\*\*\/\*/.test(l)), 'the Mac file list names pulse/ itself');
  assert.ok(files.some((l) => /"!node_modules\/\*\*"/.test(l)));
  assert.match(pkg.scripts['dist:pulse:mac'], /--config pulse\/electron-builder\.yml --mac --publish never/);

  const wf = read('.github/workflows/build-pulse.yml');
  assert.ok(!/action-gh-release|softprops/.test(wf), 'never published as a release');
  const signedAt = wf.indexOf('\n  mac-signed:');
  const unsigned = wf.slice(wf.indexOf('\n  mac:'), signedAt);
  const signed = wf.slice(signedAt);
  assert.match(unsigned, /if: github\.ref != 'refs\/heads\/main'/);
  assert.ok(!/secrets\.|environment:/.test(unsigned), 'the unsigned job never sees a secret');
  assert.match(signed, /if: github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'/);
  assert.match(signed, /environment: mac-signing/);
});
