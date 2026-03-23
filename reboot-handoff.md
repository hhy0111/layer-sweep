# Reboot Handoff

## 현재 상태

- 프로젝트는 TypeScript + Vite + PixiJS 기반의 레이어 정리 퍼즐 게임이다.
- 현재 플레이 가능한 스테이지는 20개다.
- 이미지 자산과 사운드 자산은 이미 연결되어 있다.
- 게임은 브라우저에서 플레이 가능하며, 메뉴 -> 스테이지 진입 -> 플레이 -> 결과 -> 다음 스테이지/메뉴 복귀 흐름이 동작한다.
- 진행 저장은 localStorage 기반이다.

## 구현 완료 범위

- 스테이지 1~20 구현 완료.
- 스테이지 선택 메뉴와 5개씩 페이지네이션 구현 완료.
- 기본 퍼즐 규칙 구현 완료.
- 지원 기믹: hidden reveal, locked object, linked pair, obstacle, collectible.
- 결과 화면, retry, next, continue 흐름 구현 완료.
- 오디오 토글과 사용자 첫 입력 후 BGM 활성화 흐름 구현 완료.
- 저장 데이터 구현 완료: 해금 스테이지, 클리어 기록, 스테이지별 최고 코인, 스테이지별 최고 moves left.
- 메타 1차 구현 완료: 총 코인 bank, 힌트 재고, keepsake 수집, 일일 보상 streak.
- 메타 2차 구현 완료: 코인 상점, 저장형 `+2 moves` charge, 저장형 continue charge.
- 디버그 훅 구현 완료: render_game_to_text, render_audio_debug, advanceTime.

## 메타 시스템 상세

- 진행 저장 키: `layer-sweep-progress-v1`
- 오디오 저장 키: `layer-sweep-audio-enabled-v1`
- 진행 데이터 버전: `3`
- 일일 보상은 7일 테이블로 구성되어 있다.
- 힌트는 저장 재고를 먼저 사용하고, 없으면 광고 시뮬레이션으로 1회 지급 후 즉시 소비한다.
- 저장형 `+2 moves` 와 continue 도 광고 fallback 전에 먼저 사용한다.
- 메뉴 `Shop` 오버레이에서 banked coins 로 `Hint +1`(25), `+2 Moves`(35), `Continue`(50)를 구매할 수 있다.
- collectible 제거 시 처음 획득한 object id는 keepsake 컬렉션에 영구 저장된다.
- 스테이지 클리어 시 해당 런에서 획득한 코인이 totalCoins bank에 누적된다.

## 주요 파일

- 앱 부트스트랩: `src/game/GameApp.ts`
- 전체 게임 흐름: `src/game/GameManager.ts`
- 진행 저장: `src/game/ProgressManager.ts`
- 보드 판정: `src/game/LayerBoardManager.ts`
- UI: `src/game/UIManager.ts`
- 타입 정의: `src/game/core/types.ts`
- 스테이지 목록: `src/game/data/stageManifest.ts`
- 오디오 매핑: `src/game/data/audioManifest.ts`
- 이미지 매핑: `src/game/data/assetManifest.ts`
- 메타 검증 스크립트: `scripts/verify_meta_flow.mjs`
- stage 11~15 배치 검증 스크립트: `scripts/verify_stage_batch_11_15.mjs`
- stage 16~20 배치 검증 스크립트: `scripts/verify_stage_batch_16_20.mjs`
- 상점/저장형 부스터 검증 스크립트: `scripts/verify_shop_flow.mjs`
- Android AdMob 준비 문서: `admob-setup.md`
- 세부 작업 로그: `progress.md`

## 현재 스테이지 목록

- stage-001 Counter Warmup
- stage-002 Pantry Latch
- stage-003 Desk Tangle
- stage-004 Supply Drawer
- stage-005 Rinse Rack
- stage-006 Packing Pair
- stage-007 Tea Stack
- stage-008 Divider Draft
- stage-009 Pocket Sort
- stage-010 Final Shelf
- stage-011 Drying Relay
- stage-012 Divider Bundle
- stage-013 Tea Cascade
- stage-014 Travel Pocket
- stage-015 Grand Tidy
- stage-016 Latch Circuit
- stage-017 Rinse Archive
- stage-018 Divider Parcel
- stage-019 Tea Vault
- stage-020 Grand Circuit

