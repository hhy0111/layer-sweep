# Legal And Policy

코드가 아니라 문안/정책/콘솔 입력으로 마무리해야 하는 항목입니다.

## 꼭 답해야 하는 항목

- 개인정보처리방침 공개 URL
- 아동 대상 여부 최종 확정
- 광고 SDK 사용 고지 방식
- 수집 데이터 항목 정의
  - 현재 코드 기준 추정 항목:
  - 로컬 저장 진행 데이터
  - AdMob/UMP 관련 광고 및 동의 정보
- 타깃 국가/지역
- 지원 연락처 이메일
  - 현재 기본값: `young02hwi@gmail.com`

## 스토어 설문에서 보통 같이 답해야 하는 것

- 광고 포함 여부
- 사용자 데이터 수집/공유 여부
- 데이터 삭제 요청 처리 경로
- 계정 생성 여부
  - 현재 앱은 자체 계정 생성 기능 없음
- 로그인 기능 여부
  - 현재 앱은 로그인 기능 없음

## 현재 코드 기준 사실

- 저장은 로컬 `localStorage` 기반
- 서버 계정 시스템 없음
- 인앱 구매 없음
- 광고는 AdMob 중심이며 포함 앱으로 출시 예정
- UMP 동의 플로우 코드 포함
- 개인정보처리방침 HTML 초안은 [privacy-policy.html](/D:/dev/game302/docs/release/privacy-policy.html)에 생성됨
- GitHub Pages 공개용 짧은 경로는 [docs/privacy-policy.html](/D:/dev/game302/docs/privacy-policy.html)

## 이 문서 작성 후 해야 할 일

1. 정책 URL 확정
2. Play Console 데이터 보안 설문 작성
3. AdMob Privacy & messaging 설정과 문구 연결
