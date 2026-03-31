# Play Console Data Safety Draft

Prepared on `2026-04-01` for the current Android release of `Layer Sweep`.

This file is a recommended draft for the Google Play `Data safety` form based on:

- current app code and Android manifest
- Google Play Help for the Data safety form
- Android Developers data-use guidance
- Google AdMob's official Google Play data-disclosure page

## Code Scope Reviewed

- Android manifest: [AndroidManifest.xml](/D:/dev/game302/android/app/src/main/AndroidManifest.xml)
- AdMob integration: [AdManager.ts](/D:/dev/game302/src/game/AdManager.ts)
- Billing integration: [BillingManager.ts](/D:/dev/game302/src/game/BillingManager.ts)
- Billing plugin: [LayerSweepBillingPlugin.java](/D:/dev/game302/android/app/src/main/java/com/layersweep/game/LayerSweepBillingPlugin.java)
- Local progress storage: [ProgressManager.ts](/D:/dev/game302/src/game/ProgressManager.ts)
- Privacy policy: [privacy-policy.md](/D:/dev/game302/docs/release/privacy-policy.md)

## Working Assumptions

- The release build includes `AdMob` and `UMP` on Android.
- The release build includes `Google Play Billing` for `daily_10_plays_pass`.
- Publisher decisions confirmed on `2026-04-01`:
  - child-directed / Families-targeted: `No`
  - deletion request mechanism badge: `No`
- The app does not include:
  - first-party account signup
  - first-party cloud backend
  - chat, contacts, photos, files, microphone, camera, or location permissions
  - first-party analytics or crash-reporting SDKs beyond AdMob behavior already covered below
- Game progress, audio setting, language setting, and daily-play state are stored locally on device and are not transmitted off device by first-party code.

## Recommended Top-Level Answers

- `Does your app collect or share any of the required user data types?`
  - `Yes`
- `Is all of the user data collected by your app encrypted in transit?`
  - `Yes`
  - Reason:
    - AdMob officially states its collected data is encrypted in transit.
    - Google Play Billing transport is treated as encrypted in transit in this draft.
    - This billing part is an inference from Google Play platform behavior and should be re-checked if the billing integration changes.
- `Do you provide a way for users to request that their data is deleted?`
  - `No` recommended
  - Reason:
    - The app has no first-party account backend or server-side user profile to delete.
    - Local data can be removed by clearing app storage, but that is not the same as claiming a formal deletion-request mechanism badge.
- `Independent security review`
  - `No`
- `Committed to follow the Families policy`
  - `No`

## Recommended Data-Type Answers

### Declare These As Collected And Shared

These come from AdMob and UMP behavior in the Android release.

| Data type | Collect | Share | Required/Optional | Purposes | Ephemeral |
| --- | --- | --- | --- | --- | --- |
| Approximate location | Yes | Yes | Required | Advertising or marketing; Analytics; Fraud prevention, security, and compliance | No |
| App interactions | Yes | Yes | Required | Advertising or marketing; Analytics; Fraud prevention, security, and compliance | No |
| Diagnostics | Yes | Yes | Required | Advertising or marketing; Analytics; Fraud prevention, security, and compliance | No |
| Device or other IDs | Yes | Yes | Required | Advertising or marketing; Analytics; Fraud prevention, security, and compliance | No |

Notes:

- `Approximate location` is declared because AdMob uses IP address to estimate general location.
- `Required` is recommended because the Android release includes AdMob/UMP in the shipped build and this collection is not an app feature users can fully opt out of while still using the same release globally.

### Declare This As Collected Only

This comes from Google Play Billing usage in the current app design.

| Data type | Collect | Share | Required/Optional | Purposes | Ephemeral |
| --- | --- | --- | --- | --- | --- |
| Purchase history | Yes | No recommended | Optional | App functionality | No |

Notes:

- This is an inference from the current billing implementation:
  - product lookup
  - purchase flow launch
  - owned-subscription restore
  - entitlement check for `daily_10_plays_pass`
- `Optional` is recommended because users can play the game without buying the daily pass.
- `Share = No` is recommended because the app uses Google Play Billing for user-initiated purchase handling and entitlement checks, and does not separately transfer purchase history to unrelated third parties in first-party code.

## Recommended "Do Not Declare" List

Do not mark the following as collected in the current draft:

- local progression storage
- coin balance
- hint / continue / extra-move inventory
- unlocked stages
- daily reward state
- language choice
- audio setting

Reason:

- Google Play says on-device access/processing that is not transmitted off device does not need to be disclosed as collected.

Also do not declare `User payment info` in the current draft.

Reason:

- the app does not access card numbers or direct payment-account details
- Google Play Billing collects payment-account details directly
- Google Play guidance says you do not need to declare that payment info if the app never accesses it directly

## Practical Play Console Draft

If Play Console asks the top-level questions, use:

1. `Does your app collect or share any of the required user data types?`
   - `Yes`
2. `Is all of the user data collected by your app encrypted in transit?`
   - `Yes`
3. `Do you provide a way for users to request that their data is deleted?`
   - `No`

If Play Console asks for data types, use:

1. `Approximate location`
   - collected: `Yes`
   - shared: `Yes`
   - required: `Yes`
   - purposes:
     - `Advertising or marketing`
     - `Analytics`
     - `Fraud prevention, security, and compliance`
   - processed ephemerally: `No`
2. `App interactions`
   - collected: `Yes`
   - shared: `Yes`
   - required: `Yes`
   - purposes:
     - `Advertising or marketing`
     - `Analytics`
     - `Fraud prevention, security, and compliance`
   - processed ephemerally: `No`
3. `Diagnostics`
   - collected: `Yes`
   - shared: `Yes`
   - required: `Yes`
   - purposes:
     - `Advertising or marketing`
     - `Analytics`
     - `Fraud prevention, security, and compliance`
   - processed ephemerally: `No`
4. `Device or other IDs`
   - collected: `Yes`
   - shared: `Yes`
   - required: `Yes`
   - purposes:
     - `Advertising or marketing`
     - `Analytics`
     - `Fraud prevention, security, and compliance`
   - processed ephemerally: `No`
5. `Purchase history`
   - collected: `Yes`
   - shared: `No`
   - required: `No`
   - purposes:
     - `App functionality`
   - processed ephemerally: `No`

## Owner Decisions

Publisher decisions confirmed for the current release:

1. `child-directed / Families-targeted`
   - `No`
2. `deletion request mechanism`
   - `No`

This draft can be used as the recommended Data safety form input for the current release.

## Official References

- Play Console Help: https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
- Android Developers guide: https://developer.android.com/privacy-and-security/declare-data-use
- Google AdMob disclosure guide: https://developers.google.com/admob/android/privacy/play-data-disclosure
