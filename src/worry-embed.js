// Smart worry matching (prototype): a small sentence-embedding model that ships
// inside Mochi turns the worry and every line in the buddy's response bank into
// "meaning" vectors, so Mochi can find the lines closest to what was actually said.
// It runs on this computer with node-llama-cpp (already used by ai.js): nothing is
// sent anywhere and nothing is downloaded. The bank's vectors are worked out ahead of
// time (tools/embed-bank.mjs) and shipped next to the model; if they are missing or
// out of date, they are worked out here once and kept in the app's own folder.
// worry-bank.js still decides what fits (timing, event, details) and falls back to
// its rules whenever this is not ready.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EXAMPLES = require('./worry-situations');

const MAGIC = 'MWV1';
const PER_SITUATION = 15;        // closest lines per situation handed to worry-bank.js
const SITS = '_situations';      // vectors-file key for the example worries
const IDLE_MS = 10 * 60 * 1000;  // unload the model after this long without a worry

// Every bank line of one buddy, in a fixed order: [{ s: situation, l: level, i: index, text }].
function bankLines(data, skin) {
  const out = [];
  for (const [s, levels] of Object.entries(data[skin] || {})) {
    if (s.startsWith('_')) continue;
    for (const [l, lines] of Object.entries(levels)) lines.forEach(([text], i) => out.push({ s, l, i, text }));
  }
  return out;
}
// The example worries (worry-situations.js) in the same shape, so they share the vectors file.
function exampleLines() {
  const out = [];
  for (const [s, list] of Object.entries(EXAMPLES)) list.forEach((text, i) => out.push({ s, l: 'example', i, text }));
  return out;
}
const bankHash = (lines) => crypto.createHash('sha256').update(lines.map((x) => `${x.s}|${x.l}|${x.text}`).join('\n')).digest('hex').slice(0, 16);

// Unit-length float vector -> int8 (x127). Dot products of two of these / 127^2 = cosine.
function toInt8(vec) {
  let n = 0;
  for (const x of vec) n += x * x;
  n = Math.sqrt(n) || 1;
  const out = new Int8Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = Math.max(-127, Math.min(127, Math.round((vec[i] / n) * 127)));
  return out;
}

// File: "MWV1", u32 header length, JSON header { model, dims, skins: { skin: { hash, count, offset } } }, int8 rows.
function writeVectors(file, model, dims, bySkin) {
  const skins = {};
  let offset = 0;
  for (const [skin, v] of Object.entries(bySkin)) { skins[skin] = { hash: v.hash, count: v.rows.length / dims, offset }; offset += v.rows.length; }
  const head = Buffer.from(JSON.stringify({ model, dims, skins }));
  const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const body = Buffer.concat(Object.values(bySkin).map((v) => Buffer.from(v.rows.buffer, v.rows.byteOffset, v.rows.length)));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.part', Buffer.concat([Buffer.from(MAGIC), len, head, body]));
  fs.renameSync(file + '.part', file);
}
function readVectors(file) {
  try {
    const buf = fs.readFileSync(file);
    if (buf.toString('latin1', 0, 4) !== MAGIC) return null;
    const n = buf.readUInt32LE(4);
    const head = JSON.parse(buf.toString('utf8', 8, 8 + n));
    const base = 8 + n;
    const skins = {};
    for (const [skin, h] of Object.entries(head.skins)) {
      skins[skin] = { hash: h.hash, rows: new Int8Array(buf.buffer, buf.byteOffset + base + h.offset, h.count * head.dims) };
    }
    return { model: head.model, dims: head.dims, skins };
  } catch { return null; }
}

function scoresFor(q, rows, dims, count) {
  const scores = new Float32Array(count);
  for (let r = 0; r < count; r++) {
    let s = 0;
    const o = r * dims;
    for (let d = 0; d < dims; d++) s += q[d] * rows[o + d];
    scores[r] = s / 16129; // 127 * 127: back to a cosine
  }
  return scores;
}
const round = (x) => Math.round(x * 1000) / 1000;

