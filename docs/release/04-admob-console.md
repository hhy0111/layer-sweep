# AdMob Console

## Current Android Ad Setup In Code

- `app_open_launch`
- `banner_meta_menu`
- `interstitial_stage_break`
- `native_offer_card`
- `rewarded_continue`
- `rewarded_daily_bonus`
- `rewarded_extra_moves`
- `rewarded_hint`
- `rewarded_interstitial_transition`

Real ids are tracked in [admob-setup.md](/D:/dev/game302/admob-setup.md).

## Current Usage In Product Design

- Daily reward claim
- Daily play refill `+5 plays`
- Hint fallback
- Continue fallback
- Extra moves fallback
- Stage-break interstitial
- Menu banner/native placements

## Important Release Note

- The same rewarded inventory currently covers both:
  - daily reward claim
  - daily play refill

If production wants separate reporting for daily reward vs `+5 plays`, an additional rewarded unit should be created and wired later.

## Known External Blocker

- UMP / Privacy and messaging setup is still the main real-device blocker.
- Until AdMob console messaging is configured correctly, Android can hit `Publisher misconfiguration`.

## Release TODO

1. Finish AdMob Privacy and messaging setup.
2. Re-test all rewarded, interstitial, banner, and native placements on a real Android device.
3. Confirm daily reward and daily play refill ad flows both pass policy review.