## 자산 상태

- `image/`에 있던 생성 이미지는 전처리 후 게임에 연결되어 있다.
- 대부분의 생성 PNG는 원본 투명이 아니라서 배경 제거 후 `public/assets/imported/` 계열로 반영했다.
- `sound/`에 있던 음악 파일도 게임에 연결되어 있다.
- 현재 메뉴 BGM, 플레이 BGM, 위기 BGM, clear/fail/continue cue가 동작한다.

## 검증 완료 항목

- `npx tsc --noEmit` 통과.
- `npm run build` 통과.
- 공식 Playwright 클라이언트로 stage 1 회귀 검증 완료.
- stage 6~10 확장 이후 전체 흐름 검증 완료.
- stage 11~15 확장 이후 전체 흐름 검증 완료.
- stage 16~20 확장 이후 전체 흐름 검증 완료.
- 메타 저장 흐름 자동 검증 완료.
- 상점/저장형 부스터 흐름 자동 검증 완료.
- 메뉴에서 Audio 버튼이 제목을 가리던 문제 수정 후 재검증 완료.

## 주요 검증 산출물

- stage 1 메타 회귀: `output/web-game/stage1-clear-meta-regression-3/`
- stage 1 최신 회귀: `output/web-game/stage1-clear-stage15-regression-3/`
- stage 1 stage-20 이후 회귀: `output/web-game/stage1-clear-stage20-regression-2/`
- stage 1 상점 pass 이후 회귀: `output/web-game/stage1-clear-shop-regression/`
- 메타 저장 검증: `output/web-game/meta-flow-3/`
- stage 6~10 배치 검증: `output/web-game/stage6-10-batch/`
- stage 11~15 배치 검증: `output/web-game/stage11-15-batch-4/`
- stage 16~20 배치 검증: `output/web-game/stage16-20-batch/`
- 상점/저장형 부스터 검증: `output/web-game/shop-flow/`
- 수동 진행 체크: `output/manual-progress-check/`

## 메타 검증에서 확인한 사실

- 일일 보상 수령 후 bank가 증가한다.
- 힌트 1회 사용 후 hintCharges가 감소하고 저장된다.
- stage 5에서 leaf keepsake 수집 후 collectionCount가 증가하고 저장된다.
- 새로고침 후 bank, hints, keepsakes, daily reward 상태가 유지된다.
- 예시 검증 기준으로 bank는 20에서 stage 1 클리어 후 30으로 증가하는 것이 확인됐다.
- 상점 검증 기준으로 hint / `+2 moves` / continue 구매 후 새로고침해도 inventory가 유지된다.
- stage 16에서 저장형 `+2 moves` 를 먼저 소모하고, fail 시 저장형 continue 를 먼저 소모하는 흐름이 확인됐다.
- shop-flow 검증 기준으로 bank는 120 -> 10(구매 후) -> 40(stage 16 clear 후)로 변하는 것이 확인됐다.

## 실행 방법

- 개발 서버: `npm run dev`
- 프로덕션 빌드: `npm run build`
- 브라우저 디버그 텍스트: `window.render_game_to_text()`
- 오디오 디버그 텍스트: `window.render_audio_debug()`
- 시간 전진 훅: `window.advanceTime(ms)`

## 주의 사항

