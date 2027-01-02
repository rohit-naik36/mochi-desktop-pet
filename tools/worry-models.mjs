// node tools/worry-models.mjs fetch|embed|time|pairs [model id ...]   (#131)
// Compares small embedding models for smart worry matching. The models are in
// docs/ml/embedding-models.json. Files go to node_modules/.cache/worry-models, never into models/,
// so nothing here can end up in the app.
//   fetch  download each model and check it against the SHA-256 Hugging Face publishes
//   embed  work out the bank and example vectors with each model
//   time   load time, match time and memory, as the app uses it: one buddy, a fresh process per
//          run, models interleaved. ROUNDS=3 by default. Close other apps first.
//   pairs  worry by worry, where each model is right and the first one is wrong, and the other way
//          round, with a sign test: is the difference more than chance?
// Accuracy comes from worry-eval.mjs, which takes the same files:
//   SET=eval EMBED_PREFIX="query: " node tools/worry-eval.mjs <model.gguf> <vectors.bin>
// Worries stay on this computer; only "fetch" uses the network.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const dir = path.join(root, 'node_modules/.cache/worry-models');
const all = JSON.parse(fs.readFileSync(root + 'docs/ml/embedding-models.json', 'utf8'));
const [cmd, ...ids] = process.argv.slice(2);
const models = ids.length ? ids.map((id) => all.find((m) => m.id === id) || (() => { throw new Error('unknown model ' + id); })()) : all;
const gguf = (m) => path.join(dir, m.id + '.gguf');
const bin = (m) => path.join(dir, m.id + '.bin');
// worry-embed.js only accepts a vectors file made for its model id, and worry-eval.mjs always uses this one.
const ID = JSON.parse(fs.readFileSync(root + 'src/ai-models.json', 'utf8')).embedder.id;
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

