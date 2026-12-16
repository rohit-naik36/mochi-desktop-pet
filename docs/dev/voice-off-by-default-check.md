# Release check: voice is off on a fresh install

Do this on the release candidate before each release, on a Windows PC and a Mac. It is the manual half of issue #137; `test/voice-default-off.test.js` covers the code side without Electron.

1. Install the release build on a PC (or Mac) that has never run Mochi. If it has, remove the app and delete its app-data folder first (`%APPDATA%` on Windows, `~/Library/Application Support` on Mac).
2. Open Mochi and let it run for a few minutes, including the first-run tour.
3. Check that no microphone prompt appears on either system (none from Windows, none from macOS).
4. On the Mac, open System Settings > Privacy & Security > Microphone and check Mochi is not listed.
5. Open the tray or menu-bar menu: the Voice item is unticked, or shows "soon" and is greyed out when the speech files are not installed.
6. Task Manager or Activity Monitor shows no extra Mochi helper process for voice.

Pass only if every step holds. If anything prompts for the microphone, mark the release blocked and label the issue `release-blocker`.
