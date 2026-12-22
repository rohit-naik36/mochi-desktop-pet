# Why smart matching misses (#130)

Smart matching reads a worry and decides which situation it is about (grief, deadline, money…), then
picks a reply written for that situation. This note looks at every worry in the #129 test set where
it picked the wrong situation, sorts the misses by cause, and ranks fixes by expected gain. One fix was
tried on held-back worries.

Nothing in `src/` changes here. The fixes go in follow-up PRs.

## How to reproduce

```
node tools/fetch-model.mjs                    # model + vectors, once
node tools/worry-misses.mjs                   # every miss -> docs/ml/misses.csv, plus the summaries below
SET=eval node tools/worry-eval.mjs            # the full eval on the #129 set (415 worries)
SET=heldout node tools/worry-eval.mjs         # the 210-worry held-out set from #128
```

Options for trying fixes without touching `src/`:

- `SPLIT=tune` or `SPLIT=score` keeps only the even or odd lines of the set. A fix is tuned on one
  half and scored on the other.
- `SMART='{"trustNamed":1}'` overrides `Rules.SMART`.
- `GOOD_NEWS_LEAD=0.2` and `SENSITIVE_LEAD=0.1` load a temporary copy of `worry-bank.js` with one guard
  changed (`tools/try-bank-fix.cjs`).

Starting point, reproduced on this branch. The #129 set is as of 864f2d0, after Rohit's second review:

| set | worries | smart: fits | rules: fits |
|---|---|---|---|
| #128 held-out | 210 | 82.5% | 32.7% |
| #129 eval | 415 | 62.6% | 23.9% |

## What a miss is

A miss is a worry where the situation picked is not one of the worry's labels. The situation does not
depend on the buddy, so each worry is run once (smoke). One of the 415 worries is mostly Hindi
("aaj ka din hi kharab hai yaar…"). `worry.js` answers it without the bank, so 414 are counted.

**155 of 414 worries are misses (37.4%).**

| | worries | right situation |
|---|---|---|
| all | 414 | 259 (62.6%) |
| has an obvious situation word (keyword rule matches one of its labels) | 35 | 34 (97.1%) |
| no obvious situation word | 379 | 225 (59.4%) |

This answers the question from #129. Mochi is right on almost every worry that names its situation.
The gap between 82.5% and 62.6% is mostly because 92% of the #129 set avoids those words, and the #128
held-out set does not. On worries phrased the way real users often phrase them, the score is higher.

## Which stage decided

The pipeline is in `smartSituation()` in `src/worry-bank.js`:

1. A named situation word wins if the classifier also ranks it in its top 3.
2. Otherwise the classifier's top situation is used, if it leads by the margin. Grief and job loss
   need a 0.15 lead. Good news is never guessed.
3. Otherwise the keyword rules decide, as before smart matching.

| stage that decided the miss | misses |
|---|---|
| classifier picked the wrong situation | 115 |
| keyword rules (classifier unsure or blocked) | 22 |
| a named word won | 10 |
| good-news words in `worry.js` | 8 |

The classifier is the problem in three quarters of the misses. The right situation is often close
behind: it is second in 61 misses and in the top 3 in 113.

## Misses by cause

Every miss has a cause, in the `cause` column of `docs/ml/misses.csv`. The causes are stored in
`docs/ml/miss-causes.json`, keyed by the worry's text, so a rerun after the set changes shows any new
miss as `UNCHECKED`. Each miss was read with its top-3 scores. The first sort was done with AI help,
and the causes were then checked by hand.

The 17 causes fall into 5 groups.

### A. A surface word pulls the worry to the wrong situation: 53 misses (34%)

The classifier latches onto a word that usually signals another situation and misses what the worry
is about.

