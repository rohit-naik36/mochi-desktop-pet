# Content calendar: 14 Dec 2026 to 4 Jan 2027

Plan for the next four weeks. Draft only: nothing here publishes anything.

## Rules for every entry

- Public-safe only: no pricing, money, partners or unreleased strategy.
- Channels: LinkedIn through the autopilot (`growth/linkedin/`), Reddit and Hacker News (the CEO posts these himself), the Microsoft Store "What's new", GitHub release notes and the website changelog. No paid channels and no new social accounts before 31 Jan 2027.
- Product name is "Mochi". Wellbeing wording is about habits only, never health outcomes or therapy.
- Posts follow `growth/linkedin/voice.md`. Every fact comes from the linked source.
- Weekdays only, at most three LinkedIn posts a week, and nothing on 24 to 26 Dec.
- Statuses: `ready`, `draft`, `to draft`, `blocked on #48`, `CEO to post`.
- Next release is planned for 18 Dec. If it slips, the festive entries slip with it. If the festive pack has not shipped by 30 Dec, drop it. Do not post it after 2 Jan.

## 1. Mac post (first)

Issue #109 (real-Mac install check) is closed and passed, so the Mac copy is unblocked. `growth/launch-kit/v0.17.0.md` still shows its gate as open. Before the Mac post goes out, tick that gate box and add the real download link, which is not in the repo yet. Do not invent one.

| Date | Channel | Source | Status |
|---|---|---|---|
| Mon 15 Dec | LinkedIn (autopilot), Post B: the Mac tour gestures | `growth/launch-kit/v0.17.0.md` section 3, Post B; #98, #93 | ready once the gate box is ticked and the link is added |
| Tue 16 Dec | Hacker News, Show HN and first comment | `growth/launch-kit/v0.17.0.md` section 7 | CEO to post |
| Tue 16 Dec | Reddit, a Mac-friendly sub (check its self-promotion rules first) | `growth/launch-kit/v0.17.0.md` section 7 | CEO to post |
| Wed 17 Dec | LinkedIn (autopilot), Post A: the worry replies that stopped mid-thought | `growth/launch-kit/v0.17.0.md` section 3, Post A; #101, #106 | ready |
| Wed 17 Dec | GitHub release notes for v0.17.0: add the Mac "What's new" text | `growth/launch-kit/v0.17.0.md` section 4 (Mac) | ready once the gate box is ticked |

## 2. Festive pack (only after #48 ships)

#48 is still open. Every entry below is blocked on #48 until it is merged and released. Then re-check the app claims against what #48 actually ships and tick the checklist in `growth/launch-kit/festive-pack.md`. Cut any claim the app does not make.

The website half is already live: #71, `docs/assets/js/festive.js`. It is not blocked and needs no post.

| Date | Channel | Source | Status |
|---|---|---|---|
| Thu 18 Dec (planned release day) | Microsoft Store "What's new" and website changelog entry | `growth/launch-kit/festive-pack.md` sections 4 and 6; #48 | blocked on #48 |
| Mon 22 Dec | LinkedIn (autopilot), Draft A: the small accessory | `growth/launch-kit/festive-pack.md` section 3, Draft A; #107, #48 | blocked on #48 |
| Tue 23 Dec | LinkedIn (autopilot), Draft B: festive mode with no network | `growth/launch-kit/festive-pack.md` section 3, Draft B; #107, #48 | blocked on #48 |
| Tue 30 Dec | LinkedIn (autopilot), Draft C: the off switch | `growth/launch-kit/festive-pack.md` section 3, Draft C; #107, #48 | blocked on #48 |

## 3. Build-in-public posts

These fill the open slots. Each one is a topic with its source and is not drafted yet. The content writer drafts each to the voice guide, using only what is in the source. Topics come from work that has already shipped in a release. Merged work that is not in a release yet is left out.

| Date | Channel | Topic and source | Status |
|---|---|---|---|
| Fri 19 Dec | LinkedIn (autopilot) | Letting the buddy reach the top of the screen. Source: #91 (`git log`: "fix(pet): let the buddy reach the top of the screen") | to draft |
| Mon 29 Dec | LinkedIn (autopilot) | Windows that macOS should not tile or tab: why the buddy windows became panels. Source: #94; `growth/launch-kit/v0.17.0.md` section 2, highlight 2. The PR says it was not run on a Mac, so word it with what #109 confirmed. | to draft |
| Mon 4 Jan | LinkedIn (autopilot) | A quiet maintenance release: updating the parts Mochi is built on, and fixing an error that showed when a window was already gone. Source: `growth/launch-kit/v0.13.0.md`; #41 | to draft |

## Week by week

- Week of 14 Dec: Mac post, Show HN and Reddit (CEO), worry-replies post, a build-in-public post, and the release on 18 Dec.
- Week of 21 Dec: festive Drafts A and B, if #48 has shipped. Holiday pause 24 to 26 Dec.
- Week of 28 Dec: festive Draft C, one build-in-public post.
- 4 Jan: one build-in-public post. Then plan the next four weeks.

## Not planned

- Product Hunt: no kit has a draft for it, so there is no entry.
- Release notes for the 18 Dec release other than the festive pack: add them after the release PR lists what is in it.
- Anything from `growth/launch-kit/` that makes a claim not in the repo.