- 이 작업 디렉터리는 git 저장소가 아니다.
- 현재 빌드는 성공하지만 Vite chunk size warning이 남아 있다.
- 원인은 오디오 파일 크기와 메인 JS 번들 크기다.
- Android 광고는 이제 실제 SDK 연동까지 들어가 있다.
- Android에서 `@capacitor-community/admob` + 커스텀 `LayerSweepAdsPlugin` 조합으로 9개 placement가 모두 코드 연결돼 있다.
- 웹 브라우저에서는 기존 시뮬레이션 광고 흐름을 계속 사용한다.
- Android App ID와 ad unit ID, 현재 상태는 `admob-setup.md`에 정리돼 있다.
- `android/local.properties`는 이 머신의 SDK 경로 `C:\Users\hhy01\AppData\Local\Android\Sdk`를 가리키도록 추가해 두었다.
- UMP 동의 플로우는 코드에 들어가 있고 메뉴 `Privacy` 버튼으로 개인정보 옵션 폼을 다시 열 수 있다.
- Android 디버그 훅:
  - `window.render_ad_debug()`
  - `window.show_ad_privacy_options()`
  - `window.reset_admob_consent()`
  - `window.set_admob_debug_config({ testing, testDevices, debugGeography, underAgeOfConsent })`
- Android 에뮬레이터 검증에서 번들 자산 경로 이슈를 수정했다.
  - 원인은 Vite 출력이 `/assets/...` 절대 경로를 써서 Capacitor WebView가 JS/CSS를 못 읽던 것이었다.
  - `vite.config.mjs` 에 `base: './'` 를 넣어 해결했다.
  - 현재 에뮬레이터에서는 메뉴까지 정상 렌더링된다.
- 현재 Android 광고의 실제 남은 blocker는 코드가 아니라 UMP publisher 설정이다.
  - `AdMob.requestConsentInfo()` 가 `Publisher misconfiguration` 을 반환한다.
  - 로그 메시지는 App ID는 맞지만 AdMob Privacy & messaging form 구성이 없거나 publisher account config 를 읽지 못한다고 나온다.
  - 이 상태에서는 광고가 비활성화되고 메뉴 하단에 consent-failed fallback만 보인다.
- Android native validator 경고는 해결했다.
  - 원래 메뉴 native test ad 에서 `Advertiser assets outside native ad view` 경고가 떴다.
  - `android/app/src/main/res/layout/native_offer_card.xml` 을 더 작은 슬롯에 맞게 압축했다.
  - `LayerSweepAdsPlugin.java` 에서 native host clipping 을 켰다.
  - 이후 에뮬레이터/WebView DevTools 기준 native validator 는 `violations=[]` 로 바뀌었고, 인앱 팝업도 `No implementation issues found` 를 표시한다.
- placement 직접 호출 훅을 추가했다.
  - WebView 콘솔에서 `window.run_ad_placement_test('rewarded_hint')` 같은 형태로 각 fullscreen placement 를 직접 호출할 수 있다.
  - 현재 지원값: `app_open_launch`, `rewarded_hint`, `rewarded_continue`, `rewarded_extra_moves`, `rewarded_daily_bonus`, `interstitial_stage_break`, `rewarded_interstitial_transition`
- 광고 lifecycle 추적을 강화했다.
  - `window.render_ad_debug()` 결과에 `recentEvents` 가 포함된다.
  - Android AdMob listener 를 걸어 `loaded`, `failed_to_load`, `showed`, `dismissed`, `rewarded`, `failed_to_show` 를 최근 이벤트 버퍼에 남긴다.
- Android 테스트 모드 메뉴에 `Ads QA` 버튼을 추가했다.
  - `admob_testing=1` 일 때만 보인다.
  - QA 패널에서 각 placement 를 실제 인앱 버튼 탭으로 실행한다.
  - 목적은 DevTools 직접 호출에서 보이던 rewarded foreground false-negative 를 줄이는 것이다.
- cold start ANR 완화용으로 Android 부팅 경로를 바꿨다.
  - `GameManager.init()` 가 광고 세션 준비를 기다리지 않고 먼저 메뉴를 렌더한다.
  - ad session prep 과 `app_open_launch` 는 background boot pass 로 이동했다.
- 에뮬레이터 자체는 여전히 느리다.
  - cold start 에서는 `MainActivity` 가 표시되기까지 45초 이상 걸릴 수 있다.
  - 이 머신의 에뮬레이터에서는 가끔 Android ANR 팝업이 먼저 뜨지만, warm start 로 다시 띄우면 메뉴와 광고 검증은 진행 가능하다.
