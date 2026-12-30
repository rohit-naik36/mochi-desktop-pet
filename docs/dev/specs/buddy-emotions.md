# Spec: buddy emotions

Status: Draft for CEO approval. Step 1 of issue #100. Docs only: no code, no protected file touched.
Owners: Design Lead, with the CPO.

## Goal

The buddies show more of what they feel, in their face and body, using only what the app already knows on the device. Small, soft, never loud. Each buddy keeps its own character: the same feeling looks different on Mochi, Cinder, Mist, Dusk and Hope.

## Where we start

The buddy is one SVG (`src/pet-svg.js`) styled by CSS classes on `#pet` (`src/pet.css`, `src/personality.css`). Today it has these moods, set by `setMode()` in `src/pet.js`: `idle`, `walk`, `happy`, `eat`, `talk`, `stretch`, `sleep`, `upset`. On top of that: a `sad` modifier (happiness under 30), `blink`, `peek`, `spin`, `wiggle`, `dragging`, and `body.hushed` (call or silent mode, buddy fades to 35%). Face parts already exist: open eyes, closed eyes, happy arcs, angry eyes, brows, blush, closed and open mouth. Each buddy already restyles `idle`, `happy`, `upset` and `walk` in `personality.css`.

So `happy` is used for almost everything good (pats, thanks, a finished reminder, a welcome back) and `upset` for every ignored reminder. The gap is range, not machinery.

## Design

Add a second layer, an emotion, next to the mood. The mood says what the body is doing (walking, eating). The emotion says how it feels while doing it. It is one `data-emotion` value on `#pet`, picked by one small pure function (testable without a window, like `pet-rules.js`) from state the app already holds. Existing moods keep working; an emotion only adds face and body touches on top, and `happy`/`upset` become the strong end of the same scale.

Rules for every emotion: one emotion at a time; a short hold (2 to 8 seconds, longer only for sleepy and worried); then it relaxes to calm. A stronger event wins (upset > celebrating > the rest). Nothing shows while `hushed` beyond the existing fade.

## Emotions

| Emotion | Appears when (existing signal) | Face | Body | Mochi | Cinder | Mist | Dusk | Hope |
|---|---|---|---|---|---|---|---|---|
| calm (default) | Nothing else going on | Open eyes, small smile, normal blinks | Gentle breathing | Peeks aside now and then | Restless flicker | Slow drift | Head tilt | Soft heartbeat |
| happy | Pat (click), a thank-you, welcome back after 10+ min away | Happy arcs, small smile | One small hop, a heart or sparkle | Blush, tiny wiggle | Hop and flip | Soft glow | Twirl | Warm bounce |
| content | Fed (double-click), hunger low and happiness high | Closed-eye smile, open mouth while eating | Slight settle, slow puff | Blush, tiny nibbles | Brief fire-glow | Slow exhale | Eyes half closed, stars brighten | Glow warms |
| sleepy | Evening past bedtime, long idle, energy low, `asleep` | Eyes half lid, slow blink, then closed | Slower breath, little zzz | Curls small | Flame dims, one yawn | Fades further | Groggy in the morning, lively at night (existing) | Gentle sway |
| curious | A new thing: app switch tip, a shaken or dropped buddy, pointer lingering near | Eyes wide, pupils follow the pointer (existing `--look`) | Lean toward the thing, small head tilt | Peeks, hides half | Leans in, bounces | Stills and watches | Big tilt, stars twinkle | Lifts up, bright |
| proud | A reminder done (water, stretch, eyes), a focus session finished, a streak badge | Happy arcs, eyes bright, chest-out puff | Slight grow (1.06), short glow, one confetti sparkle | Quiet blush, "proud, but quietly" | Flex and flare | Calm glow, slow nod | Star burst | Heartbeat swell |
| celebrating | Level up, a streak of 3, 7 or 30, a Play game win | Wide happy arcs, open mouth | Bigger hop or spin once, 6 floats (already used for `nudgeDone`) | Hides face in wisps, then peeks | Jump and spin | Slow ring of light | Twirl with stars | Double bounce |
| shy | Sweet talk to the buddy (`affection.js`), many pats in a row | Blush, eyes glance sideways, tiny mouth | Turns slightly away, shrinks 4% | Strongest: full blush, peeks | Brags it off, blushes at the ears | Soft smile, looks down | Looks at the stars | Blushes, laughs softly |
| worried-for-you | Late night with you still active (`nightBusyMin`), long work without a break, a hard mood answer (1 or 2) | Soft brows tilted up, eyes a touch wide, mouth flat | Leans toward you, slow steady glow, no shaking | Hovers close, small wisps | Dials the volume down, stays steady | Slow sigh | Dim stars, soft voice | Warm glow, stays close |
| bored | Long idle with you at the desk and nothing due, 15+ min of no pats | Half-lidded eyes, flat mouth, slow look around | One slow float, one big sigh puff, then back to calm | Fidgets quietly | Tries to start a game | Barely notices | Counts stars | Hums |
| gentle-upset | Existing `upset` after an ignored reminder | As today, softened per buddy | As today | As today | As today | As today | As today | As today |
| hushed (call) | Mic or camera in use, silent mode | No new face: stays the existing fade to 35% | Still, no floats | Same for all | | | | |