| cause | misses | examples (expected → picked) |
|---|---|---|
| a time word pulls it to `deadline` | 17 | "tl keeps assigning weekend work only to me" (work_conflict → deadline) · "got a 15 min calendar invite from hr titled "update" and yeah" (job_loss → deadline) · "between the newborn and the job i havent had a minute to myself in weeks" (exhausted → deadline) |
| words about being seen or judged pull it to `criticism` | 13 | "merged into main without the review, and now the build is red" (mistake → criticism) · "coworker took my slide deck, changed the font, and presented it as his own idea" (work_conflict → criticism) · "card got declined at the grocery checkout with a queue behind me" (money → criticism) |
| a night or bed word pulls it to `sleep_late` | 11 | "i fall asleep in the cab every evening" (exhausted → sleep_late) · "i eat dinner in front of my laptop every night, just me" (loneliness → sleep_late) · "every day is literally wake up, work, eat, scroll, sleep, repeat" (stuck_bored → sleep_late) |
| other surface words (exam, thanks…) | 7 | "my first day at the new school is tomorrow" (future_uncertainty → exams_interviews) · "people who reply all to say thanks, why" (venting → general, the classifier leaned to good_news) |
| a money word pulls it to `money` | 5 | "sent the salary file to the whole company instead of just finance" (mistake → money) · "birthday today and only my bank sent a message" (loneliness → money) |

### B. The meaning has to be inferred: 42 misses (27%)

There is no situation word at all, and the worry only makes sense if you know what it implies.

| cause | misses | examples |
|---|---|---|
| indirect wording | 16 | "our team of 12 is now 3 and i wasnt one of the 3" (job_loss → impostor) · "i shared my screen with the chat open" (mistake → loneliness) · "the VP laughed a little when i shared my proposal and moved on" (criticism → general) |
| an idiom read literally | 13 | "my battery is at 2% and its only tuesdayyy" (exhausted → bad_day) · "ive been giving 110% for months and theres nothing left in the tank" (exhausted → money) · "feels like im standing at a crossroads with fog everywhere" (future_uncertainty → health_worry) |
| grief without death words | 11 | "empty food bowl in the kitchen and i keep forgetting not to fill it" (grief → mistake) · "first diwali without papa and nobody wants to light the diyas" (grief → impostor) · "we lost the pregnancy at 10 weeks" (grief → health_worry) |
| a typo or regional word | 2 | "my senior micromanges every single comma" (work_conflict → self_criticism) · "the auto bhaiya charged me double and then started arguing" (venting → relationships) |

Slang and typos are rare causes. Only 2 misses come down to them, even though many worries in the set
use typos and informal spelling, so the embedder handles informal text well.

Grief is the hardest situation: 14 of its 19 worries are missed. Its misses also have the smallest
margins (median lead 0.034), so the classifier is unsure rather than confidently wrong.

### C. Two situations overlap: 16 misses (10%)

The pick is defensible and sits right next to the label: exhausted vs stuck_bored, loneliness vs
relationships, self_criticism vs impostor, mistake vs bad_day, venting vs work_conflict.

Examples: "weekends arent enough to recover anymore" (exhausted → bad_day) · "the house is so quiet
since the kids left for college" (loneliness → relationships) · "everyone else handles stress better
than me" (self_criticism → impostor).

These are the least harmful misses. The reply is usually still kind and roughly on topic. Some may be
labelling choices rather than model errors.

### D. A guard or rule overrides the classifier: 34 misses (22%)

| cause | misses | what happens | examples |
|---|---|---|---|
| a named word wins wrongly | 11 | `trustNamed: 3` lets a keyword win if the classifier ranks it third | "credit card statement is due friday and the minimum alone is scary" ("alone" → loneliness) · "the wifi has died 4 times during calls today" ("died" → grief) · "my social battery died around 2pm" ("died" → grief) |
| good news is never guessed | 8 | the classifier is sure it's good news (median lead 0.49), the guard blocks it, and the rules fall back to general | "the client loved the pitch and signed on the spot" · "my startup just got its first paying customer" · "got the scholarship for my masters abroad" |
| good-news words in `worry.js` | 7 | the worry contains good news but is about something else | "got promoted and i keep waiting for someone to say it was a mistake" (impostor) · "my ex just got engaged and it hit harder than i thought" (relationships) · "no one to share good news with" (loneliness) |
| the grief or job-loss guard | 4 | the right situation is top, but leads by less than 0.15 | "they walked me out of the building with a cardboard box" (job_loss, lead 0.064) · "i still have moms voicemails saved and i cant delete them" (grief, lead 0.012) |
| good news about a health or loss topic | 2 | the topic words win over the outcome | "mom's knee replacement went super smoothly" (good_news → health_worry) · "my dog came back home after two days missing" (good_news → grief) |
| no fitting reply line | 2 | the right situation is top, but none of its closest lines pass the fit rules, so smart gives up and the rules pick wrong | "neet is tomorrow and i cant remember anything i studied" (exams_interviews → deadline) |