- 2026-03-21 에뮬레이터 + WebView DevTools 기준 최신 확인 상태:
  - `app_open_launch`: `show_requested` 후 `not_shown: timeout`
  - `banner_meta_menu`: `loaded`, `impression` 확인. 다만 가끔 `Unable to resolve host "googleads.g.doubleclick.net"` 로 실패하기도 한다.
  - `native_offer_card`: `shown: loaded` 확인, validator clean 유지
  - `interstitial_stage_break`: `prepare_requested -> prepare_resolved -> loaded -> show_requested -> showed` 확인
  - `rewarded_hint`: `prepare_requested -> prepare_resolved -> loaded` 후 `failed_to_show code=3` (`app is not in foreground`)
  - `rewarded_interstitial_transition`: 이번 세션에서는 확정 로그를 못 잡았다
- `Ads QA` 패널 추가 뒤 후속 에뮬레이터 시도 결과:
  - 새 APK 빌드와 재설치는 끝냈다.
  - 하지만 Android `System UI isn't responding` 같은 시스템 다이얼로그가 앞을 막아서 QA 패널 탭 자동화가 깨졌다.
  - 지금 남은 blocker 는 앱 코드보다 에뮬레이터 세션 안정성이다.
- 추가 Android QA 보강도 반영했다.
  - Android debug/emulator 빌드는 기본적으로 `admob_testing=1` 을 자동 활성화한다.
  - `admob_testing_force_off=1` 이면 이 자동 활성화는 꺼진다.
  - demo ad fallback 은 이제 `Publisher misconfiguration` 뿐 아니라 emulator consent refresh 실패 전체에서 동작한다.
  - `LayerSweepAdsPlugin` 은 `getEnvironment()` 와 `consumePendingAutomationPlacement()` 를 제공한다.
  - `GameApp` 은 pending automation placement 를 polling 하므로 cold start adb intent 로 placement 를 주입할 수 있다.
- adb 자동화 경로 최신 확인 상태:
  - `adb shell am start -W -n com.layersweep.game/.MainActivity --es adPlacementTest rewarded_continue`
  - cold-start logcat 에서 `pending automation placement rewarded_continue` 확인
  - 같은 cold-start logcat 에서 `rewarded_continue` 의 `prepare_requested` 확인
  - 다만 이 AVD 는 여전히 unrelated app resume / ANR 로 세션이 오염돼서 full rewarded `showed` 확인은 아직 불안정하다
- 이후 깨끗한 Fold AVD 로 재검증했다.
  - `Pixel_Fold_API_35` 를 `-wipe-data` 로 띄운 `emulator-5556` 세션 사용
  - `rewarded_continue`, `rewarded_hint`, `rewarded_daily_bonus`, `rewarded_interstitial_transition` 는 `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved` 확인
  - `rewarded_extra_moves` 는 `prepare_requested -> prepare_resolved -> show_requested -> showed -> rewarded -> show_resolved` 확인
  - 같은 세션에서 `banner_meta_menu` 는 `loaded`, `impression`, `native_offer_card` 는 `shown: loaded` 확인
  - 남은 핵심 gap 은 emulator instability 가 아니라 AdMob 콘솔의 Privacy & messaging / UMP 설정이다
  - 추가로 `adb shell am start -W -n com.layersweep.game/.MainActivity --es adPlacementTest app_open_launch` 로 app-open 경로도 따로 검증했다.
  - clean Fold AVD logcat 기준 `pending automation placement app_open_launch -> consent.request_failed Publisher misconfiguration -> app_open.show_requested -> app_open.not_shown timeout` 확인
  - 즉 `app_open_launch` 는 코드 연결은 완료됐고 현재 emulator 에서는 `LayerSweepAdsPlugin.showAppOpen()` 의 4초 타임아웃으로 settle 된다.
  - 이후 `AdManager.showAppOpenLaunch()` 를 launch 1회 시도 기준으로 잠가서, boot pass 와 adb automation 이 겹쳐도 `app_open.show_requested` 가 한 세션에 두 번 찍히지 않게 수정했다.
  - 재빌드/재설치 후 emulator logcat 에서 `app_open.show_requested` 1회 + `app_open.not_shown timeout` 으로 재확인했다.
  - 추가로 UMP session result 도 세션 단위로 캐시하도록 바꿨다. 이제 emulator 에서 `Publisher misconfiguration` 이 나도 같은 앱 세션 안에서는 `requestConsentInfo()` 를 반복 호출하지 않는다.
  - 재빌드/재설치 후 `app_open_launch` 부팅 자동화 로그 기준 `consent.request_failed=1`, `app_open.show_requested=1`, `app_open.not_shown=1` 로 정리됐다.

