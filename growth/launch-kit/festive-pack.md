# Mochi festive pack launch kit

> **DRAFT. Do not publish until the app claims are re-checked against the merged #48.**
> The website half (#71) is merged and was checked against `docs/assets/js/festive.js`. The app half (#48) is still in progress and not merged. Every app claim below comes from the roadmap description of the pack, not from shipped code. If the merged #48 does less than this file says, cut the claim. Do not add claims it does not ship.

- [ ] App claims re-checked against the merged #48 (accessory for every buddy, festive lines, New Year confetti, about 20 Dec to 2 Jan, local date only, off switch, reduced motion respected, no network).

- Version: the release that carries #48 (0.13.0 if ready by the freeze, otherwise 0.13.1). Fill in the real version and date when known.
- Date: <fill in when the release is tagged>
- Source: `company/ROADMAP.md` item 6; #48 (app, in progress); #71 (website, merged); `docs/assets/js/festive.js`

## 1. One-line summary

> From about 20 December to 2 January, every Mochi buddy wears something festive, says festive things and celebrates the New Year with confetti, and you can switch it all off.

## 2. Three user-facing highlights

1. Every buddy gets a festive accessory: Mochi, Cinder, Mist, Dusk and Hope.
2. Festive lines, and New Year confetti, for the last days of the season.
3. It follows your own calendar, runs only on your computer, respects reduced motion and has an off switch.

## 3. LinkedIn post drafts

Three drafts for the autopilot's gates, following `growth/linkedin/voice.md`. Each is one idea. Publish none until #48 is merged and the app checklist item above is ticked. Do not add a link that is not real; add the Store link only if the CMO supplies it.

### Draft A: the moment (desk worker)

```
Every Mochi buddy now has a small festive accessory.

It is the 22nd of December. You have three meetings left and a half-finished doc.

Your buddy is at the bottom of the screen wearing something silly. Mochi, Cinder, Mist, Dusk and Hope each get their own. Nobody asked you to look at it. It just makes the last week of the year a little lighter.

I thought about a big seasonal takeover. I chose small instead. The buddy is still the buddy: same reminders, same breaks, same quiet. It just dressed up.

The thing I gave up is spectacle. I wanted nothing that asks for your attention.

If the end of the year is heavy, the nicest touch is often the smallest one.

What is the smallest festive thing at your desk this week?

#WorkFromDesk #IndieMaker #Mochi
```

Word count: 134

### Draft B: the decision (builders)

```
I built a festive mode that never touches the network.

It switches on from about 20 December to 2 January. It decides that by reading your computer's own date, and nothing else. Nothing is sent anywhere, and nothing has to be fetched.

That was the whole design decision. A festive pack is easy to build with a remote switch, a feature flag, an update check. I wanted the opposite: a date check you can read in a few lines.

What I gave up is control. I cannot turn it on early for everyone, and I cannot extend it if the holidays run long.

What I got is a feature with very little that can go wrong.

It has an off switch too, and it respects reduced motion, so the confetti stays calm for people who ask for calm.

Takeaway: if a seasonal feature needs a network call, ask whether it really does.

Mochi's buddies are Mochi, Cinder, Mist, Dusk and Hope, and all five join in.

#BuildInPublic #PrivacyByDesign #IndieDev
```

Word count: 166

### Draft C: the off switch (everyone)

```
Festive features should be easy to say no to.

Mochi's festive pack gives every buddy an accessory, adds festive lines and ends the year with a little New Year confetti. Mochi, Cinder, Mist, Dusk and Hope all take part.

Not everyone wants that at work. Maybe you are in a screen share all day. Maybe it is just not your thing.

So there is an off switch, and the pack respects reduced motion. If you leave it alone, it runs for about two weeks and then goes quietly back to normal on its own.

I gave up a bit of reach. A default that is easy to turn off is a default fewer people will talk about. I would rather you keep the buddy than keep the confetti.

The rule I am taking from this: any cheerful extra should come with an exit the user can find in seconds.

If you build seasonal touches into your own product, where does your off switch live?

#ProductDesign #IndieMaker #Mochi
```

Word count: 164

(Counts exclude the hashtag line.

## 4. Store listing: what's new

Paste-ready for Partner Center (Windows). Re-check against #48 first.

```
A little festive cheer.

- Every buddy now wears something festive: Mochi, Cinder, Mist, Dusk and Hope.
- Festive lines, and a bit of confetti to see in the New Year.
- It shows from about 20 December to 2 January, based on the date on your own computer. Nothing is sent or downloaded.
- There is an off switch if you would rather not, and reduced motion is respected.

Everything else stays just as it was.
```

## 5. Site banner text

The website already shows a festive banner from 20 Dec to 2 Jan (`docs/assets/js/festive.js`, role="note"). Its current text is:

> Happy holidays from Mochi and friends! Warm wishes for the new year.

Short version (for a narrow screen):

> Happy holidays from Mochi and friends!

Plain, reduced-motion-safe version. No animation, no emoji, no reliance on movement or colour to carry meaning, suitable for screen readers and the `prefers-reduced-motion` case:

> Happy holidays from Mochi and friends. Warm wishes for the new year.

Notes:
- The site claim is only what `festive.js` does: festive from 20 Dec to 2 Jan inclusive on the visitor's own date, one accessory on each of the five buddies, no requests, cookies or storage. `?festive=0` forces it off.
- Any text change is a web-developer task on `docs/`; this file only proposes the copy.

## 6. Changelog entry

```
## vX.Y.Z - YYYY-MM-DD

- Festive pack: every buddy (Mochi, Cinder, Mist, Dusk and Hope) gets a festive accessory, festive lines and New Year confetti from about 20 December to 2 January, using your computer's date only. It has an off switch and respects reduced motion.
```

## 7. Pre-publish checklist

- [ ] App claims re-checked against the merged #48 (see top of file). Cut anything it does not ship.
- [ ] Every claim is true in the repo today (checked against code, changelog or merged PRs).
- [ ] No health or therapy claims: nothing implies diagnosis, treatment, or mental-health care. Wellbeing language is about habits only.
- [ ] No pricing or money mentioned anywhere in the kit.
- [ ] No invented users, downloads, ratings, quotes or testimonials.
- [ ] No unreleased plans beyond this pack, and no strategy or private details.
- [ ] Post drafts meet the voice rules: hook 12 words or fewer, 120 to 250 words, at most 2 emoji, at most 3 hashtags, first person. Re-count after any edit.
- [ ] Product name is "Mochi" everywhere.
- [ ] Store text, site text and changelog match the highlights.
- [ ] Posts go out only after the release is live, and the season dates still make sense.
- [ ] CEO review is done before any public post beyond the LinkedIn autopilot.