### E. A vague worry gets a specific situation: 10 misses (6%)

The worry is labelled `general`, but the classifier names a situation.

Examples: "tbh im just on edge" (→ venting, lead 0.007) · "i have this knot in my stomach" (→
health_worry) · "my mind wont settle" (→ sleep_late).

### Against the causes listed in the issue

- **Slang and sarcasm:** 2 misses and 1 ("VP laughed") respectively. They are rare.
- **Mixed worries:** 21 misses have two labels, and the pick was neither. They are spread across the
  groups above.
- **Timing:** 17 misses, as group A's time words.
- **Missing example worries:** groups A, B and C (111 misses). The classifier has 840 examples, about
  40 per situation, and has never seen these phrasings.
- **Threshold:** see below. Raising the margin does not help.
- **Bank gap:** effectively none. Only the 2 "no fitting line" misses come from the bank side.

## The three known misses from #128

The issue lists three misses from the old 60-worry set. Rerun on this branch, with `worry.js` and the
smoke buddy:

| worry | old result | now | top-3 scores | cause here |
|---|---|---|---|---|
| "work is stressing me out" | stuck_bored | **general (accepted)** | general -0.43, work_conflict -0.53, exhausted -0.64 | fixed already: general is one of its accepted labels |
| "I cannot make myself start anything today" | bad_day | bad_day (still a miss) | bad_day -0.15, stuck_bored -0.46, deadline -0.49 | a surface word (group A): "today" pulls it to bad_day |
| "broke production at work today and everyone noticed" | bad_day | bad_day (still a miss) | bad_day -0.30, mistake -0.58, criticism -0.58 | overlapping situations (group C), with "today" pushing it to bad_day |

Both remaining misses are the same pattern found in the #129 set: "today" pulls a worry to `bad_day`
even when it is about being stuck or a mistake. Compare "cant make myself start the essay smh" and
"left the stove on and the pan is ruined". The good-news fix doesn't change them. Fix 2 below (contrast
example worries) would target them: mistakes and stuck worries that happen "today".

## Is the margin too strict or too loose?

The margin is how far the classifier's top situation must lead before it is used. Swept on the tune
half (207 worries):

| margin | right situation | general | wrong |
|---|---|---|---|
| 0 (current) | 59.9% | 8.7% | 75 |
| 0.03 | 58.9% | 14.0% | 66 |
| 0.06 | 57.5% | 20.3% | 59 |
| 0.1 | 56.5% | 27.1% | 50 |

A higher margin turns wrong picks into general replies, but it also turns right picks into general
replies. Accuracy only drops, so the current margin of 0 stays.

## Fixes tried

To avoid tuning on the numbers being reported, each fix was chosen on the tune half (even lines) and
scored on the score half (odd lines). It was then checked on the #128 held-out set. Numbers are from
`worry-eval.mjs`: 5 buddies × 20 picks per worry.

### Fix 1: let the classifier guess good news when it leads by at least 0.2

Currently `good_news: Infinity` means the classifier can never pick good news. On the tune half,
leads of 0.1 and 0.2 gained the same. 0.2 was chosen as the stricter one.

