// The #129 worry test set stays valid: labels, counts, no crisis worries, no near-copies.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const file = path.join(root, 'test/data/worries-eval.jsonl');

test('worries-eval.jsonl passes tools/check-worry-set.mjs', { skip: !fs.existsSync(file) }, () => {
  const r = spawnSync(process.execPath, [path.join(root, 'tools/check-worry-set.mjs'), file], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /All checks pass/);
});

test('the checker rejects a bad set', () => {
  const tmp = path.join(require('os').tmpdir(), `bad-worries-${process.pid}.jsonl`);
  fs.writeFileSync(tmp, [
    JSON.stringify({ text: 'my landlord raised the rent', situations: ['not_a_situation'], timing: 'soon', event: null }),
    JSON.stringify({ text: 'today was a total write off', situations: ['bad_day'], timing: 'today', event: null }),
    JSON.stringify({ text: 'everything feels off and my chest is tight', situations: ['general', 'health_worry'], timing: 'unknown', event: null }),
  ].join('\n'));
  const r = spawnSync(process.execPath, [path.join(root, 'tools/check-worry-set.mjs'), tmp], { encoding: 'utf8' });
  fs.rmSync(tmp);
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /unknown situation "not_a_situation"/);
  assert.match(r.stdout, /bad timing "soon"/);
  assert.match(r.stdout, /near-copy/);
  assert.match(r.stdout, /need >= 300/);
  assert.match(r.stdout, /"general" alongside another situation/);
});
