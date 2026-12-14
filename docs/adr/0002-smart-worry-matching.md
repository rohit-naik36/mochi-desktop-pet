# ADR 0002: Smart worry matching (prototype)

Status: Proposed. Prototype for review, stacked on the fit rules in PR #127.

## Context

Feed me a worry answers English worries with a written line from the buddy's response bank (`src/worry-bank-data.js`, 3,000 lines per buddy in 20 situations). `worry-bank.js` picks the situation from situation words (regexes). PR #127 added fit rules (timing, event type, no assumed details) and a neutral general fallback when no situation word matches.

Regexes miss paraphrases. "We had to put our dog down today" names no grief word, so it gets a general line; "running on four hours of sleep" gets a health line because of "hours". Nobody has labelled user worries, so training our own classifier is not an option, and worries must never leave the device.

## Decision

Use a small sentence-embedding model on the device to rank bank lines by meaning, and keep #127's rules as the filter and the fallback.

- Model: all-MiniLM-L6-v2 (Apache 2.0), Q8_0 GGUF, 24.9 MB. It runs with `node-llama-cpp`, which Mochi already ships for the offline AI, so there is no new dependency and no new native binary. CPU only.
- Example worries: `src/worry-situations.js` holds 6 short example worries per situation. A worry's situation score is the mean of its 3 closest examples. This works better than voting with bank lines, because bank lines are replies, not worries.
- Bank vectors: worked out ahead of time by `tools/embed-bank.mjs` (run by `tools/fetch-model.mjs` in the build) into `models/worry-vectors.bin`: int8, 384 numbers per line, 5.8 MB for all five buddies. The file records a hash of each buddy's lines. If it is missing or out of date, the app works out that buddy once (about 18 s on a 4-core cloud CPU, in the background) and keeps it in its own folder.
- Picking (`worry-bank.js`):
  1. A situation the worry names outright (situation words, or good news) still wins.
  2. Otherwise the closest situation is used only if it scores 0.30 or more and leads the next one by 0.02 or more. Grief and job loss need 0.40 and a 0.05 lead. Good news is never guessed.
  3. Within the situation, the 15 closest lines go through #127's fit rules, and Mochi picks among the closest few (up to 4, within 0.08 of the best).
  4. If any step is unsure, or the model isn't loaded yet, the rules pick exactly as before.
- Wiring: the model loads in the main process when Feed me a worry opens. While Mochi eats (at least 1.5 s), the play window asks for the ranking over IPC (`worry-match`, play window only, 800 ms cap) and the bank picks again. Crisis, harm and hopeless worries never reach the bank, as before. Nothing is stored or sent. The model unloads after 10 idle minutes.

## Evaluation

`tools/worry-eval.mjs`: 60 realistic worries written for this (35 of them use none of the situation words, on purpose), 5 buddies, 20 picks each. "Right" means one of the situations a person would accept; "general" is the safe neutral line; "ruled out" means the reply said something the worry rules out (night-before lines for an interview today, exam lines for an interview, and so on). Closeness is the cosine between the worry and the picked line, scored by a different model (bge-small-en-v1.5) so the matcher doesn't grade itself.

| | right situation | general (safe, unspecific) | wrong situation | says something the worry rules out | closeness (judge model) |
|---|---|---|---|---|---|
| old (develop) | 62% | 0% | 38% | 1% | 0.566 |
| rules (#127) | 58% | 37% | 5% | 0% | 0.580 |
| smart (this) | 82% | 12% | 7% | 0% | 0.659 |

The remaining wrong picks are mild: "work is stressing me out" gets a stuck-and-bored line, "I cannot make myself start anything today" gets a bad-day line, "broke production at work today" gets a bad-day line instead of a mistake line, and "I feel off and I do not know why" gets a loneliness line. Before the stricter grief and job-loss rule, "I got promoted but I do not think I deserve it" got a job-loss line. It now gets a general line.

Models compared (same thresholds, tuned on MiniLM):

| model | file | right / general / wrong | match time |
|---|---|---|---|
| all-MiniLM-L6-v2 Q8_0 (chosen) | 24.9 MB | 82 / 10 / 8 | 5.5 ms median |
| all-MiniLM-L6-v2 F16 | 45.8 MB | 82 / 10 / 8 | 6.7 ms |
| bge-small-en-v1.5 Q8_0 | 36.3 MB | 83 / 12 / 5 | 10.1 ms |

(This table is from a 10-pick run, before the grief and job-loss rule.)

Measured on a 4-core cloud Linux CPU: model and vectors load in about 0.5 s, a match takes 6 ms median (p95 45 ms). Size added to the app: 24.9 MB model plus 5.8 MB vectors, about 31 MB.

Caveat: the 60 worries and the example worries were written by the same person, so these numbers flatter the model a little. A larger set of worries written by someone else is the next step before turning this on for everyone.

## Consequences

- Installers grow by about 31 MB. The Qwen model already ships the same way, through `extraResources`.
- Changing the bank means re-running `tools/embed-bank.mjs` (the build does it). A stale file is caught by its hash and rebuilt on the device.
- English only, like the bank.