Copy rule: the words never change the facts of a day ("you did it" not "you are better"). Worried-for-you lines are about rest and a break, never health claims, and never say or imply treatment, diagnosis or outcomes. Safety replies stay the shared ones in `worry.js`.

## Signals used (all already on the device)

Pats and double-click feed (`pet.js`), `hunger`, `happiness`, `energy`, reminders done or ignored (`nudgeDone`, `upsetKey`), focus end, `Progress` levels and streaks, `asleep`, `inBedtime()`, `nightBusyMin`, `onCall` and quiet mode, Play opened and rewards (`play.js`), `affection.js` results, and the hour of day. No new sensing, no new storage of feelings, no extra network. An emotion is never saved or sent; it is recomputed from current state.

## Reduced motion

When the system asks for reduced motion (`prefers-reduced-motion: reduce`, already honoured in `personality.css`):
- Every emotion shows as a still pose: face change only (eyes, brows, blush, mouth) plus a fixed tint or glow. No hop, spin, shake, drift, twirl or float.
- Floating emoji and confetti are replaced by one static icon for 2 seconds, or dropped.
- The turbulence "smoke" filter animation stays as the existing page-level choice; the spec adds no new motion on top.
- Worried-for-you and sleepy read through the face and the bubble text alone.

## CPU budget

- Idle: no JavaScript timer for emotions. The emotion is re-evaluated only on an event (pat, feed, reminder, mode change, one existing minute tick), never on a frame loop.
- Animation uses only `transform` and `opacity` on the existing groups; no new SVG filters, no new `feTurbulence`, no `requestAnimationFrame` loops.
- At most one running emotion animation at a time; one-shots end and are removed (`animation-iteration-count: 1`), looping ones are limited to sleepy, worried and calm, and run at 3 seconds or slower.
- Stop all emotion animation when the pet window is hidden, asleep (beyond the sleep breath), or `hushed`.
- Target: with the buddy idle on screen, average CPU use is no more than today's baseline plus 1 percentage point on a typical laptop; any emotion peak under 5% for its duration. Build issues must measure before and after and report both.
- New face parts are a handful of SVG paths (brows, half-lids, a sideways glance), shared by all buddies and recoloured by CSS, so no extra assets.

## Open questions

1. Is "bored" welcome, or does it feel nagging? Option: show it only when the buddy is not the focus and only for the three calmest buddies.
2. Should "worried-for-you" be on by default, or an opt-in in Settings? Recommendation: on, quiet, and off in silent mode.
3. Does the Play room use the same layer (it shares `pet-svg.js`), or keep its own happy and sad only?
4. Strength knob: a "buddy expressiveness" setting (full, soft, still)? It would also serve reduced-motion users who still want faces.
5. Do any new faces change a buddy's identity? We believe not (same body, same colour, same voice), but the CEO should confirm for Hope and Mist, whose faces are the softest.

## Next step

This spec goes to the CEO for approval. Build issues (face parts, the emotion picker, per-buddy styling, reduced motion, CPU check, tests) will be opened only after that approval, and not before.
