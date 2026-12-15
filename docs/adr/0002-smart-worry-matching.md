# ADR 0002: Smart worry matching (prototype)

Status: Proposed. Prototype for review, stacked on the fit rules in PR #127.

## Context

Feed me a worry answers English worries with a written line from the buddy's response bank (`src/worry-bank-data.js`, 3,000 lines per buddy in 20 situations). `worry-bank.js` picks the situation from situation words (regexes). PR #127 added fit rules (timing, event type, no assumed details) and a neutral general fallback when no situation word matches.

Regexes miss paraphrases. "We had to put our dog down today" names no grief word, so it gets a general line; "running on four hours of sleep" gets a health line because of "hours". Nobody has labelled user worries, so training our own classifier is not an option, and worries must never leave the device.

## Decision

Use a small sentence-embedding model on the device and a tiny classifier trained on example worries. Keep #127's rules as the filter and the fallback.

- Model: bge-small-en-v1.5 (MIT), Q8_0 GGUF, 36.8 MB. It runs with `node-llama-cpp`, which Mochi already ships for the offline AI, so there is no new dependency and no new native binary. CPU only. all-MiniLM-L6-v2 (25 MB) was tried first and scored about 5 points lower on the tuning set (see below).
- Example worries: `src/worry-situations.js` has 40 short example worries for each of the 20 situations, plus `general` for worries too vague to name one (840 in all). A ridge-regression classifier is fitted to them when the model loads (about 150 ms, no training data shipped beyond the examples).
- Bank vectors: worked out ahead of time by `tools/embed-bank.mjs` (run by `tools/fetch-model.mjs` in the build) into `models/worry-vectors.bin`: int8, 384 numbers per line, 6.1 MB for all five buddies and the examples. The file records a hash of each buddy's lines. If it is missing or out of date, the app works out that buddy once, in the background, and keeps it in its own folder.
- Picking (`worry-bank.js`):
  1. If the classifier says `general`, the bank's neutral lines are used.
  2. A situation the worry names outright (situation words) is used if the classifier also ranks it in its top 3. Otherwise the classifier's top situation is used.
  3. Grief and job loss need a clear lead over the next situation. Good news is never guessed: `worry.js` decides that from the words.
  4. Within the situation, the 15 closest lines go through #127's fit rules, and Mochi picks among the closest few.
  5. If the model isn't loaded yet, the rules pick exactly as before.
- Wiring: the model loads in the main process when Feed me a worry opens. While Mochi eats (at least 1.5 s), the play window asks for the ranking over IPC (`worry-match`, play window only, 800 ms cap) and the bank picks again. Crisis, harm and hopeless worries never reach the bank. Nothing is stored or sent. The model unloads after 10 idle minutes.

## Evaluation

`tools/worry-eval.mjs` scores replies on two sets of worries:
- **Tuning set:** 165 worries (60 in the script, 105 in `test/fixtures/worries-dev.json`). Examples, thresholds and the model were chosen on this set only.
- **Held-out set:** 210 worries in `test/fixtures/worries-heldout.json`, about 10 per situation plus 10 vague ones. They were written before any tuning and are kept out of the examples. Short, lowercase and typo'd worries are included.

Each worry is scored for 5 buddies and 20 picks. **Fits** means the reply is from a situation a person would accept (or the neutral line, for a vague worry), and says nothing the worry rules out.

Held-out results:

| | fits | wrong situation | neutral line for a specific worry |
|---|---|---|---|
| old (develop) | 33.6% | 66.3% | 0% |
| rules (#127) | 32.7% | 12.3% | 59.8% |
| first prototype (6 examples, MiniLM) | 66.8% | 13.5% | 22.1% |
| **this (840 examples, classifier, bge-small)** | **82.5%** | 11.0% | 10.8% |
| same with all-MiniLM-L6-v2 (the Hugging Face file, hash checked) | 78.8% | 17.3% | 6.7% |

On the tuning set the same setup scores 87.2% (MiniLM: 81.1%).

Honesty notes:
- After the first held-out run (84.0%) I looked at its misses. Three of them were harmful: "my uncle passed this morning" was treated as good news, because "passed" read as an exam. That came from `worry.js`, not the model. I fixed it (a person or pet followed by "passed" is a loss) and stopped the classifier from ever guessing good news. That cost 1.5 points and brought the score to 82.5%. Nothing else was tuned on the held-out set.
- One person wrote all of the examples, the tuning set and the held-out set. A held-out set written by other people would be a fairer test.
- The bge-small file was converted locally from the same weights. The MiniLM file is the exact Hugging Face download (SHA-256 checked on Rohit's Mac).

### Why not 98%
- On the tuning set, doubling the examples from 20 to 40 per situation moved the classifier only from about 89% to 91%. The curve is flattening.
- Most remaining misses are worries that honestly sit between situations. Examples: "broke production at work today and everyone noticed" (bad day or mistake?), "completely knackered after the move" (exhausted or bad day?), "my weekends are just sleep and phone" (bored or sleep?). People would disagree on a fair share of these too.
- A small on-device model also misreads idioms: "our cat had to be put to sleep" is read as sleep, not loss.
- To get near 98% on worries it hasn't seen would take a much bigger model (hundreds of MB) or the on-device LLM (2B, Teams only). You can push "no wrong replies" toward 98% by using the neutral line whenever the classifier is unsure, but then far fewer worries get a specific reply.

Measured on a 4-core cloud Linux CPU: a match takes about 11 ms (median), and the classifier fits in about 150 ms. Size added to the app is 36.8 MB for the model plus 6.1 MB of vectors.

## Consequences

- Installers grow by about 43 MB. The Qwen model already ships the same way, through `extraResources`.
- Changing the bank or the examples means re-running `tools/embed-bank.mjs` (the build does it). A stale file is caught by its hash and rebuilt on the device.
- English only, like the bank.