// A small linear classifier over the example worries (ridge regression to +1/-1 per situation):
// W = (X'X + lambda I)^-1 X'Y, solved with a Cholesky factorisation. Takes a few ms, so it is
// worked out whenever the examples are loaded rather than shipped.
const LAMBDA = 1;
function trainClassifier(examples) {
  const { rows, dims, lines } = examples;
  const classes = [...new Set(lines.map((x) => x.s))];
  const n = lines.length, c = classes.length;
  const X = new Float64Array(n * dims);
  for (let r = 0; r < n; r++) for (let d = 0; d < dims; d++) X[r * dims + d] = rows[r * dims + d] / 127;
  const A = new Float64Array(dims * dims);
  const B = new Float64Array(dims * c);
  for (let r = 0; r < n; r++) {
    const o = r * dims, k = classes.indexOf(lines[r].s);
    for (let i = 0; i < dims; i++) {
      const xi = X[o + i];
      if (!xi) continue;
      for (let j = 0; j <= i; j++) A[i * dims + j] += xi * X[o + j];
      for (let y = 0; y < c; y++) B[i * c + y] += xi * (y === k ? 1 : -1);
    }
  }
  for (let i = 0; i < dims; i++) { A[i * dims + i] += LAMBDA; for (let j = 0; j < i; j++) A[j * dims + i] = A[i * dims + j]; }
  // Cholesky: A = L L'
  for (let i = 0; i < dims; i++) for (let j = 0; j <= i; j++) {
    let sum = A[i * dims + j];
    for (let k = 0; k < j; k++) sum -= A[i * dims + k] * A[j * dims + k];
    A[i * dims + j] = i === j ? Math.sqrt(sum) : sum / A[j * dims + j];
  }
  const W = new Float64Array(dims * c);
  for (let y = 0; y < c; y++) {
    const z = new Float64Array(dims);
    for (let i = 0; i < dims; i++) { let sum = B[i * c + y]; for (let k = 0; k < i; k++) sum -= A[i * dims + k] * z[k]; z[i] = sum / A[i * dims + i]; }
    for (let i = dims - 1; i >= 0; i--) { let sum = z[i]; for (let k = i + 1; k < dims; k++) sum -= A[k * dims + i] * W[k * c + y]; W[i * c + y] = sum / A[i * dims + i]; }
  }
  return { classes, W, dims };
}

// How strongly the worry belongs to each situation (the classifier's score), best first, and the
// closest bank lines in each situation, best first.
// { situations: [{ s, score }], lines: [{ s, l, i, score }] }
function rank(query, bank, examples, perSituation = PER_SITUATION) {
  const q = toInt8(query);
  const clf = examples.clf || (examples.clf = trainClassifier(examples));
  const situations = clf.classes.map((s, y) => {
    let sum = 0;
    for (let d = 0; d < clf.dims; d++) sum += (q[d] / 127) * clf.W[d * clf.classes.length + y];
    return { s, score: round(sum) };
  }).sort((a, b) => b.score - a.score);
  const sc = scoresFor(q, bank.rows, bank.dims, bank.lines.length);
  const groups = {};
  bank.lines.forEach((x, r) => (groups[x.s] = groups[x.s] || []).push(r));
  const lines = [];
  for (const rs of Object.values(groups)) {
    rs.sort((a, b) => sc[b] - sc[a]);
    for (const r of rs.slice(0, perSituation)) lines.push({ s: bank.lines[r].s, l: bank.lines[r].l, i: bank.lines[r].i, score: round(sc[r]) });
  }
  return { situations, lines };
}