## 다음 우선순위

1. 저장만 된 WIP pass부터 검증:
   - `npm run build`
   - `scripts/verify_stage_batch_21_25.mjs`
   - `scripts/verify_shop_bundle_flow.mjs`
   - `scripts/verify_shop_flow.mjs`
   - 공식 Playwright stage-1 회귀
2. 검증이 통과하면 stage 1~25 / 확장 shop / chunk split 상태로 문서를 승격.
3. 튜토리얼/온보딩 추가.
4. AdMob Privacy & messaging 폼 구성 완료 후 clean emulator 에서 UMP 다시 확인.
5. AdMob Privacy & messaging 설정 완료 후 `app_open_launch` real-app-id 경로 재확인.
6. 실제 테스트 디바이스 ID 수집 후 9개 광고 실기기 검증.

## 저장된 WIP 변경사항

- 아직 검증 완료로 간주하면 안 되는 저장 상태:
  - `src/game/data/stageManifest.ts` 에 `stage-021` ~ `stage-025` 가 추가돼 있고 `public/stages/` 에 5개 JSON이 들어가 있다.
  - `scripts/verify_stage_batch_21_25.mjs` 가 추가돼 있다.
  - 상점에 `Focus Pack`(55c = hint + moves boost) 과 `Recovery Pack`(70c = hint + continue) 이 추가돼 있다.
  - 이 묶음 상품은 `src/game/ProgressManager.ts`, `src/game/GameManager.ts`, `src/game/UIManager.ts` 에 연결돼 있다.
  - `scripts/verify_shop_bundle_flow.mjs` 가 추가돼 있다.
  - `vite.config.mjs` 에 Rollup `manualChunks` 설정이 들어가 `pixi` 와 `capacitor/admob` 를 별도 chunk 로 나누도록 바뀌었다.
- 검증 상태:
  - 이 pass의 `npm run build` 는 시작됐지만 사용자가 중간에 끊어서 완료/실패가 확정되지 않았다.
  - stage 21~25 자동 플레이 검증은 아직 돌리지 않았다.
  - pack shop 자동 검증도 아직 돌리지 않았다.
  - 따라서 현재 문서의 “검증 완료 항목”은 아직 stage 20 / 기존 shop pass 기준으로 보는 것이 맞다.

## 재부팅 후 바로 이어서 할 일

