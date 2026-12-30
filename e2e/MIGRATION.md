# Detox to e2e: Mattermost smoke tests

Ported for a side-by-side comparison. The Detox suite in `../detox` is unchanged and stays.

## Status

17 of the 22 files in `detox/e2e/test/products/channels/smoke_test` are ported, one test each. The same
tests run on iOS and Android. Full runs on 2026-12-30, Release build, no retries, Detox 20.51.4 and
e2e 0.26.1:

| | Detox | e2e |
| --- | --- | --- |
| iOS | 16 of 17, 44m 35s | 17 of 17, 10m 6s |
| Android | 16 of 16, 32m 58s | 17 of 17, 14m 23s |

- iOS: one Mac, iPhone 17 simulators, iOS 26.5. Part of the Detox run shared the Mac with e2e runs. Its
  failure is `messaging_reactions`: the picked emoji never shows up as a reaction on the post.
  The shared helpers changed for Android after that e2e run. The last full iOS run passed 16 of 17 in
  10m 38s, and `messaging_reactions` passed on its own after a locator fix.
- Android: E2B `android-16` sandboxes with the screen set to 720x1616 at 280 dpi. Detox skips
  `threads_save` on Android.

Not ported: `account`, `autocomplete`, `channels_manage`, `messaging_thread`, `server_login_2`.

Recorded races, one run each, 5 of 5 passed on every side. Files: `channels`, `messaging`,
`messaging_reply`, `search_2`, `threads`.

| | Detox | e2e | |
| --- | --- | --- | --- |
| iOS, both at once on one Mac | 14m 18s | 3m 41s | 3.9x |
| Android, one E2B sandbox each | 11m 59s | 4m 47s | 2.5x |

On Android each clock starts when the sandbox is ready with the app installed. Detox ran inside its sandbox,
next to the device. The e2e runner ran on the Mac.

## Why the times differ

Both suites log in to a fresh user in a wiped app for every file. The Detox page objects also contain
fixed pauses (4 s before opening a channel, 2 to 4 s after sending a message) and optional checks that
wait out their timeout when nothing appears, such as 4 s for each of two tooltips. The e2e tests wait
for the expected screen instead. This compares two suites as written, not only two tools.

In a traced iOS Detox run of `messaging_reply` (151 s), 53 s went to checks for elements that never appeared
and about 31 s to fixed pauses.

## Differences from the Detox tests

- `channels_archive` closes the channel info screen and logs out. In Detox that logout fails and is
  only logged.
- The API calls that create teams, channels and users are rewritten with `fetch` in `tests/support/api.ts`.
- iOS drops taps on a screen or sheet that is still moving. `tapUntil`, `focus` and `goBack` in
  `tests/support/app.ts` tap again until the expected result shows.
- On Android, `tests/support/app.ts` hides the keyboard when it covers the form, matches alert buttons in
  capitals, and reads a post's text from the element inside the post.

## Run it on iOS

1. In the repo root: `npm ci`, then `echo "RUNNING_E2E=true" > .env`, as Mattermost's CI does. Without it
   the login fields are missing from the accessibility tree.
2. Build in `ios/`:
   ```sh
   xcodebuild -workspace Mattermost.xcworkspace -scheme Mattermost -configuration Release \
     -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' ARCHS=arm64 ONLY_ACTIVE_ARCH=NO \
     CODE_SIGN_IDENTITY='' CODE_SIGNING_REQUIRED=NO SYMROOT="$PWD/Build/Products" build
   ```
3. In `e2e/`: `npm ci`, then `docker compose up -d`. Create the admin on the new server once:
   ```sh
   curl -X POST localhost:8065/api/v4/users -d '{"email":"sysadmin@sample.mattermost.com","username":"sysadmin","password":"Sys@dmin-sample1"}'
   ```
4. In `detox/`: `DEVICE_NAME=mm-e2e-smoke DEVICE_OS_VERSION="iOS 26.5" APP_PATH=<the built .app> bash scripts/ios_sim_prep.sh`.
   Create the simulator first with `xcrun simctl create mm-e2e-smoke "iPhone 17" com.apple.CoreSimulator.SimRuntime.iOS-26-5`.
5. In `e2e/`: `npm run test:e2e`.

## Run it on Android

The app and the Mattermost server each run in a private [E2B](https://e2b.dev) sandbox. `e2b/forward.mjs`
puts the server on `localhost:8075` for the test runner and for the device.

1. In the repo root: `npm ci`, then `echo "RUNNING_E2E=true" > .env`.
2. Build in `android/`: `./gradlew assembleRelease -PreactNativeArchitectures=x86_64`.
3. In `e2e/`: `npm ci`, set `E2B_API_KEY`, then `npm run server:e2b`. The first run builds a sandbox template.
4. `npm run test:e2e:android`.
5. `npm run server:e2b -- --stop` deletes the server.
