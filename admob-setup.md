# AdMob Setup Plan

## Scope

- Target platform: Android only
- App name for registration: `Layer Sweep`
- Real AdMob IDs are recorded in this document
- Current game code now contains real Android AdMob integration through Capacitor
- `src/game/AdManager.ts` uses real Android SDK calls on Android and keeps a simulated fallback on the web prototype
- The current release concept also includes Google Play Billing for a paid daily-play entitlement

## Related Billing Scope

- Android billing product id: `daily_10_plays_pass`
- Product concept: `Daily Sweep Pass`
- Benefit: `+10` daily plays while the pass is active
- Android billing bridge files:
  - `src/game/BillingManager.ts`
  - `src/game/platform/layerSweepBillingPlugin.ts`
  - `android/app/src/main/java/com/layersweep/game/LayerSweepBillingPlugin.java`

## Important Note

- The current project is a browser-playable prototype built with Vite + PixiJS.
- AdMob is wired for the Android app build only.
- Android App ID and Android ad unit IDs are already applied in both the TS bridge and the Android project.

## Current Android Integration Status

- Capacitor Android platform is added to the repo.
- `@capacitor-community/admob` handles:
  - `banner_meta_menu`
  - `interstitial_stage_break`
  - `rewarded_continue`
  - `rewarded_daily_bonus`
  - `rewarded_extra_moves`
  - `rewarded_hint`
  - `rewarded_interstitial_transition`
- Custom Android plugin `LayerSweepAdsPlugin` handles:
  - `app_open_launch`
  - `native_offer_card`
- UMP consent flow is wired before ad requests:
  - `AdMob.initialize`
  - `AdMob.requestConsentInfo`
  - `AdMob.showConsentForm` when required
  - `AdMob.showPrivacyOptionsForm` from the in-game `Privacy` button
- Android manifest contains the real AdMob App ID metadata.
- In-game Android debug/testing hooks are exposed:
  - `window.render_ad_debug()`
  - `window.run_ad_placement_test('rewarded_hint')`
  - `window.show_ad_privacy_options()`
  - `window.reset_admob_consent()`
  - `window.set_admob_debug_config(...)`
- Android test mode now also exposes an in-app `Ads QA` panel in the menu:
  - it appears only when `admob_testing=1`
  - each placement button triggers the same `runAdPlacementTest()` path from a real in-app tap instead of DevTools evaluation
- `window.render_ad_debug()` now includes `recentEvents` so the last ad lifecycle transitions are visible without attaching native breakpoints.
- Android boot no longer blocks on ad-session startup:
  - `GameManager.init()` now renders the menu immediately
  - ad session prep and `app_open_launch` run in a background boot pass
  - this reduces cold-start stalls on the emulator
  - `app_open_launch` is now guarded as a single launch attempt even when it times out, so boot QA and adb automation do not double-request the same app-open placement in one session
  - UMP session preparation now caches the first success/failure result for the rest of the app session, so failed emulator consent checks do not spam repeated `requestConsentInfo()` calls on later ad placement requests
- Emulator validation uncovered and fixed the bundled asset path issue:
  - `vite.config.mjs` now uses `base: './'`
  - Capacitor Android now loads the built JS/CSS bundle correctly from `./assets/...`
- Emulator validation now reaches the in-game menu successfully.
- Current AdMob blocker on emulator is no longer asset loading:
  - `AdMob.requestConsentInfo()` returns `Publisher misconfiguration`
  - the message says the app ID is present but the publisher account config / privacy form setup is missing
  - Android ads stay disabled until the AdMob Privacy & messaging form configuration is completed
- Emulator validation in debug-bypass test mode now confirms the Android native ad layout issue is fixed:
  - Native validator originally reported `Advertiser assets outside native ad view`
  - `native_offer_card.xml` was compacted and the Android native host now clips children correctly
  - Native validator now reports `No implementation issues found`
  - WebView DevTools validator page now shows `violations=[]`
- Warm-start emulator verification now confirms:
  - app open test ads no longer block startup indefinitely
  - menu banner test ad renders
  - menu native offer test ad renders without validator policy issues