| | fits | right situation | general | wrong situation | rules out |
|---|---|---|---|---|---|
| score half, before | 65.2% | 61.4% | 7.7% | 30.9% | 0% |
| score half, after | **67.1%** | **63.3%** | 6.3% | 30.4% | 0% |
| #128 held-out, before | 82.5% | 78.3% | 10.3% | 11.4% | 0.1% |
| #128 held-out, after | **84.4%** | **80.2%** | 8.4% | 11.4% | 0.1% |
| whole #129 set, before | 62.6% | 58.7% | 8.3% | 33.0% | 0% |
| whole #129 set, after | **64.5%** | **60.6%** | 6.8% | 32.6% | 0% |

The gain holds on both sets the fix was not chosen on, and "rules out" does not move. The 0.1% on
held-out was there before; it is the "maths board exam is next week" case noted in #129. On the whole
#129 set, no worry that isn't good news got a good-news reply at a lead of 0.2. At 0.1, 2 did, which is
the reason for the stricter value.

This is the safety risk to watch: congratulating someone who is grieving is the worst miss Mochi can
make. Any follow-up PR should keep the 0.2 lead and add tests for the worries above.

### Fix 2 (not recommended): trust a named word only if it is the classifier's top pick

`SMART='{"trustNamed":1}'`, down from 3. It gained 5 worries on the tune half but only 0.5 points on
the score half (65.2% → 65.7%) and nothing on held-out (82.5% → 82.5%). Most of the tune-half gain did
not carry over, so it is not worth a change on its own. Combined with fix 1, the score half reaches
67.6%.

### Simulated: a lower lead for grief and job loss

With a 0.05 lead instead of 0.15, 3 misses would be fixed and 1 worry that is neither would get a grief
or job-loss reply. That reply hurts more than a general one, so this is not recommended.

## Ranked fixes

Expected gain is in right situation on the #129 set, where one worry is about 0.24 points. Wider
estimates assume about half of a group's misses get fixed.

| # | fix | misses it targets | expected gain | effort | risk |
|---|---|---|---|---|---|
| 1 | Let the classifier guess good news at a lead of 0.2 or more (fix 1) | 8 | **+1.9 measured** (+1.9 on held-out) | one line in `worry-bank.js`, plus tests | low at 0.2: no wrong congratulations seen |
| 2 | Contrast example worries for the surface-word groups: time words that aren't deadlines, "review" or "client" that aren't criticism, night words that aren't sleep | 53 | about +6 | about 60 new lines in `worry-situations.js`, re-embed, rerun both sets | low; check held-out doesn't drop |
| 3 | Example worries that need inference: grief without death words, exhaustion idioms ("battery", "tank", "zombie"), job loss without "fired" | 42 | about +5 | about 50 new examples | low |
| 4 | Don't treat a worry as good news in `worry.js` when the classifier is sure it is something else (impostor, relationships, loneliness) | 7 | about +1.5 | small, in `worry.js` | medium: needs care so real good news still gets congratulated |
| 5 | Stop "died" and "alone" from naming grief and loneliness when they're used loosely ("the wifi died", "the minimum alone") | about 5 of 11 | about +1 | keyword regex in `worry-bank.js` | low |
| 6 | When no line in the chosen situation fits, use the rules for that situation, not all of them | 2 | +0.5 | small | low |
| 7 | Label review of the overlapping pairs in group C, in the #129 set itself | 16 | not a model gain; makes the score more honest | an hour of review | none |

Not recommended: raising the margin (accuracy only drops), `trustNamed: 1` (the gain didn't hold up),
and a lower grief or job-loss lead (a wrong grief reply).

Fixes 2 and 3 have the largest gain but change the classifier's training examples. They need the
#128 held-out set rerun so the #129 set isn't overfitted. Writing the new examples by hand, without
copying #129 worries, keeps the eval honest.

## Limits

- The causes are one person's judgement, with AI help for the first sort. Group C in particular could
  reasonably be counted as labelling choices.
- The #129 set was written to avoid keywords, so these shares describe hard worries. On real usage the
  keyword stage handles more, and group A may matter less.
- A miss is counted once per worry, and a correct `general` counts as right. That matches
  `worry-eval.mjs`'s "fits" (62.6%). Its "right situation" column (58.7%) does not count a correct
  `general`.
