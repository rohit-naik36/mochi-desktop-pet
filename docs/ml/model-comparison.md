# Which embedding model for smart worry matching? (#131)

**Recommendation: bge-small-en-v1.5 at Q4_K_M instead of Q8_0.** It is the model #128 already uses, in a
smaller file. Accuracy is the same, the app gets 12 MB smaller, and a match takes about 3 ms longer.

Nothing in `src/` changes here. Switching is a follow-up PR.

## Results

Six files of four models, all with 384 numbers per line, so the vectors file is 6.1 MB for each.

Accuracy is smart matching on the #129 set (415 worries) and #128's held-out set (210), 5 buddies x 20
picks. "Fits" is the right situation, or the general reply for a vague worry, with nothing the worry
rules out.

| model | #129: fits | right | general | wrong | rules out | held-out: fits | wrong |
|---|---|---|---|---|---|---|---|
| bge-small-en-v1.5 Q8_0 (current) | 62.6% | 58.7% | 8.3% | 33.0% | 0% | 82.5% | 11.4% |
| **bge-small-en-v1.5 Q4_K_M** | **63.4%** | 59.6% | 8.8% | 31.6% | 0% | **82.5%** | 12.4% |
| all-MiniLM-L6-v2 Q8_0 | 61.4% | 57.3% | 8.9% | 33.7% | 0% | 78.3% | 17.8% |
| all-MiniLM-L6-v2 Q4_K_M | 60.9% | 56.6% | 9.9% | 33.5% | 0% | 78.8% | 17.8% |
| gte-small Q8_0 | 62.9% | 59.0% | 9.8% | 31.2% | 0% | 79.4% | 13.9% |
| multilingual-e5-small Q8_0 | 54.2% | 51.4% | 8.8% | 39.8% | 0.1% | 72.9% | 20.0% |

Size and speed, on a low-end Windows laptop: Ryzen 5 3450U (2019, 4 cores), 5.9 GB RAM, Windows 11,
CPU only, Node 22. Each model ran in 3 fresh processes, interleaved, and matched all 415 worries in
each.

| model | model file | model + vectors | load | match, median | match, p95 | memory | licence |
|---|---|---|---|---|---|---|---|
| bge-small-en-v1.5 Q8_0 (current) | 36.8 MB | 42.9 MB | 1.9 s | 23.2 ms | 36.6 ms | 119 MB | MIT |
| **bge-small-en-v1.5 Q4_K_M** | **24.8 MB** | **30.9 MB** | 1.8 s | 26.5 ms | 41.9 ms | 116 MB | MIT |
| all-MiniLM-L6-v2 Q8_0 | 25.0 MB | 31.1 MB | 1.8 s | 15.0 ms | 23.1 ms | 108 MB | Apache-2.0 |
| all-MiniLM-L6-v2 Q4_K_M | 21.0 MB | 27.1 MB | 1.8 s | 15.2 ms | 24.1 ms | 114 MB | Apache-2.0 |
| gte-small Q8_0 | 36.7 MB | 42.8 MB | 1.6 s | 23.6 ms | 36.3 ms | 117 MB | MIT |
| multilingual-e5-small Q8_0 | 132.4 MB | 138.5 MB | 6.8 s | 29.4 ms | 42.3 ms | 368 MB | MIT |

Load is the model, one buddy's vectors and the examples, as the app does it. The first match takes
about 0.25 s longer, because the classifier is fitted then. Both licences allow commercial use;
Apache-2.0 also asks for its notice to be included.

**Mac: not measured.** #131 asks for it, but no Mac was available. `node tools/worry-models.mjs time`
gives the same table there.

## Are the differences real?

Each model was compared with the current one worry by worry (smoke buddy, sign test).

