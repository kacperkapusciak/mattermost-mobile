# Detox to e2e: Mattermost smoke tests (iOS)

Ported for a side-by-side comparison. The Detox suite in `../detox` is unchanged and stays.

## Status

17 of the 22 files in `detox/e2e/test/products/channels/smoke_test` are ported, one test each. Last full
runs, 2026-12-30, one Mac, iPhone 17 simulators, iOS 26.5, Release build, no retries:

| | Detox 20.51.4 | e2e 0.26.1 |
| --- | --- | --- |
| Passed | 16 of 17 | 17 of 17 |
| Wall clock | 44m 35s | 10m 6s |

The Detox failure is `messaging_reactions`: the picked emoji never shows up as a reaction on the post.
Part of the Detox run shared the Mac with e2e runs.

Not ported: `account`, `autocomplete`, `channels_manage`, `messaging_thread`, `server_login_2`.

Recorded race, one run, both tools at the same time on two iPhone 17 simulators. Files: `channels`,
`messaging`, `messaging_reply`, `search_2`, `threads`.

| | Detox | e2e |
| --- | --- | --- |
| Passed | 5 of 5 | 5 of 5 |
| Wall clock | 14m 18s | 3m 41s |

**Android is in progress.** The setup is in `e2e.android.config.ts` and `e2b/`, but no Android test has run yet.

## Why the times differ

Both suites log in to a fresh user in a wiped app for every file. The Detox page objects also contain
fixed pauses (4 s before opening a channel, 2 to 4 s after sending a message) and optional checks that
wait out their timeout when nothing appears, such as 4 s for each of two tooltips. The e2e tests wait
for the expected screen instead. This compares two suites as written, not only two tools.

In a traced Detox run of `messaging_reply` (151 s), 53 s went to checks for elements that never appeared
and about 31 s to fixed pauses.

## Differences from the Detox tests

- `channels_archive` closes the channel info screen and logs out. In Detox that logout fails and is
  only logged.
- The API calls that create teams, channels and users are rewritten with `fetch` in `tests/support/api.ts`.
- iOS drops taps on a screen or sheet that is still moving. `tapUntil`, `focus` and `goBack` in
  `tests/support/app.ts` tap again until the expected result shows.
- The Android parts of the page objects are not ported.

## Run it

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
