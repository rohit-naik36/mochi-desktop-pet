# Mac updater test plan (signed direct-download build)

Covers issue #76 and the manual test in ADR 0001 (`docs/adr/0001-mac-auto-updater.md`). It tests the updater in `src/updater.js` and `src/updater-rules.js` on a real signed, notarized Mac build. It holds no secret values. The Apple account and certificates belong to the CEO, so the CEO (or the CI Mac runner) produces the signed builds; agents never handle certificates or Apple credentials.

## What is already covered without a Mac

`npm test` (`test/updater.test.js`) checks the pure logic with no network and no Electron:

- `canAutoUpdate`: only a packaged, non-MAS, non-demo darwin build; Windows, Linux, MAS and unpackaged stay off.
- `shouldCheck`: at most one check per 24 hours, none when the switch is off, none before the first-run notice, clock-change guard, malformed saved data.
- `normalize`: bad or missing saved settings are repaired to the defaults.
- `userAgent` and `updaterOptions`: user-agent is `Mochi/<version>` only, no other header, no pre-releases, no downgrades, install on quit.
- `Updater.start`: does nothing on non-Mac, MAS and unpackaged builds; first run shows the notice before any check; with the switch off, no check is recorded.
- `electron-updater` is only loaded lazily inside `src/updater.js`.

Not coverable without a signed Mac (this is what the manual plan below is for): the library's sha512 check, the code-signature and team check at install, Gatekeeper and notarization, install on quit, and real network behaviour.

## What you need

- A Mac with a clean user account (or one where `~/Library/Application Support/Mochi/` can be deleted).
- Two signed, notarized builds from the Build Mac workflow, N and N+1 (N+1 has a higher version). Each must have the dmg, the Mac zip and `latest-mac.yml`. See `docs/dev/mac-cert-renewal-runbook.md` for how a signed build is produced and verified.
- N+1 published as a pre-release, not marked latest, so no real user is offered it. The test machine opts in to pre-releases with an empty file named `allow-prerelease` in `~/Library/Application Support/Mochi/`. Create it only on the test Mac and delete it afterwards.
- A way to see requests: macOS Console for the app's log lines starting `[updater]`, and a proxy or network monitor (for example Charles, mitmproxy or Little Snitch) to list outgoing connections from Mochi.
- Work in empty folders. Treat downloaded zips as untrusted; do not open or run anything from a tampered or unsigned test zip except to attempt the update.

Record the exact versions, build numbers and macOS version in the results table.

## Setup check (once per run)

1. Verify N and N+1 as in the runbook: `codesign --verify --deep --strict --verbose=2`, `codesign -dv` shows `Authority=Developer ID Application`, `xcrun stapler validate`, `spctl --assess --type execute --verbose=2` says accepted.
2. Open `latest-mac.yml` of N+1: version is higher than N, the zip name and sha512 match the uploaded zip.
3. Install N from its dmg into a clean `/Applications` copy. Do not launch it yet.

## Tests

### T1. First run: notice first, no check before it

1. Delete `~/Library/Application Support/Mochi/`. Start the network monitor. Launch N.
2. Expected: the one-time notice appears with the ADR wording ("Mochi checks GitHub once a day for a signed update. You can turn this off any time in Settings."). While it is on screen, no request to GitHub is made.
3. Dismiss it with "Keep on". Expected: a check is then made (see T7 for what it may contain).
4. Quit and relaunch. Expected: the notice does not appear again, and no second check is made (under 24 hours).

### T2. Update N to N+1

