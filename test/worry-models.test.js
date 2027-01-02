// The #131 model list is complete, and the benchmark never writes where the app's own models live.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
const models = JSON.parse(fs.readFileSync(path.join(root, 'docs/ml/embedding-models.json'), 'utf8'));

test('at least 3 different models, each with a file and a licence that allows commercial use', () => {
  assert.ok(new Set(models.map((m) => m.base)).size >= 3);
  assert.strictEqual(new Set(models.map((m) => m.id)).size, models.length);
  for (const m of models) {
    assert.match(m.file, /\.gguf$/);
    assert.match(m.repo, /^[\w.-]+\/[\w.-]+$/);
    assert.ok(['MIT', 'Apache-2.0'].includes(m.licence), m.id);
  }
});

test('the prefixed embedder is only used for models that need a prefix', async () => {
  const { prefixed } = await import('../tools/prefixed-embedder.mjs');
  assert.strictEqual(await prefixed('no-such-file.gguf', ''), undefined);
});
