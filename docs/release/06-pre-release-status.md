# Pre-Release Status

## 완료된 개발 항목

- 플레이 가능한 메인 루프
- stage `1`~`25`
- 저장/해금/최고 기록
- coins / hints / keepsakes / daily reward
- 상점 단품과 번들 팩
- 오디오 토글 및 루프
- Android AdMob 연동 코드
- 광고 QA 디버그 훅
- 첫 실행 도움말 + 메뉴 Help 오버레이
- 개인정보처리방침 게시용 Markdown 초안
- `render_game_to_text`, `advanceTime`, 광고/오디오 debug hooks

## 로컬 확인 완료

- `npm run build` 통과
- 번들 분할 적용 확인
- 메인 JS 청크 축소 확인

## 이 환경에서 새로 확인하지 못한 것

- Playwright 기반 브라우저 자동화 재실행
  - 이유: 현재 실행 환경에서 Chromium spawn 제한(`spawn EPERM`)
- 실기기 광고 재검증
  - 이유: 외부 디바이스/콘솔 작업 필요

## 현재 판단

- 코드 상태: 프리릴리즈 수준까지 완료
- 남은 일: 외부 콘솔/정책/스토어/실기기 검증

## 다음 실행 명령

- 개발 서버: `npm run dev`
- 프로덕션 빌드: `npm run build`
- Android 동기화: `npm run android:sync`
- Android 디버그 APK: `android\\gradlew.bat assembleDebug`
