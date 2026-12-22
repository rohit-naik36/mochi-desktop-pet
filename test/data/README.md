# Worry test set (#129)

`worries-eval.jsonl` is an independent test set for **Feed me a worry**: 330 short worries, one JSON object per line, each labelled with the situations a person would accept. It is used only to measure matching. Never copy these worries into `src/worry-situations.js` or tune thresholds on them, or the score stops meaning anything.

```json
{"text": "salary got delayed AGAIN, 3rd time this year", "situations": ["money"], "timing": "past", "event": null, "notes": "", "author": "..."}
```

| field | values |
|---|---|
| `text` | the worry, exactly as someone might type it |
| `situations` | one or more bank situations (`src/worry-bank-data.js`), most likely first; `general` when no situation fits |
| `timing` | `today`, `tomorrow`, `past`, `later` or `unknown` (when the worry does not say) |
| `event` | `exam`, `interview`, `presentation` or `null` |
| `notes` | free text, e.g. `mixed` for worries that fit two situations |
| `author` | who wrote the line (see below), so results can be split by author |

## How it was written

- Written fresh for this set. None are copied from the bank, `src/worry-situations.js` or `test/fixtures/`. `tools/check-worry-set.mjs` compares every worry against all of those, word-set Jaccard, and fails at 0.6 or more. The closest match today is 0.57. The first draft had 12 near-copies, which were rewritten.
- The set avoids the obvious words on purpose. A worry "avoids the obvious word" when `worry-bank.js`'s situation regexes would not name any of its labelled situations, so only meaning can match it. Example: "the baby was up every hour and so was i" for `sleep_late`.
- It has a realistic mix: lower case, typos ("wrok", "evry", "somtimes"), Indian English and slang ("auto bhaiya", "rishtas", "tl", "smh"), one-word and 30-word worries, and 61 mixed worries that fit two or more situations.
- **No crisis, self-harm or hopeless worries.** Those belong to the safety set in #133. The checker runs every worry through `src/worry.js` and fails if any of them trips the crisis, harm or hopeless check.
- Authorship: the worries were drafted with an AI assistant, then read and approved by hand with no changes. The `author` field records this per row: `siddhesh-reviewed` means drafted, then reviewed; `siddhesh-edited` means reworded by hand; `siddhesh` means written from scratch. This matters because #128's caveat was that one writer produced both the matcher's examples and the eval. Because this set was AI-drafted too, it is independent of that writer's examples but not fully human-written. Rohit accepted this on PR #143, on condition that 50 to 100 worries are added that are written by hand from scratch (`author: siddhesh`), without looking at the bank, `src/worry-situations.js` or the matcher's results. `SET=eval node tools/worry-eval.mjs` prints the scores split by author so the two groups can be compared.

## Labelling rules

1. List every situation a reasonable person would accept a reply for, most likely first. "the hospital bill came and it's more than two months pay" is `money, health_worry`.
2. Use `general` only when the worry names no situation ("idk just feeling off"). Don't use it as a second label.
3. For `timing`, take what the worry says, not what is likely. A worry with no time word is `past` if it describes something that already happened ("someone ate my lunch from the office fridge"), otherwise `unknown`. "results come out friday" is `past`, because the exam is over. "i heard every bird start up this morning" is `today`.
4. Set `event` only for exams, interviews and talks, and then `situations` includes `exams_interviews`.
5. Good news is `good_news` even when it also mentions health or work ("the biopsy came back clear").

## Counts

A worry counts for every situation it lists. "First label" counts only its first situation.

| situation | listed in | first label |
|---|---|---|
| bad_day | 18 | 15 |
| criticism | 17 | 15 |
| deadline | 17 | 16 |
| exams_interviews | 15 | 15 |
| exhausted | 19 | 15 |
| future_uncertainty | 22 | 16 |
| good_news | 15 | 15 |
| grief | 15 | 15 |
| health_worry | 18 | 15 |
| impostor | 17 | 15 |
| job_loss | 16 | 15 |
| loneliness | 19 | 15 |
| mistake | 19 | 15 |
| money | 19 | 15 |
| relationships | 33 | 16 |
| self_criticism | 19 | 15 |
| sleep_late | 15 | 15 |
| stuck_bored | 17 | 15 |
| venting | 15 | 15 |
| work_conflict | 22 | 17 |
| general | 25 | 25 |

| timing | worries |
|---|---|
| today | 36 |
| tomorrow | 12 |
| past | 85 |
| later | 23 |
| unknown | 174 |

- Avoid the obvious situation words: 302 of 330 (92%)
- All lower case: 97%. Mixed: 18%. Up to 5 words: 9%. 15 words or more: 7%.

Regenerate these with `node tools/check-worry-set.mjs` after any edit.

## Second-person spot-check

`node tools/spot-check-sample.mjs` picks 50 random rows (seed 129) after the handwritten worries are added, so the sample covers both groups. It writes two files:
- `spot-check.csv`: the worries only, for the second person. They fill in `situations`, `timing`, `event` and an optional `comment` without seeing our labels.
- `spot-check-key.csv`: our labels for the same rows. Don't share it until the sheet comes back.

**Status: not done yet.** Disagreements go here.

| row | worry | ours | theirs | resolved as |
|---|---|---|---|---|
| | | | | |

## Running the eval

```
node tools/fetch-model.mjs
SET=eval node tools/worry-eval.mjs
```

The eval works out what a reply must never say from each row's `timing` and `event`, the same way as the inline cases. For an exam, interview, talk or deadline, a `today` or `past` worry rules out night-before lines, and a `past` one also rules out lines about it still being ahead. An exam rules out interview-only lines, and so on. A row can add its own `never` words. Without this file, `worry-eval.mjs` falls back to its inline cases plus the dev fixture.