| model | set | right where the current one is wrong | wrong where it is right | p |
|---|---|---|---|---|
| bge-small Q4_K_M | #129 | 7 | 3 | 0.34 |
| bge-small Q4_K_M | held-out | 1 | 1 | 1.00 |
| MiniLM Q8_0 | #129 | 35 | 39 | 0.73 |
| MiniLM Q8_0 | held-out | 10 | 18 | 0.19 |
| MiniLM Q4_K_M | #129 | 34 | 40 | 0.56 |
| MiniLM Q4_K_M | held-out | 10 | 17 | 0.25 |
| gte-small | #129 | 16 | 14 | 0.86 |
| gte-small | held-out | 3 | 9 | 0.15 |
| multilingual-e5-small | #129 | 30 | 64 | 0.001 |
| multilingual-e5-small | held-out | 6 | 25 | 0.001 |

- Only multilingual-e5-small is clearly different, and it is worse.
- bge-small Q4 and Q8 disagree on 12 of 625 worries. They are the same model for this job. The small
  lead of Q4 on the #129 set is chance.
- MiniLM and gte-small are 3 to 4 points behind on held-out. These sets are too small to prove that, but
  #128 also found MiniLM about 4 points behind on held-out.

## Why this one

- **Size budget assumed:** no more than the 43 MB #128 already adds (model and vectors). Only
  multilingual-e5-small is over it.
- **What we lose:** about 3 ms per match (5 ms at p95). The app waits up to 800 ms for a match while
  Mochi eats, so nobody will see it. Q4 was slower than Q8 on this CPU, so smaller is not faster here.
- **If 31 MB is still too much:** MiniLM Q4_K_M saves another 4 MB and is about 11 ms faster, for roughly
  4 points on held-out. That isn't a good trade.
- **Multilingual:** the response bank is English and `worry.js` answers Hindi and Hinglish without it, so
  a multilingual model has nothing to gain today.

**The model is not what limits accuracy.** The five English files are within 2.5
points of each other on the #129 set. The causes in the #130 analysis (example worries, and the rules
around the classifier) matter more than the choice of model.

## Method

- Same worries, labels, examples, classifier and thresholds for every model, scored by
  `tools/worry-eval.mjs`. The labels are the judge.
- The thresholds and the 840 examples were chosen with bge-small in #128. That may favour it slightly.
- `worry-eval.mjs` can also score how close the chosen line is to the worry, using a judge model. With
  MiniLM Q8_0 as the judge for all six on the #129 set: bge-small Q8 0.272, Q4 0.275, gte-small 0.285,
  multilingual-e5 0.228, MiniLM Q8 0.351 and Q4 0.350. MiniLM scores high because it is judging its own
  picks, so this wasn't used to decide.
- multilingual-e5-small expects "query: " before every text, and got it. Its GGUF builds differ: the
  first one tried (`cstr/multilingual-e5-small-GGUF`) declares the wrong tokenizer, so the one tested is
  `TwinSunsLLC/multilingual-e5-small-gguf`.
- Files are checked against the SHA-256 on Hugging Face. The rebuilt vectors for the current model are
  identical to the ones #128 ships.
- Memory is the growth of the process while loading and matching, so it is approximate.

## How to reproduce

```
node tools/worry-models.mjs fetch     # about 280 MB, once
node tools/worry-models.mjs embed     # about 40 minutes on this laptop
node tools/worry-models.mjs time      # close other apps first
node tools/worry-models.mjs pairs
C=node_modules/.cache/worry-models
SET=eval node tools/worry-eval.mjs $C/bge-small-q4.gguf $C/bge-small-q4.bin
SET=eval EMBED_PREFIX="query: " node tools/worry-eval.mjs $C/me5-small-q8.gguf $C/me5-small-q8.bin
```

The model list is `docs/ml/embedding-models.json`. Nothing is downloaded into `models/`, so the extra
files can't end up in the app.

## To switch

Change `embedder.id` and `embedder.match` in `src/ai-models.json` to the Q4_K_M file, then run
`tools/fetch-model.mjs`, which rebuilds the vectors. The id has to change too: the app uses it to spot
vectors made with another model.