- Emulator + WebView DevTools verification on March 21, 2026 now confirms:
  - `app_open_launch` requests correctly and falls back with `not_shown: timeout` instead of hanging startup
  - `banner_meta_menu` reaches `loaded` and `impression` in debug-bypass mode, but can later hit transient DNS failures on this emulator
  - `native_offer_card` reaches `shown: loaded` and the validator remains clean
  - `interstitial_stage_break` reaches `prepare_requested`, `prepare_resolved`, `loaded`, `show_requested`, and `showed`
  - `rewarded_hint` reaches `prepare_requested`, `prepare_resolved`, and `loaded`, then fails with `code=3` / `The ad can not be shown when app is not in foreground`
  - `rewarded_interstitial_transition` remains inconclusive in this session; no reliable lifecycle events were captured yet
- The new `Ads QA` panel is intended to avoid that foreground issue for rewarded formats, but this emulator is still unstable enough to interrupt tap automation with Android ANR / system dialogs before a clean end-to-end rewarded run finishes
- `npm run android:sync` passes.
- `android\\gradlew.bat assembleDebug` passes and produces `android\\app\\build\\outputs\\apk\\debug\\app-debug.apk`.

## Remaining Production Gaps

- Test device IDs still need real device values from logcat or device logs.
- Real-device verification for all 9 placements is still pending.
- AdMob Privacy & messaging must be configured for this app ID so UMP can return a valid consent state.
- Emulator cold start is still very slow and can briefly trigger Android ANR dialogs before the WebView finishes loading on this machine.
- Emulator tap-driven QA is currently blocked by platform instability:
  - Android `System UI isn't responding` dialogs can appear on top of the app
  - this prevents reliable automated taps on the new `Ads QA` panel until the emulator session is cleaner
- Clean Fold AVD has now completed the fullscreen placement verification pass:
  - `rewarded_continue`, `rewarded_hint`, `rewarded_daily_bonus`, `rewarded_extra_moves`, and `rewarded_interstitial_transition` all reach reward resolution in logcat
  - `interstitial_stage_break` was already confirmed earlier on emulator as `prepare_requested -> prepare_resolved -> loaded -> show_requested -> showed`
  - the only emulator-side lifecycle that still does not render a fullscreen ad is `app_open_launch`, which currently settles through the native timeout path
- Additional emulator QA hardening landed on 2026-03-21:
  - Android debug/emulator builds now auto-enable `admob_testing=1` and preserve a manual opt-out with `admob_testing_force_off`
  - Android debug/emulator builds now auto-enable demo-ad fallback when consent refresh fails, not only when UMP returns `Publisher misconfiguration`
  - `LayerSweepAds.getEnvironment()` exposes `isDebugBuild` and `isEmulator`
  - `LayerSweepAds.consumePendingAutomationPlacement()` plus `GameApp` polling now allow adb-driven placement injection through:
    - `adb shell am start -W -n com.layersweep.game/.MainActivity --es adPlacementTest rewarded_continue`
  - cold-start logcat now confirms `pending automation placement rewarded_continue`
  - cold-start logcat now confirms `rewarded_continue` reaches `prepare_requested` with the Google demo rewarded unit
- Current emulator-only blocker after the new automation path:
  - this AVD still mutates into unrelated experimental apps such as `com.hhy0111.territoryconquestidle`, `io.prismsweep.game`, `com.godot.game`, and `com.game004.territoryrush`
  - even after `pm disable-user`, some of those packages can reappear and steal focus again
  - result: rewarded/rewarded-interstitial full `showed` confirmation is still not trustworthy on this emulator session
- Clean Fold AVD verification on 2026-03-22:
  - switched to a wiped `Pixel_Fold_API_35` emulator session on `emulator-5556`
  - confirmed `rewarded_continue` reaches `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved`
  - confirmed `rewarded_hint` reaches `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved`
  - confirmed `rewarded_daily_bonus` reaches `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved`
  - confirmed `rewarded_extra_moves` reaches `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved`
  - confirmed `rewarded_interstitial_transition` reaches `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved`
  - menu placements still render in the same session:
    - `banner_meta_menu`: `loaded`, `impression`
    - `native_offer_card`: `shown: loaded`
  - confirmed the adb automation path for `app_open_launch` reaches:
    - `pending automation placement app_open_launch`
    - `consent.request_failed Publisher misconfiguration`
    - `app_open.show_requested app_open_launch`
    - `app_open.not_shown app_open_launch timeout`
  - after rebuilding and reinstalling the updated Android bundle, the same adb automation path now logs only one `app_open.show_requested` per launch instead of two
  - after the later UMP session-caching fix, the same adb automation path now also logs only one `consent.request_failed` per app session before the same single `app_open.show_requested -> app_open.not_shown timeout` settle
  - `app_open_launch` is therefore wired and settling, but it is still not visibly rendering on this emulator before the native 4-second timeout in `LayerSweepAdsPlugin.showAppOpen()`
  - the remaining production-side gap is still AdMob Privacy & messaging configuration for the real app ID; emulator validation is using Google demo ad units in debug mode
