# Roadmap

Owned by the CPO. The CEO approves anything entering Now or Next.
Set at the 18 Nov 2026 leadership offsite. It replaces the earlier version.
Status last checked 7 Dec 2026.

## Now (0.13.0: freeze 11 Dec, release 18 Dec)
*Status note: the weekly train shipped 0.13.0 early, on 28 Nov (Windows only), and is now at 0.17.0 (3 Dec). The heading and dates above are from the offsite; until the CEO re-dates them, read them as "by 18 Dec, across the weekly releases".*
1. **A review gate you can trust.** Router fixes, the pause bypass closed, and agent PRs reviewed and merged with no human step. *Status: gate fixes merged (#69, #72); voice step one (#63) merged on 1 Dec through /approve; four releases (0.14.0 to 0.17.0) shipped through the gate in the week to 7 Dec.*
2. **macOS first.** Signed and notarized build, mic permission for voice in, and a built-in updater for Mac (checks at most once a day, off switch in Settings, installs signed builds only, privacy page updated first, never in Store builds). *Status: signed and notarized Mac files shipped in 0.16.0 and 0.17.0 (#75 closed); updater merged (#64), its test plan is in review (#104); a real-Mac install check comes before the website links to it (#109); mic permission waits for voice (#57).*
3. **Website update.** Honest Mac status (including "right-click = Control + click or a two-finger click"), Hope is live, the Store link, and the approved "coming soon" hints. *Status: Mac status (#22) waits on the real-Mac install check (#109); the rest is parked, waiting on a CEO decision.*
4. **English only.** Remove Hindi and Hinglish from the app and the website; anyone who chose them falls back to English without errors. *Status: not started; parked, waiting on a CEO decision (#45, #46).*
5. **Voice in** (push-to-talk speech to text) on Windows, if ready by the freeze; otherwise 0.13.1. *Status: step one (#63) merged; step two (#61) is ready but will not make the 11 Dec freeze; steps three and four follow it.*
6. **Festive pack.** A festive accessory for every buddy, festive lines and New Year confetti, from about 20 Dec to 2 Jan, using the local date only, with an off switch. The website switches to a festive look on the same dates. In 0.13.0 if ready by the freeze; otherwise 0.13.1 by 22 Dec. *Status: website merged (#71); app in progress (#48), smallest version first per CEO; copy in review (#107) and follows the app.*
7. **Security.** Dependency updates (Electron 44.9.1, simple-git 4). *Status: both merged; dependency audit done (#68). New high and critical dependency alerts opened this week; #92 covers two of them, and widening it waits on a CEO decision.*

If something has to give at the freeze, keep them in this order: the Mac build, the Mac updater, voice in, then the festive pack.

## Next
- Mochi for Teams: pilot-ready build after the CEO's pre-launch checks (target end of January 2027). Discovery conversations only until then.
- Worry memory: one design, on-device, opt-in. After 0.13.
- Check-ins at the start and end of the day and week.
- Windows code signing, then an updater for direct Windows downloads (the Store already updates itself).

## Later
- Voice out (Mochi speaks): comes back after a licence review.
- Mochi-specific small model: a lab track in the private repo. It joins the roadmap only by CEO decision.
- More languages, once English is solid.
- Mochi Pulse scale features.
- Public rename (Kemu): on hold.

## Not before 31 January 2027
Calendar link, quarterly model refresh, new social accounts, paid ads.

## Working rules
- Work in progress: one milestone in build and one in prep; at most 5 `status:ready` issues per role; at most 3 open exec tasks.
- Release train: weekly, on Thursday, from 0.13.0.