- `reboot-handoff.md`와 `progress.md`를 먼저 읽는다.
- Android 광고 작업을 이어갈 경우 `admob-setup.md`를 함께 읽는다.
- `npm run dev`로 서버를 띄운다.
- Android 확인이 필요하면 `npm run android:sync` 후 `android\gradlew.bat assembleDebug`를 먼저 돌린다.
- 생성된 APK는 `android\app\build\outputs\apk\debug\app-debug.apk`에 있다.
- 테스트 광고 강제 확인이 필요하면 WebView 콘솔에서 `window.set_admob_debug_config(...)` 로 test mode와 UMP debug geography를 넣고 앱을 재로드한다.
- WebView DevTools 로 붙을 수 있으면 `window.render_ad_debug()` 의 `recentEvents` 를 먼저 본다. native/logcat 브레이크포인트 없이도 최근 광고 상태를 읽을 수 있다.
- 에뮬레이터에서 메뉴만 흰 화면으로 뜨면 먼저 `vite.config.mjs` 의 `base: './'` 유지 여부를 확인한다.
- 광고가 안 뜨고 메뉴 하단에 consent 실패 문구가 보이면 코드 문제가 아니라 AdMob 콘솔의 Privacy & messaging 설정부터 확인한다.
- rewarded 계열이 `The ad can not be shown when app is not in foreground` 로 실패하면, DevTools 부착 상태나 emulator focus 상태를 먼저 의심한다.
- DevTools 없이 보려면 메뉴의 `Ads QA` 버튼을 쓴다. 단, 이 에뮬레이터는 가끔 시스템 다이얼로그가 먼저 떠서 탭을 가로막는다.
- 메뉴 native ad 쪽이 다시 validator 경고를 띄우면 WebView DevTools `http://127.0.0.1:9224/json` 같은 엔드포인트에서 validator page 의 `violations=` 값을 먼저 확인한다.
- 필요하면 `scripts/verify_meta_flow.mjs`로 메타 저장 흐름부터 다시 검증한다.
- 필요하면 `scripts/verify_stage_batch_11_15.mjs`로 신규 후반 스테이지 흐름을 다시 검증한다.
- 필요하면 `scripts/verify_stage_batch_16_20.mjs`로 최신 후반 스테이지 흐름을 다시 검증한다.
- 새 late-game 확장 검증은 `scripts/verify_stage_batch_21_25.mjs`를 사용한다.
- 필요하면 `scripts/verify_shop_flow.mjs`로 상점 구매, 저장형 boost 소비, saved continue 흐름을 다시 검증한다.
- 새 bundle sink 검증은 `scripts/verify_shop_bundle_flow.mjs`를 사용한다.
- 웹 브라우저 메뉴에서 비활성 `Android Only` 버튼이 헤더를 가리면 `src/game/UIManager.ts`에서 web/simulated-ad 경로의 privacy 버튼 숨김 로직이 유지되는지 확인한다.
- `vite.config.mjs` 의 `manualChunks` 변경 후에는 build output chunk 이름/크기도 같이 확인한다.
- 다음 구현 시작점은 우선 이 WIP pass 검증 완료이고, 그 다음은 Android 광고 재검증이나 추가 메타 확장이다.

## 2026-03-23 release readiness update

- 코드 기준 현재 게임 상태는 `stage-025` / 상점 번들 / chunk split / 첫 실행 온보딩까지 반영된 pre-release 수준이다.
- 새로 추가된 release docs는 `docs/release/` 아래에 정리돼 있다.
  - `README.md`
  - `01-branding-and-product.md`
  - `02-legal-and-policy.md`
  - `03-store-listing.md`
  - `04-admob-console.md`
  - `05-release-ops-and-qa.md`
  - `06-pre-release-status.md`
- 새 UI 기능:
  - 메뉴 `Help` 버튼
  - fresh save 전용 first-run 도움말 오버레이
  - 도움말에서 stage 1 바로 시작 가능
  - 도움말 본 적 여부는 `layer-sweep-help-seen-v1` 로 저장
- debug/state follow-up:
  - `render_game_to_text()` 에 `helpPanelVisible`, `firstRunHelpVisible` 가 추가됐다.
  - debug overlay 에 help 상태가 표시된다.
- 재검증 상태:
  - `npm run build` 통과
  - chunk split 유지 확인
  - 이 Codex shell 에서는 Chromium launch 가 `spawn EPERM` 으로 막혀 Playwright 기반 재검증은 새로 못 돌렸다.
- 지금 시점 기준 남은 일은 코드보다 외부 출시 작업이 중심이다:
  - 브랜드/스토어 문안 확정
  - 개인정보처리방침/지원 이메일/데이터 세이프티 답변
  - AdMob Privacy & messaging 콘솔 완료
  - 서명 키스토어와 release 빌드
  - 실제 기기 QA
