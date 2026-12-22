// For #130 experiments only: loads a copy of src/worry-bank.js with one guard changed, so a fix can
// be measured before anyone edits the app. Nothing in src/ is touched; the copy lives in the OS temp
// folder. Require this before src/worry.js; it replaces globalThis.WorryBank and returns the copy.
//   GOOD_NEWS_LEAD=0.2   let the classifier pick good news when it leads #2 by at least this much
//                        (the app never lets it: worry.js decides good news from the words alone)
//   SENSITIVE_LEAD=0.1   the lead grief and job_loss need (the app uses 0.15)
const fs = require('fs');
const os = require('os');
const path = require('path');

module.exports = function load() {
  const src = path.join(__dirname, '..', 'src', 'worry-bank.js');
  const gn = process.env.GOOD_NEWS_LEAD, sens = process.env.SENSITIVE_LEAD;
  if (!gn && !sens) return require(src);
  const from = 'const SENSITIVE = { grief: 0.15, job_loss: 0.15, good_news: Infinity };';
  let code = fs.readFileSync(src, 'utf8');
  if (!code.includes(from)) throw new Error('worry-bank.js changed: update tools/try-bank-fix.cjs');
  const s = sens ? Number(sens) : 0.15;
  code = code.replace(from, `const SENSITIVE = { grief: ${s}, job_loss: ${s}, good_news: ${gn ? Number(gn) : 'Infinity'} };`);
  const out = path.join(os.tmpdir(), `worry-bank-try-${process.pid}.js`);
  fs.writeFileSync(out, code);
  delete globalThis.WorryBank;
  const bank = require(out);
  fs.unlinkSync(out);
  console.error(`(experiment: worry-bank.js with ${gn ? `good news guessed at lead >= ${gn}` : ''}${gn && sens ? ', ' : ''}${sens ? `grief/job_loss lead ${sens}` : ''})`);
  return bank;
};
