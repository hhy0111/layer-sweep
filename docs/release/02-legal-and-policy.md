# Legal And Policy

This file covers the release-facing policy work that still needs human completion.

## Product Facts To Reflect

- The app is ad-supported.
- The app now also includes Google Play Billing for a paid daily pass.
- Save/progression data is stored locally with `localStorage` in the web build and app storage in the packaged app context.
- The game uses AdMob and UMP on Android.
- The game includes optional rewarded ads and an optional paid entitlement.

## Policy Areas That Must Match The Shipping Build

- Privacy policy must mention:
  - local progression storage
  - AdMob ad delivery / consent flow
  - Google Play Billing purchase processing
  - support contact
- Google Play Data safety answers must reflect:
  - ad / analytics style SDK data handling from AdMob
  - purchase-related handling from Google Play Billing
  - no first-party account system in the game itself

## Billing-Specific Notes

- Current paid product id: `daily_10_plays_pass`
- Product concept: active pass adds `+10` plays per day
- This is not a consumable coin pack in the current design.
- If the shipped Play Console setup changes product type or benefits, docs and store text must be updated together.

## Current Defaults

- Support email: `young02hwi@gmail.com`
- Public privacy policy target: [privacy-policy.html](/D:/dev/game302/docs/release/privacy-policy.html)
- Short GitHub Pages path: [docs/privacy-policy.html](/D:/dev/game302/docs/privacy-policy.html)

## Release TODO

1. Update privacy policy text so ads + billing are both covered explicitly.
2. Fill the final Play Console Data safety answers.
3. Confirm whether any regional billing disclosures are needed for the chosen subscription setup.