// opts: { modelPath, modelId, vectorFiles: [shipped, cache], cacheFile, data, embedder? (for tests), fresh? (ignore files) }
function create(opts) {
  let llama = null, model = null, ctx = null, loading = null, idle = null;
  const ready = {};   // skin -> { rows, lines }
  const lines = { [SITS]: exampleLines() };   // skin -> bankLines

  async function embedder() {
    if (opts.embedder) return opts.embedder;
    if (ctx) return ctx;
    const L = await import('node-llama-cpp');
    llama = llama || await L.getLlama({ gpu: false, logLevel: 'error' }); // tiny model: CPU is fast enough and avoids GPU start-up
    model = await llama.loadModel({ modelPath: opts.modelPath });
    ctx = await model.createEmbeddingContext({ contextSize: 256 });
    return ctx;
  }
  const embed = async (text) => Float32Array.from((await (await embedder()).getEmbeddingFor(text)).vector);

  function fromFiles(skin) {
    const ls = lines[skin] || (lines[skin] = bankLines(opts.data, skin));
    const hash = bankHash(ls);
    if (opts.fresh) return null;
    for (const f of opts.vectorFiles || []) {
      const v = f && readVectors(f);
      const s = v && v.model === opts.modelId && v.skins[skin];
      if (s && s.hash === hash && s.rows.length === ls.length * v.dims) return { rows: s.rows, dims: v.dims, lines: ls };
    }
    return null;
  }

  // Work out a buddy's bank vectors here (one-off, a few seconds) and keep them in the cache file.
  async function build(skin) {
    const ls = lines[skin] || (lines[skin] = bankLines(opts.data, skin));
    let dims = 0;
    const parts = [];
    for (const x of ls) { const v = toInt8(await embed(x.text)); dims = v.length; parts.push(v); }
    const rows = new Int8Array(parts.length * dims);
    parts.forEach((v, i) => rows.set(v, i * dims));
    if (opts.cacheFile) {
      const old = readVectors(opts.cacheFile);
      const keep = {};
      if (old && old.model === opts.modelId && old.dims === dims) for (const [k, v] of Object.entries(old.skins)) if (k !== skin) keep[k] = { hash: v.hash, rows: v.rows };
      try { writeVectors(opts.cacheFile, opts.modelId, dims, { ...keep, [skin]: { hash: bankHash(ls), rows } }); } catch { /* cache is optional */ }
    }
    return { rows, dims, lines: ls };
  }

  function touch() {
    clearTimeout(idle);
    idle = setTimeout(unload, IDLE_MS);
    if (idle.unref) idle.unref();
  }
  async function unload() {
    const c = ctx, m = model;
    ctx = null; model = null;
    if (c) await c.dispose().catch(() => {});
    if (m) await m.dispose().catch(() => {});
  }

  // Load the model and the buddy's vectors in the background (Feed me a worry just opened).
  function warm(skin) {
    if (!available()) return Promise.resolve(false);
    touch();
    if (ready[skin] && ready[SITS]) return embedder().then(() => true, () => false);
    if (loading) return loading;
    loading = (async () => {
      await embedder();
      if (!ready[SITS]) ready[SITS] = fromFiles(SITS) || await build(SITS);
      ready[skin] = fromFiles(skin) || await build(skin);
      return true;
    })().catch(() => false).finally(() => { loading = null; });
    return loading;
  }

  // Situations and bank lines ranked for this worry (see rank), or null if the model or this
  // buddy's vectors aren't ready yet.
  async function match(text, skin) {
    const r = ready[skin];
    if (!r || !ready[SITS] || loading) { warm(skin); return null; }
    touch();
    const q = await embed(String(text).slice(0, 500));
    return rank(q, r, ready[SITS]);
  }

  function available() { return !!opts.embedder || (!!opts.modelPath && fs.existsSync(opts.modelPath)); }

  return { warm, match, unload, available, embed, build };
}

module.exports = { create, bankLines, exampleLines, bankHash, toInt8, rank, trainClassifier, writeVectors, readVectors, SITS, PER_SITUATION };
