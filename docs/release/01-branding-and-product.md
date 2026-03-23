# Branding And Product

출시 전에 사용자가 최종 확정해야 하는 브랜드/상품 정의입니다.

## 꼭 답해야 하는 항목

- 개인정보처리방침 공개 URL
  - 권장: GitHub Pages로 [docs/privacy-policy.html](/D:/dev/game302/docs/privacy-policy.html) 경로를 공개한 URL
- 스토어에서 실제로 노출할 개발자명 또는 스튜디오명

## 이미 확정한 기본값

- 최종 앱 이름: `Layer Sweep`
- 최종 패키지명: `com.layersweep.game`
- 개발자 표시명: `AppStudioOn`
- 출시 국가: `대한민국 포함 전 세계`
- 지원 언어(스토어/운영 기준): `한국어, 영어`
- 지원 이메일: `young02hwi@gmail.com`
- 광고 포함 여부: `포함`
- 출시 방식: `단계적 출시`
- 배포 트랙: `프로덕션`
- 마케팅용 한 줄 포지션 문구:
  - `Layer-based organizing puzzle with satisfying reveals, clean clears, and optional rewarded boosts.`

## 있으면 좋은 항목

- 앱 아이콘 최종안
- Play 스토어 피처 그래픽 최종안
- 스크린샷용 캡션 톤
- 향후 시즌/업데이트 네이밍 규칙

## 현재 코드 기본값 반영 위치

- 앱 이름: [capacitor.config.ts](/D:/dev/game302/capacitor.config.ts), [strings.xml](/D:/dev/game302/android/app/src/main/res/values/strings.xml)
- 패키지명: [capacitor.config.ts](/D:/dev/game302/capacitor.config.ts), [build.gradle](/D:/dev/game302/android/app/build.gradle), [strings.xml](/D:/dev/game302/android/app/src/main/res/values/strings.xml)

## 추천 결정 순서

1. GitHub 정책 URL 확정
2. 개발자명 또는 스튜디오명 확정
3. 스토어용 그래픽 자산 확정
