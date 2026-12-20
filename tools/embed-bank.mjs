// node tools/embed-bank.mjs [model.gguf] [out.bin]
// Works out the "meaning" vectors of every line in the worry bank (src/worry-bank-data.js)
// with the smart-matching model (src/ai-models.json, "embedder"), so the app doesn't have to.
// tools/fetch-model.mjs runs this after fetching the model; electron-builder ships
// models/worry-vectors.bin next to it. Re-run it whenever the bank changes: the app checks
// each buddy's lines against the file and works out stale ones itself.
import fs from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const Embed = require('../src/worry-embed.js');
require('../src/worry-bank-data.js');
const cfg = JSON.parse(fs.readFileSync(new URL('../src/ai-models.json', import.meta.url), 'utf8'));
const id = cfg.embedder.id;
const modelPath = process.argv[2] || fileURLToPath(new URL(`../models/${id}.gguf`, import.meta.url));
const out = process.argv[3] || fileURLToPath(new URL('../models/worry-vectors.bin', import.meta.url));

const data = globalThis.WorryBankData;
const e = Embed.create({ modelPath, modelId: id, data });
const bySkin = {};
let dims = 0;
const t0 = Date.now();
for (const skin of [Embed.SITS, ...Object.keys(data)]) {
  const r = await e.build(skin);
  dims = r.dims;
  bySkin[skin] = { hash: Embed.bankHash(r.lines), rows: r.rows };
  console.log(`${skin}: ${r.lines.length} lines`);
}
Embed.writeVectors(out, id, dims, bySkin);
await e.unload();
console.log(`wrote ${out} (${Math.round(fs.statSync(out).size / 1e5) / 10} MB) in ${Math.round((Date.now() - t0) / 100) / 10}s`);
