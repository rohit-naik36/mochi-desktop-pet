// "Notice which app I'm in" (off unless the user turns it on). Once a minute
// Mochi asks the system for the NAME of the app in front, like "EXCEL" or
// "Google Chrome", and maps it to a kind of app for a playful line. Window
// titles, screen contents and websites are never read; nothing is saved or sent.
const { spawn, execFile } = require('child_process');

const KINDS = {
  excel: /^(excel|microsoft excel)$/i,
  word: /^(winword|microsoft word|pages)$/i,
  slides: /^(powerpnt|microsoft powerpoint|keynote)$/i,
  mail: /^(outlook|olk|microsoft outlook|mail|thunderbird)$/i,
  chat: /^(ms-teams|teams|microsoft teams|slack|whatsapp(\.root)?)$/i,
  code: /^(code|visual studio code|cursor|devenv|idea64|pycharm64|webstorm64|intellij idea|pycharm|xcode|windowsterminal|terminal|iterm2|android studio|studio64)$/i,
  browser: /^(chrome|google chrome|msedge|microsoft edge|firefox|brave|brave browser|safari|arc|opera)$/i,
  design: /^(figma|photoshop|adobe photoshop.*|illustrator|adobe illustrator.*|canva)$/i,
};

function kindOf(name) {
  const n = String(name || '').trim();
  for (const [k, re] of Object.entries(KINDS)) if (re.test(n)) return k;
  return null;
}

// Apps that are almost never the task: games, video and fun chat. Used only
// during a focus session, to catch a sneaky slip with a playful line.
const DISTRACTIONS = {
  game: /^(steam|steamwebhelper|epicgameslauncher|epic games launcher|battle\.net|riotclientservices|riot client|leagueclient|league of legends|valorant|robloxplayerbeta|roblox|minecraft|minecraftlauncher|fortniteclient-win64-shipping|genshinimpact|xboxapp|xbox)$/i,
  video: /^(vlc|netflix|tv|primevideo|prime video|disney\+|hotstar|iina|plex)$/i,
  social: /^(discord|telegram|instagram|messenger|tiktok)$/i,
};

function distractionOf(name) {
  const n = String(name || '').trim();
  for (const [k, re] of Object.entries(DISTRACTIONS)) if (re.test(n)) return k;
  return null;
}

// Focus slip: a distraction in front on two readings in a row (about a
// minute apart) during a focus session. At most one catch every 15 minutes.
// `s` holds { since, last } between calls, in memory only.
const SLIP_AFTER_MS = 50 * 1000;
const SLIP_GAP_MS = 15 * 60 * 1000;
function focusSlip(s, distraction, now, focusUntil) {
  if (!(focusUntil > now) || !distraction) { s.since = 0; return false; }
  if (!s.since) { s.since = now; return false; }
  if (now - s.since < SLIP_AFTER_MS || now - (s.last || 0) < SLIP_GAP_MS) return false;
  s.last = now;
  s.since = now;
  return true;
}

const WIN_SCRIPT = `
Add-Type @"
using System; using System.Runtime.InteropServices;
public class MochiFg {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
}
"@
while ($true) {
  [uint32]$p = 0
  [void][MochiFg]::GetWindowThreadProcessId([MochiFg]::GetForegroundWindow(), [ref]$p)
  try { $n = (Get-Process -Id $p -ErrorAction Stop).ProcessName } catch { $n = '' }
  [Console]::Out.WriteLine($n); [Console]::Out.Flush()
  Start-Sleep -Seconds 60
}`;

let child = null, macTimer = null;

const run = (cmd, args) => new Promise((resolve) => {
  execFile(cmd, args, { timeout: 4000 }, (err, out) => resolve(err ? '' : String(out)));
});

async function macFront() {
  const asn = (await run('lsappinfo', ['front'])).trim();
  if (!asn) return '';
  const info = await run('lsappinfo', ['info', '-only', 'name', asn]);
  const m = /=\s*"([^"]*)"/.exec(info);
  return m ? m[1] : '';
}

const supported = () => process.platform === 'win32' || process.platform === 'darwin';

// Calls onApp(kind, distraction) about once a minute; each is null for any other app.
function start(onApp) {
  stop();
  if (process.platform === 'win32') {
    child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WIN_SCRIPT], { windowsHide: true });
    let buf = '';
    child.stdout.on('data', (d) => {
      buf += d;
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const l of lines) onApp(kindOf(l), distractionOf(l));
    });
    child.on('error', () => { child = null; });
    child.on('exit', () => { child = null; });
  } else if (process.platform === 'darwin') {
    const tick = async () => { const n = await macFront(); onApp(kindOf(n), distractionOf(n)); };
    tick();
    macTimer = setInterval(tick, 60_000);
  }
}

function stop() {
  if (child) { try { child.kill(); } catch {} child = null; }
  clearInterval(macTimer);
  macTimer = null;
}

module.exports = { start, stop, kindOf, distractionOf, focusSlip, supported, WIN_SCRIPT };