async function fetchAll() {
  fs.mkdirSync(dir, { recursive: true });
  for (const m of models) {
    const tree = await (await fetch(`https://huggingface.co/api/models/${m.repo}/tree/main`)).json();
    const f = tree.find((x) => x.path === m.file);
    if (!f?.lfs) throw new Error(`${m.file} not found in ${m.repo}`);
    if (!fs.existsSync(gguf(m)) || sha(gguf(m)) !== f.lfs.oid) {
      const res = await fetch(`https://huggingface.co/${m.repo}/resolve/main/${m.file}`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      fs.writeFileSync(gguf(m), Buffer.from(await res.arrayBuffer()));
      if (sha(gguf(m)) !== f.lfs.oid) { fs.rmSync(gguf(m)); throw new Error(m.id + ': download check failed'); }
    }
    console.log(`${m.id}: ${(f.size / 1e6).toFixed(1)} MB, sha256 ${f.lfs.oid}`);
  }
}

// Same vectors as tools/embed-bank.mjs, worked out on a few single-thread contexts at once.
async function embedAll() {
  const Embed = require('../src/worry-embed.js');
  require('../src/worry-bank-data.js');
  const data = globalThis.WorryBankData;
  const { getLlama } = await import('node-llama-cpp');
  const llama = await getLlama({ gpu: false, logLevel: 'error' });
  for (const m of models) {
    const t0 = Date.now();
    const model = await llama.loadModel({ modelPath: gguf(m) });
    const ctxs = await Promise.all([1, 2, 3].map(() => model.createEmbeddingContext({ contextSize: 256, threads: 1 })));
    const bySkin = {};
    let dims = 0;
    for (const skin of [Embed.SITS, ...Object.keys(data)]) {
      const lines = skin === Embed.SITS ? Embed.exampleLines() : Embed.bankLines(data, skin);
      const out = new Array(lines.length);
      let next = 0;
      await Promise.all(ctxs.map(async (c) => {
        while (next < lines.length) { const i = next++; out[i] = Embed.toInt8((await c.getEmbeddingFor((m.prefix || '') + lines[i].text)).vector); }
      }));
      dims = out[0].length;
      const rows = new Int8Array(out.length * dims);
      out.forEach((v, i) => rows.set(v, i * dims));
      bySkin[skin] = { hash: Embed.bankHash(lines), rows };
    }
    Embed.writeVectors(bin(m), ID, dims, bySkin);
    await model.dispose();
    console.log(`${m.id}: ${dims} numbers per line, ${(fs.statSync(bin(m)).size / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}

const sets = () => ({
  eval: fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)).map((x) => [x.text, x.situations]),
  heldout: JSON.parse(fs.readFileSync(root + 'test/fixtures/worries-heldout.json', 'utf8')).cases,
});
function run(m, what) {
  const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url), what, m.id], { encoding: 'utf8', maxBuffer: 1e8 });
  const line = p.stdout.split('\n').find((l) => l.startsWith('RESULT'));
  if (!line) throw new Error(`${m.id}: ${p.stderr}`);
  return JSON.parse(line.slice(6));
}

// Two-sided sign test on the worries where the two models differ.
function signTest(a, b) {
  const n = a + b;
  let term = 2 ** -n, sum = 0;
  for (let i = 0; i <= Math.min(a, b); i++) { sum += term; term = (term * (n - i)) / (i + 1); }
  return Math.min(1, 2 * sum);
}
function pairsAll() {
  const got = models.map((m) => run(m, 'pairs-worker'));
  console.log(`| model | set | right | right where ${models[0].id} is wrong | wrong where it is right | p |\n|---|---|---|---|---|---|`);
  models.forEach((m, k) => {
    for (const set of Object.keys(got[0])) {
      let a = 0, b = 0;
      got[k][set].forEach((x, i) => { if (x > got[0][set][i]) a++; else if (x < got[0][set][i]) b++; });
      console.log(`| ${m.name} | ${set} | ${got[k][set].reduce((s, x) => s + x, 0)}/${got[k][set].length} | ${a} | ${b} | ${k ? signTest(a, b).toFixed(3) : '-'} |`);
    }
  });
}

// One fresh process: load as the app does (model, one buddy, examples), then match every worry once.
async function worker(m, pairs) {
  const Embed = require('../src/worry-embed.js');
  require('../src/worry-bank-data.js');
  const { prefixed } = await import('./prefixed-embedder.mjs');
  const worries = fs.readFileSync(root + 'test/data/worries-eval.jsonl', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l).text);
  const before = process.memoryUsage().rss;
  const t0 = performance.now();
  const e = Embed.create({ modelPath: gguf(m), modelId: ID, vectorFiles: [bin(m)], data: globalThis.WorryBankData, embedder: await prefixed(gguf(m), m.prefix) });
  if (!(await e.warm('smoke'))) throw new Error('load failed');
  const load = performance.now() - t0;
  const first = performance.now();
  await e.match(worries[0], 'smoke'); // fits the classifier, once
  const firstMs = performance.now() - first;
  if (pairs) {
    require('../src/worry-bank.js');
    const Worry = require('../src/worry.js');
    const right = {};
    for (const [set, rows] of Object.entries(sets())) {
      right[set] = [];
      for (const [text, ok] of rows) {
        const got = Worry.respond(text, '', 'en', null, 'smoke', { ranked: await e.match(text, 'smoke') }).bank;
        right[set].push(got ? Number(ok.includes(got)) : 0);
      }
    }
    return process.stdout.write('RESULT' + JSON.stringify(right) + '\n', () => process.exit(0));
  }
  const ms = [];
  for (const w of worries) { const t = performance.now(); await e.match(w, 'smoke'); ms.push(performance.now() - t); }
  process.stdout.write('RESULT' + JSON.stringify({ load, firstMs, ms, mb: (process.memoryUsage().rss - before) / 1e6 }) + '\n', () => process.exit(0));
}

function timeAll() {
  const got = Object.fromEntries(models.map((m) => [m.id, []]));
  for (let r = 0; r < Number(process.env.ROUNDS || 3); r++) for (const m of models) {
    got[m.id].push(run(m, 'worker'));
  }
  const at = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
  console.log('| model | file MB | load ms (median, range) | first match ms | match median ms (range over rounds) | p95 ms | memory MB |\n|---|---|---|---|---|---|---|');
  for (const m of models) {
    const g = got[m.id], med = g.map((x) => at(x.ms, 0.5)), load = g.map((x) => x.load), ms = g.flatMap((x) => x.ms), f = (x) => x.toFixed(1);
    console.log(`| ${m.name} | ${f(fs.statSync(gguf(m)).size / 1e6)} | ${Math.round(at(load, 0.5))} (${Math.round(Math.min(...load))}-${Math.round(Math.max(...load))}) | ${Math.round(at(g.map((x) => x.firstMs), 0.5))} | ${f(at(ms, 0.5))} (${f(Math.min(...med))}-${f(Math.max(...med))}) | ${f(at(ms, 0.95))} | ${Math.round(at(g.map((x) => x.mb), 0.5))} |`);
  }
}

if (cmd === 'fetch') await fetchAll();
else if (cmd === 'embed') { await embedAll(); process.exit(0); }
else if (cmd === 'time') timeAll();
else if (cmd === 'pairs') pairsAll();
else if (cmd === 'worker' || cmd === 'pairs-worker') await worker(models[0], cmd === 'pairs-worker');
else { console.error('usage: node tools/worry-models.mjs fetch|embed|time|pairs [model id ...]'); process.exit(1); }
