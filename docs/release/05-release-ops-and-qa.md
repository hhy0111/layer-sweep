# Release Ops And QA

출시 직전 사용자 쪽에서 답하거나 준비해야 하는 운영 항목입니다.

## 꼭 답해야 하는 항목

- 릴리즈 서명 키스토어를 새로 만들지, 기존 것을 사용할지
- 첫 출시 버전 코드/버전명
  - 현재 기본값: `versionCode 1`, `versionName "1.0"`
- 내부 테스트에 사용할 실제 Android 기기 목록
- 크래시/문의 대응용 이메일
  - 현재 기본값: `young02hwi@gmail.com`

## 이미 확정한 운영값

- 출시 방식: `단계적 출시`
- 배포 트랙: `프로덕션`

## 사전 체크 리스트

- 실제 기기에서 첫 실행
- 첫 실행 도움말 표시 확인
- stage 1 클리어
- daily reward
- hint / saved +2 moves / continue
- rewarded / interstitial / banner / native ad
- 앱 백그라운드 -> 복귀
- 오프라인/느린 네트워크
- 새 설치 / 업데이트 설치 / 기존 저장 유지

## 현재 코드 기본값 반영 위치

- 버전: [build.gradle](/D:/dev/game302/android/app/build.gradle)
- 앱명/패키지명: [capacitor.config.ts](/D:/dev/game302/capacitor.config.ts)

## 추천 운영 순서

1. 키스토어 생성
2. versionCode / versionName 확정
3. 실기기 QA
4. 내부 테스트 배포
5. 광고/정책 최종 확인
