# AdMob Console

코드는 거의 준비되어 있고, 실제 남은 핵심 블로커는 AdMob 콘솔 설정입니다.

## 꼭 답해야 하는 항목

- 현재 App ID를 그대로 유지할지 여부
  - 현재 값: `ca-app-pub-4402708884038037~3332300646`
- 광고 노출 국가/정책 대상
- 아동 대상 여부
- 개인정보 메시지 국가 범위
- UMP Privacy & messaging 문구/옵션 구성
- 실제 테스트 디바이스 목록 확보 여부

## 현재 결정값

- 광고는 포함 앱으로 출시
- Android에서 다음 포맷을 사용
  - rewarded
  - interstitial
  - banner
  - native

## 현재 코드에 연결된 Android 광고 unit

- `app_open_launch`
- `banner_meta_menu`
- `interstitial_stage_break`
- `native_offer_card`
- `rewarded_continue`
- `rewarded_daily_bonus`
- `rewarded_extra_moves`
- `rewarded_hint`
- `rewarded_interstitial_transition`

세부 ID는 [admob-setup.md](/D:/dev/game302/admob-setup.md)에 정리돼 있습니다.

## 현재 남은 핵심 외부 블로커

- AdMob Privacy & messaging 설정이 완전히 끝나지 않으면 UMP가 `Publisher misconfiguration` 으로 실패할 수 있음
- 실제 테스트 기기에서 9개 placement를 다시 검증해야 함

## 코드 반영 위치

- App ID: [strings.xml](/D:/dev/game302/android/app/src/main/res/values/strings.xml)
- Android manifest meta-data: [AndroidManifest.xml](/D:/dev/game302/android/app/src/main/AndroidManifest.xml)
- 웹/Android 광고 런타임: [AdManager.ts](/D:/dev/game302/src/game/AdManager.ts)

## 콘솔에서 끝나면 바로 할 일

1. clean emulator 재검증
2. 실기기 test ad 검증
3. release candidate 빌드
