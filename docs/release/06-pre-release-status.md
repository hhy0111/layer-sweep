# Pre-Release Status

## Implemented In Code

- `200` playable stages.
- Difficulty ramp for generated late-game content.
- Persistent progression and unlocks.
- Coins / hints / keepsakes / daily reward.
- Saved boosts and bundle shop items.
- Daily play system:
  - `10` base plays per day
  - rewarded refill `+5`
  - paid daily pass `+10`
- Android AdMob integration.
- Android Google Play Billing bridge.
- Help / onboarding overlay.
- Debug hooks:
  - `render_game_to_text`
  - `render_audio_debug`
  - `render_ad_debug`
  - `render_billing_debug`
  - `advanceTime`

## Build Status

- `npm run generate:stages` passes.
- `npm run build` passes.
- Public privacy policy URL is published:
  - `https://hhy0111.github.io/layer-sweep/privacy-policy.html`

## What Still Needs Real Validation

- Full browser replay for the new daily-play limit and refill flow.
- Full browser replay for the new shop daily pass row.
- Android Gradle verification for the new billing dependency and plugin.
- Real-device ad + billing QA.

## Summary

- Code status: late pre-release.
- Remaining work:
  - Play Console Data safety
  - Play Console billing product and base plan
  - AdMob Privacy and messaging
  - final store screenshots / listing pass
  - real-device QA
  - staged rollout upload
