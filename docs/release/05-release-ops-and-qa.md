# Release Ops And QA

## Version Defaults

- `versionCode`: `1`
- `versionName`: `1.0`

## Release QA Areas

1. Fresh install -> menu boot -> stage 1 start.
2. Daily reward claim.
3. Spend all `10` base daily plays.
4. Watch rewarded ad and confirm `+5` plays are added.
5. Buy Daily Sweep Pass and confirm the daily total increases by `+10`.
6. Hint / saved `+2 moves` / continue flows.
7. Stage clear -> next stage -> interstitial behavior.
8. Background / resume stability.
9. Network-off or Play services edge cases for ads and billing.

## Billing QA Focus

- Product id: `daily_10_plays_pass`
- Confirm catalog query succeeds on device.
- Confirm purchase launches from the in-game shop.
- Confirm entitlement restores after app relaunch.
- Confirm the entitlement actually changes daily play totals.
- Confirm no extra play attempts are granted twice in one day after restore.

## Android Build / Ops

- Config files:
  - [build.gradle](/D:/dev/game302/android/app/build.gradle)
  - [variables.gradle](/D:/dev/game302/android/variables.gradle)
  - [MainActivity.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/MainActivity.java)
- Billing plugin:
  - [LayerSweepBillingPlugin.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/LayerSweepBillingPlugin.java)
- Ads plugin:
  - [LayerSweepAdsPlugin.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/LayerSweepAdsPlugin.java)

## Release TODO

1. Set final Play Console billing product and base plan.
2. Run signed real-device QA for ads and billing.
3. Capture final store screenshots from the new 200-stage / daily-play build.
4. Ship staged rollout and monitor crash / monetization signals.
