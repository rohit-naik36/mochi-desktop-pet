// Good-news words in sad worries ("passed suddenly", "my ex got engaged") must not get a party.
const test = require('node:test');
const assert = require('node:assert');
require('../src/worry-bank-data');
require('../src/worry-bank');
const Worry = require('../src/worry');

const SKINS = ['smoke', 'cinder', 'mist', 'dusk', 'hope'];
const each = (texts, check) => {
  for (const text of texts) for (const skin of SKINS) check(Worry.respond(text, 'Asha', 'en', null, skin), `${skin}: ${text}`);
};

test('someone who "passed" has died: a gentle grief reply, never a party', () => {
  each([
    'a client i worked with for years passed suddenly',
    'my old teacher passed last night',
    'my uncle passed this morning',
    'my grandpa passed on tuesday',
    'my dog passed!!',
    'a coworker of mine passed over the weekend',
    'a girl from my class passed',
    'My grandmother has passed',
    'our dog passed yesterday and the house is so quiet',
    'he passed in his sleep',
    'my friend from college passed unexpectedly',
    'my aunt passed and I am scared for my cousins',
    "my mentor just passed, I didn't get to say goodbye",
    'the neighbour who raised me passed peacefully on sunday',
  ], (r, msg) => {
    assert.ok(!r.celebrate, msg);
    assert.strictEqual(r.gentle, true, msg);
    assert.strictEqual(r.bank, 'grief', msg);
  });
});

test("someone else's win that stings is not good news", () => {
  each([
    'my ex just got engaged',
    'my ex got engaged!!',
    'she got the promotion!',
    'my ex-husband got married last weekend',
    'everyone got promoted except me',
    'my colleague got promoted',
    'my coworker got the promotion I wanted',
    'all my friends got married and I am still single',
    'my best friend got engaged and I feel so left behind',
    'they selected someone else, she got the job',
    'the new guy got a raise',
    'she got my promotion',
  ], (r, msg) => assert.ok(!r.celebrate, msg));
});

test('good-news words used in another sense are not good news', () => {
  each([
    'I got passed over for the promotion',
    'the deadline passed and I have nothing',
    'my birthday passed and nobody said a word',
    'he passed my work off as his own',
    'I tried to help and made it worse',
    'why did it have to be this week',
    'I did it again, I snapped at my kids',
    'I was selected for redundancy',
    'the offer letter was withdrawn',
    'I cleared my desk today, last day',
    'the landlord won the case and we have to leave',
    'did it matter at all',
    'the promoted guy keeps bossing me',
    'I won nothing this year',
  ], (r, msg) => assert.ok(!r.celebrate, msg));
});

test('a win that feels bad is not a party', () => {
  each([
    'I got promoted but I feel like a fraud',
    'I got the job and it feels like an accident',
    "I got promoted and I don't think I can do it",
    'I got the job and I feel sick about leaving my team',
    'got a raise but I am so exhausted',
    'I graduated and I feel nothing',
    'I aced the test and my parents still said nothing',
    'we got engaged and now we fight every day',
    'we shipped and it broke production',
    'excited for the trip but money is tight',
    'my best friend got the job we both applied for',
  ], (r, msg) => assert.ok(!r.celebrate, msg));
});

test('real good news still gets a party', () => {
  each([
    'I got promoted!', 'I passed!', 'passed my driving test', 'I finally passed my exam', 'we won the pitch', 'I got the job',
    'my friend got engaged and I am so happy', 'my sister got engaged', 'my son passed his exams', 'my daughter passed!', 'she passed her driving test', 'my daughter passed her exams',
    'I was so stressed but I passed', 'it was a horrible month but we launched', 'my boss told me I got promoted', 'they selected me for the team', 'I got a raise', 'the other day my team won', 'good news, the scan is clear',
    'she said yes, we got engaged', 'I cleared my interview', 'I got accepted into the course', 'my colleague got promoted and I am so proud',
    'I made it', 'I did it', 'finally finished my thesis', 'we shipped', 'our team won', 'Finally, promoted!', 'I got the job 🎉', 'yay', 'the client loved it, best day',
  ], (r, msg) => {
    assert.strictEqual(r.celebrate, true, msg);
    assert.strictEqual(r.bank, 'good_news', msg);
  });
});

test('Hindi and Hinglish good news still gets a party', () => {
  for (const [text, lang] of [['mujhe job mil gayi', 'hinglish'], ['main pass ho gaya', 'hinglish'], ['मुझे नौकरी मिल गई', 'hi'], ['मैं पास हो गया', 'hi']]) {
    assert.strictEqual(Worry.respond(text, 'Asha', lang).celebrate, true, text);
  }
});
