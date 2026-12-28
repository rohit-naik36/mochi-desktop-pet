# Roadmap

Owned by the CPO. The CEO approves anything entering Now or Next.
Set at the 18 Nov 2026 leadership offsite. It replaces the earlier version.
Status last checked 28 Dec 2026.

## Now (0.13.0: freeze 11 Dec, release 18 Dec)
*Status note: the weekly train shipped 0.13.0 early, on 28 Nov (Windows only), and is now at 0.17.0 (3 Dec). The heading and dates above are from the offsite; until the CEO re-dates them, read them as "by 18 Dec, across the weekly releases". 14 Dec: the 11 Dec freeze passed with no release (still at 0.17.0). Open items roll to the 18 Dec train or a 0.17.x point release until the CEO re-dates them. 28 Dec: the 18 Dec release and 22 Dec point-release dates have also passed. No release since 0.17.0 (3 Dec): the 0.18.0 release PR has merge conflicts and the 24 Dec release run stopped at its mergeability check. Open items carry to the next release that passes its gates and have no date until the CEO re-dates Now.*
1. **A review gate you can trust.** Router fixes, the pause bypass closed, and agent PRs reviewed and merged with no human step. *Status: gate fixes merged (#69, #72); voice step one (#63) merged on 1 Dec through /approve; four releases (0.14.0 to 0.17.0) shipped through the gate in the week to 7 Dec. Six gated PRs merged on 12 Dec. Several new PRs have no review verdict yet, and two are over the guard's size limit, so they need splitting. 28 Dec: no PRs merged 21-28 Dec (last merge #118 on 17 Dec). Open PRs #119 and #121-#128 mostly have no verdict; #126 has changes requested; #141 waits only on a re-run of a cancelled build check.*
2. **macOS first.** Signed and notarized build, mic permission for voice in, and a built-in updater for Mac (checks at most once a day, off switch in Settings, installs signed builds only, privacy page updated first, never in Store builds). *Status: signed and notarized Mac files shipped in 0.16.0 and 0.17.0 (#75 closed); updater merged (#64) and its test plan merged (#104); real-Mac install check done (#109 closed); Mochi Demo and Pulse now build for Mac too (#115); mic permission merged to develop on 16 Dec (#57, closes #52); voice stays off on a fresh install (#140). Both wait on the 0.18.0 release.*
3. **Website update.** Honest Mac status (including "right-click = Control + click or a two-finger click"), Hope is live, the Store link, and the approved "coming soon" hints. *Status: Mac status merged to develop on 17 Dec (#118, closes #22), including the signed Mac download; it waits on the 0.18.0 release. The rest is parked, waiting on a CEO decision.*
4. **English only.** Remove Hindi and Hinglish from the app and the website; anyone who chose them falls back to English without errors. *Status: not started; parked, waiting on a CEO decision (#45, #46). 28 Dec: no change.*
5. **Voice in** (push-to-talk speech to text) on Windows, if ready by the freeze; otherwise 0.13.1. *Status: steps one (#63) and two (#113, off by default) merged. Step three, the speech pack download (#62), is blocked: it is a new network request and needs CEO approval. Umbrella #59. 28 Dec: no change; step three still waits on a CEO decision.*
6. **Festive pack.** A festive accessory for every buddy, festive lines and New Year confetti, from about 20 Dec to 2 Jan, using the local date only, with an off switch. The website switches to a festive look on the same dates. In 0.13.0 if ready by the freeze; otherwise 0.13.1 by 22 Dec. *Status: website merged (#71); copy merged (#107) and follows the app. The app (#48) is in progress, smallest version first per CEO, but has no PR yet: it needs a gated PR by 16 Dec for the 18 Dec train. 28 Dec: the app part (#48) missed the 2026 window: it has no PR and the release train is blocked, so it could not reach users before 2 Jan. We are not starting it now; #48 is paused (not status:ready) until the CEO re-dates it. The festive website look uses the local date and should switch back on its own after 2 Jan; we will check that it does.*
7. **Security.** Dependency updates (Electron 44.9.1, simple-git 4). *Status: both merged; dependency audit done (#68). cross-spawn and tar pinned (#114). High and critical dependency alerts still rose this week; widening the fix waits on a CEO decision. 28 Dec: no change; widening the fix still waits on a CEO decision.*

If something has to give at the freeze, keep them in this order: the Mac build, the Mac updater, voice in, then the festive pack. (28 Dec: the freeze has passed; this order still sets priority for the open items.)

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
