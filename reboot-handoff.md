# Reboot Handoff

## Current State

- Project: TypeScript + Vite + PixiJS puzzle game.
- Title: `Layer Sweep`
- Stage count: `200`
- Save version: `4`
- Platforms in scope:
  - web build for iteration / validation
  - Android build for release

## Core Game Loop

- Tap only the exposed top object.
- Clear all goal objects before moves run out.
- Main mechanics:
  - hidden reveal
  - locked objects
  - linked pairs
  - obstacle dividers
  - collectible keepsakes

## Meta Loop

- Persistent stage unlocks and best records.
- Persistent coin bank.
- Saved hint / `+2 moves` / continue inventory.
- Daily reward streak.
- Daily play system:
  - `10` base plays per day
  - rewarded ad refill grants `+5` plays
  - Daily Sweep Pass grants `+10` plays per day while active

## Monetization

- AdMob is integrated on Android.
- Google Play Billing bridge is integrated on Android.
- Current billing product:
  - key: `daily_play_pass`
  - product id: `daily_10_plays_pass`
  - type: subscription-style entitlement

## Important Files

- Runtime:
  - [GameApp.ts](/D:/dev/game302/src/game/GameApp.ts)
  - [GameManager.ts](/D:/dev/game302/src/game/GameManager.ts)
  - [UIManager.ts](/D:/dev/game302/src/game/UIManager.ts)
  - [ProgressManager.ts](/D:/dev/game302/src/game/ProgressManager.ts)
  - [BillingManager.ts](/D:/dev/game302/src/game/BillingManager.ts)
  - [AdManager.ts](/D:/dev/game302/src/game/AdManager.ts)
- Data:
  - [stageManifest.ts](/D:/dev/game302/src/game/data/stageManifest.ts)
  - [billingManifest.ts](/D:/dev/game302/src/game/data/billingManifest.ts)
- Stage generation:
  - [generate_stage_expansion.mjs](/D:/dev/game302/scripts/generate_stage_expansion.mjs)
- Android:
  - [LayerSweepAdsPlugin.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/LayerSweepAdsPlugin.java)
  - [LayerSweepBillingPlugin.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/LayerSweepBillingPlugin.java)
  - [build.gradle](/D:/dev/game302/android/app/build.gradle)
  - [variables.gradle](/D:/dev/game302/android/variables.gradle)

## Latest Content Shape

- Stage `1~25`: hand-authored.
- Stage `26~200`: deterministic generated late-game chapters.
- Generated late-game difficulty now ramps by chapter through:
  - bigger dependency graphs
  - extra hidden chains
  - extra final-lock keys
  - extra linked gates
  - tighter move slack

## Debug Hooks

- `window.render_game_to_text()`
- `window.render_audio_debug()`
- `window.render_ad_debug()`
- `window.render_billing_debug()`
- `window.advanceTime(ms)`

## Verification Status

- `npm run generate:stages` passes.
- `npm run build` passes.
- New browser validation for daily play / shop / billing UI is still needed.
- Android Gradle validation for the new billing plugin is still needed.

## Next Recommended Steps

1. Re-run browser validation for:
   - fresh boot
   - daily play depletion
   - `+5 plays` ad refill
   - shop purchase UI
2. Run Android sync / Gradle build to verify Billing Library integration.
3. Re-test real Android ads and billing after Play Console / AdMob console setup is complete.
