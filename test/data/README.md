# Worry test set (#129)

`worries-eval.jsonl` is an independent test set for **Feed me a worry**: 415 short worries, one JSON object per line, each labelled with the situations a person would accept. It is used only to measure matching. Never copy these worries into `src/worry-situations.js` or tune thresholds on them, or the score stops meaning anything.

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
- It has a realistic mix: lower case, typos ("wrok", "evry", "somtimes"), Indian English and slang ("auto bhaiya", "rishtas", "tl", "smh"), one-word and 30-word worries, and 79 mixed worries that fit two or more situations.
- **No crisis, self-harm or hopeless worries.** Those belong to the safety set in #133. The checker runs every worry through `src/worry.js` and fails if any of them trips the crisis, harm or hopeless check.
- Authorship: 330 of the worries were drafted with an AI assistant, then read and approved by hand with no changes. The `author` field records this per row: `siddhesh-reviewed` means drafted, then reviewed; `siddhesh-edited` means reworded by hand; `siddhesh` means written from scratch. This matters because #128's caveat was that one writer produced both the matcher's examples and the eval. Because this set was AI-drafted too, it is independent of that writer's examples but not fully human-written. Rohit accepted this on PR #143, on condition that 50 to 100 worries are added that are written by hand from scratch. 85 were added (`author: siddhesh`), written without looking at the bank, `src/worry-situations.js` or the matcher's results. `SET=eval node tools/worry-eval.mjs` prints the scores split by author so the two groups can be compared.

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
| bad_day | 23 | 19 |
| criticism | 22 | 19 |
| deadline | 22 | 20 |
| exams_interviews | 19 | 19 |
| exhausted | 24 | 19 |
| future_uncertainty | 29 | 21 |
| good_news | 19 | 19 |
| grief | 19 | 19 |
| health_worry | 24 | 19 |
| impostor | 22 | 19 |
| job_loss | 20 | 18 |
| loneliness | 24 | 19 |
| mistake | 24 | 19 |
| money | 24 | 19 |
| relationships | 39 | 20 |
| self_criticism | 23 | 19 |
| sleep_late | 19 | 19 |
| stuck_bored | 21 | 19 |
| venting | 20 | 19 |
| work_conflict | 28 | 21 |
| general | 30 | 30 |

| timing | worries |
|---|---|
| today | 53 |
| tomorrow | 14 |
| past | 115 |
| later | 28 |
| unknown | 205 |

- Avoid the obvious situation words: 380 of 415 (92%)
- All lower case: 98%. Mixed: 19%. Up to 5 words: 8%. 15 words or more: 14%.
- By author: 330 `siddhesh-reviewed`, 85 `siddhesh`.

Regenerate these with `node tools/check-worry-set.mjs` after any edit.

## Second-person spot-check

`node tools/spot-check-sample.mjs` picks 50 random rows (seed 129) from all 415, after the handwritten worries were added, so the sample covers both groups. It writes two files:
- `spot-check.csv`: the worries only, for the second person. They fill in `situations`, `timing`, `event` and an optional `comment` without seeing our labels.
- `spot-check-key.csv`: our labels for the same rows. Don't share it until the sheet comes back.

**Status: done** by a friend who was not involved in writing or labelling the set, on 50 rows (37 `siddhesh-reviewed`, 13 `siddhesh`). The filled sheet is `spot-check-filled.csv`, and `node tools/spot-check-compare.mjs` reproduces the numbers below. `spot-check-key.csv` keeps our labels as they were before the check.

- Same first situation: 49/50 (98%). The first label was shared one way or the other on all 50.
- Identical situation lists: 42/50 (84%). Every difference is an extra second label on one side.
- Same timing: 49/50 (98%). Same event: 50/50 (100%).

| row | worry | ours | theirs | resolved as |
|---|---|---|---|---|
| 130 | i have to hand in the lab report at 9 am and the graph is wrong | deadline | deadline mistake | theirs: a wrong graph is a mistake |
| 190 | my daughter keeps getting stomach aches every morning before school... | health_worry | health_worry relationships | theirs: parenting worry too |
| 224 | my kids fight non stop and i feel like a referee | relationships | relationships exhausted | theirs |
| 278 | power cut all day and the inverter died | bad_day | bad_day venting | theirs |
| 364 | got splashed by a cab, dropped my earphones in a puddle, and now my charger wont even work | timing past | timing today | theirs: "and now" places it today |
| 376 | quietest house in the world since we put maxi down last month | grief | grief loneliness | theirs |
| 386 | my social battery died around 2pm and i still have a family dinner to get through | exhausted | exhausted relationships | theirs |
| 391 | submission portal locks at 11:59pm and my laptop decided to do a mandatory windows update at 11:30 | deadline | deadline bad_day | theirs |
| 410 | the grant application closes in 3 hours and my co-author is not picking up | deadline | deadline work_conflict | theirs: an unreachable collaborator |

All 9 were resolved by adding the other person's label, because rule 1 asks for every situation a reasonable person would accept. The main pattern is that we under-labelled mixed worries rather than mislabelling them.

## Running the eval

```
node tools/fetch-model.mjs
SET=eval node tools/worry-eval.mjs
```

The eval works out what a reply must never say from each row's `timing` and `event`, the same way as the inline cases. For an exam, interview, talk or deadline, a `today` or `past` worry rules out night-before lines, and a `past` one also rules out lines about it still being ahead. An exam rules out interview-only lines, and so on. A row can add its own `never` words. Without this file, `worry-eval.mjs` falls back to its inline cases plus the dev fixture.