- Emulator network stability is inconsistent:
  - banner requests sometimes succeed and sometimes fail with `Unable to resolve host "googleads.g.doubleclick.net"`
- Release signing / Play Console packaging is still separate work.
- iOS integration is still out of scope.

## Debug Config Keys

- `admob_testing`
  - `1` enables test-ad mode
- `admob_test_devices`
  - comma-separated device IDs for UMP/ad testing
- `admob_debug_geography`
  - `DISABLED`, `EEA`, `US`, or `OTHER`
- `admob_under_age_of_consent`
  - `1` enables TFUA tagging

## Example Debug Hook

```js
window.set_admob_debug_config({
  testing: true,
  testDevices: ['YOUR_TEST_DEVICE_ID'],
  debugGeography: 'EEA',
  underAgeOfConsent: false
});
```

## Android App Registration

- Register one Android app in AdMob
- AdMob app display name: `Layer Sweep`
- No iOS app registration is planned

## Android Ad Units To Create

1. `Rewarded` `rewarded_hint`
   - Purpose: grant a gameplay hint

2. `Rewarded` `rewarded_continue`
   - Purpose: continue after failure with `+3 moves`

3. `Rewarded` `rewarded_extra_moves`
   - Purpose: optional extra move reward outside the continue flow

4. `Rewarded` `rewarded_daily_bonus`
   - Purpose: expand the daily reward flow later

5. `Interstitial` `interstitial_stage_break`
   - Purpose: natural break after stage transitions

6. `App Open` `app_open_launch`
   - Purpose: app launch or resume monetization later

7. `Banner` `banner_meta_menu`
   - Purpose: meta / collection / shop screens later

8. `Native` `native_offer_card`
   - Purpose: future shop or offer card placement

9. `Rewarded Interstitial` `rewarded_interstitial_transition`
   - Purpose: future reward flow at natural transitions

## Recommended Integration Order

1. `rewarded_hint`
2. `rewarded_continue`
3. `interstitial_stage_break`
4. `rewarded_extra_moves`
5. Remaining ad units as the Android build and meta systems expand

## Collected Android IDs

- Android App ID: `ca-app-pub-4402708884038037~3332300646`
- Android `app_open_launch`: `ca-app-pub-4402708884038037/9402618072`
- Android `banner_meta_menu`: `ca-app-pub-4402708884038037/6429237270`
- Android `interstitial_stage_break`: `ca-app-pub-4402708884038037/3028781418`
- Android `native_offer_card`: `ca-app-pub-4402708884038037/7961543896`
- Android `rewarded_continue`: `ca-app-pub-4402708884038037/8277505563`
- Android `rewarded_daily_bonus`: `ca-app-pub-4402708884038037/7742318948`
- Android `rewarded_extra_moves`: `ca-app-pub-4402708884038037/4189819842`
- Android `rewarded_hint`: `ca-app-pub-4402708884038037/2238443922`
- Android `rewarded_interstitial_transition`: `ca-app-pub-4402708884038037/6648462224`

## Keys Collected Checklist

- Android App ID
- Android `rewarded_hint`
- Android `rewarded_continue`
- Android `rewarded_extra_moves`
- Android `rewarded_daily_bonus`
- Android `interstitial_stage_break`
- Android `app_open_launch`
- Android `banner_meta_menu`
- Android `native_offer_card`
- Android `rewarded_interstitial_transition`

## Handoff Template

Use this exact format when wiring the AdMob values into the Android integration step:

```text
Android App ID: ca-app-pub-4402708884038037~3332300646
Android rewarded_hint: ca-app-pub-4402708884038037/2238443922
Android rewarded_continue: ca-app-pub-4402708884038037/8277505563
Android rewarded_extra_moves: ca-app-pub-4402708884038037/4189819842
Android rewarded_daily_bonus: ca-app-pub-4402708884038037/7742318948
Android interstitial_stage_break: ca-app-pub-4402708884038037/3028781418
Android app_open_launch: ca-app-pub-4402708884038037/9402618072
Android banner_meta_menu: ca-app-pub-4402708884038037/6429237270
Android native_offer_card: ca-app-pub-4402708884038037/7961543896
Android rewarded_interstitial_transition: ca-app-pub-4402708884038037/6648462224
```