1. N installed, `allow-prerelease` file present, N+1 published as a pre-release, 24 hours or the first check since a clean state have passed (a clean state has no last-check time, so the first check runs).
2. Launch N, dismiss the notice. Expected: no dialog, no badge, no notification. The zip downloads in the background.
3. Confirm the download finished (network monitor shows the zip, or the library's cache folder under `~/Library/Caches/` contains it).
4. Quit N normally. Expected: no restart prompt; the update installs on quit.
5. Launch again. Expected: the app is N+1 (check About or the app's `Info.plist` version) and it passes `codesign --verify --deep --strict` and `spctl --assess`.
6. Pass if: version is N+1, signature still valid, user settings and state kept, and nothing interrupted a break or focus session.

### T3. Tampered zip is rejected

1. Reset to N on a clean state, with `allow-prerelease` present.
2. Prepare a copy of the N+1 release where the zip has been altered after signing (for example one byte changed, or a file inside replaced) but `latest-mac.yml` is unchanged. Serve it as the pre-release in place of the real one, on a private test release or a test repo set up by the CEO. Never alter the public release that real users see.
3. Launch N and let the check run.
4. Expected: the sha512 in `latest-mac.yml` does not match, so the download is discarded. The app stays on N after quit and relaunch. No dialog, no notification. A `[updater]` error may appear in the log only.
5. Variant: also change the sha512 in `latest-mac.yml` to match the altered zip. Expected: install is still refused because the code signature no longer validates (or the notarization/Gatekeeper check fails). App stays on N.

### T4. Unsigned zip is rejected

1. Reset to N on a clean state.
2. Build an N+1 zip that is not signed (or signed ad hoc, or signed by a different team), with a correct `latest-mac.yml` hash for that zip. Serve it the same way as in T3.
3. Launch N and let the check run.
4. Expected: the download may happen, but the signature check at install fails. Nothing is installed, the download is discarded, the app stays on N, nothing is shown to the user. Run `codesign -dv` on the extracted unsigned app to confirm it really is unsigned or from a different team before trusting the result.

### T5. Off switch stops checks

1. On N, clean state, dismiss the first-run notice with "Turn off" (or open Settings, General, and clear "Check for updates automatically").
2. Expected: no request to GitHub at that moment.
3. Leave the app running for at least 2 hours (the app looks at the clock hourly), and relaunch it twice. Expected: no request to GitHub from Mochi at any time.
4. Turn the setting back on. Expected: a check is made only once the 24 hour rule allows it; the change takes effect without a relaunch.
5. Also confirm the control exists on this build and is hidden on the Mac App Store, Microsoft Store and Windows builds (visual check where those builds are available).

### T6. Offline and failure runs are silent

1. Clean state, turn Wi-Fi off, launch N, dismiss the notice. Expected: no dialog, badge or notification; app works as normal.
2. Turn Wi-Fi on and relaunch within 24 hours. Expected: no retry, because the failed attempt was recorded. A check happens only after 24 hours.
3. Optional: block `github.com` in the proxy, or return an error from the proxy, and check the same. Remove `latest-mac.yml` from the test release and check that nothing is found and nothing is shown.

### T7. Privacy checks

Run these during T1, T2 and T5 with the network monitor on, and record the result for each:

- P1. The only requests Mochi makes are the GitHub Releases check: HTTPS to GitHub for `latest-mac.yml` and the releases feed, and (only when a newer version exists) the zip. No other host, no analytics, nothing sent back to us. (A direct-download Mac build with Mochi for Teams joined will also make the Teams connections; test the update path with Teams not joined.)
- P2. The `User-Agent` header on those requests is exactly `Mochi/<version>` (for example `Mochi/1.2.3`). It carries no Electron, Chrome, OS or device text, and there is no other custom header, cookie or identifier.
- P3. No request before the first-run notice has been shown.
- P4. No request at all while the switch is off, including after relaunch.
- P5. At most one check in 24 hours: launch and quit the app several times in one day and keep it open for several hours; count the checks. Expect one.
- P6. The request body and URL contain no user, device or settings data.

If any privacy check fails, stop the test, do not publish `latest-mac.yml` to everyone, and tell the CTO and the security and privacy engineer. The privacy wording may then need to change before release, which needs CEO approval.

### T8. Disabled builds do not check

Run once per available build, with the network monitor on and a clean state: the Mac App Store build, the Microsoft Store/Windows build, and an unpackaged dev run (`npm start`). Expected: no update request and no notice. (The code guard is covered by unit tests; this confirms it in the real app.)

## After the tests

1. Delete the `allow-prerelease` file from the test Mac and from any other machine that has it.
2. Delete private test releases and altered zips.
3. Fill in the results table. Only when T1 to T8 pass: publish a release with `latest-mac.yml` to everyone at `stagingPercentage: 20`, as ADR 0001 describes. Publishing is a CEO step.

## Results

Nothing has been run yet. Fill this in once a signed build exists; leave a row as Pending until it has been run. Do not record a result you did not observe.

Build N: pending. Build N+1: pending. macOS version: pending. Tester and date: pending.

| Test | What it checks | Result | Date | Notes |
| --- | --- | --- | --- | --- |
| T1 | Notice first, no check before it, shown once | Pending | | |
| T2 | N to N+1 installs on quit, still signed | Pending | | |
| T3 | Tampered zip rejected (hash mismatch, and signature failure variant) | Pending | | |
| T4 | Unsigned or other-team zip rejected | Pending | | |
| T5 | Off switch stops all checks; turning on again works | Pending | | |
| T6 | Offline and failures silent, no retry loop | Pending | | |
| P1 | Only the GitHub Releases requests | Pending | | |
| P2 | User-Agent is `Mochi/<version>` only | Pending | | |
| P3 | No request before the first-run notice | Pending | | |
| P4 | No request while off | Pending | | |
| P5 | At most one check per 24 hours | Pending | | |
| P6 | No user, device or settings data in requests | Pending | | |
| T8 | Store, Windows and unpackaged builds do not check | Pending | | |
