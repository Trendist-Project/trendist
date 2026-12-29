# STATUS
최종 갱신: 2026-12-29

지금 상태만 적는다. 끝난 일은 git log, 이유는 decisions.md. 자세한 쟁점은 `back/docs/3-operations.md` 16절.

## 결정할 일
- 트렌드 시티를 운영에서 켤지와 시점(`city_enabled`), 밸런스 수치: `back/docs/1-planning.md` 4.46
- `guides`·`guide_categories` 테이블 삭제: 서버가 더 쓰지 않는다. 마이그레이션과 운영 백업이 필요
- 공격 증폭·피해 감소 버프를 다시 쓸 때의 남은 시간과 배율 계산 순서: 1-planning 4.33
- 일본·인도 서버의 외부 트렌드 소스
- 구글 트렌드 RSS의 상업적 이용 가능 여부(키워드 페이지에 광고를 붙이기 전), 글로벌 이용자 쿠키 동의
- 운영 `ddl-auto`를 `validate`로 올릴지(운영 DB 스키마가 엔티티와 같은지 먼저 확인)

## 진행 중
- (없음)

## 다음 할 일
- 이용약관·개인정보처리방침 페이지 만들기
- 운영 DB 정기 백업과 복구 연습
- 관리자 [설정]에서 운영 값 확인: 코드 기본값이 바뀌어도 이미 저장된 운영 값은 그대로다(`bot_cap_ratio`, `safe_zone_density`, `city_police_shift_seconds`, `city_downtown_view_percent`, `bot_players`)
- GLOBAL: 공유·채팅 날짜 경계가 KST, 자랑하기 카드에 나라가 안 담김
