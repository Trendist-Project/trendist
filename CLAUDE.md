# trendist

트렌드 키워드를 모아 내 원을 키우는 실시간 멀티플레이 아레나 게임(모노레포).

## 작업 모드
- 개인 프로젝트: main 직접 작업 (personal)

## 구조
- `front/` : React + Vite. 입구 3개 — 게임 `/`, 가이드 `/guide/`, 관리자 `/admin/`. 실행 `npm run dev`(8080)
- `back/` : Spring Boot 4(Java 25, Gradle). REST·WebSocket 게임 서버·배치. 실행 `./gradlew bootRun`(8081, dev 프로필, 개발 DB는 원격 MySQL)
- `back/docs/` : 1-planning(기획) · 2-tech(기술) · 3-operations(운영) · 4-schema.sql · plans/. 코드가 진실이고 문서는 그에 맞춘다
- `docs/` : 아래 "문서", 설계안은 plans/
- `.github/workflows/` : front.yml · back.yml (main push 시 바뀐 폴더만 배포)

## 로컬 실행
- 백엔드: `cd back && ./gradlew bootRun` (8081, DB 주소·계정은 `back/src/main/resources/application.env`, git 제외)
- 프론트: `cd front && npm run dev` (8080, `/api`·`/ws`를 백엔드로 프록시). 브라우저는 http://localhost:8080 하나로 접속

## 테스트·검증 명령 (완료 조건)
- 백엔드: `cd back && ./gradlew test`
- 프론트: `cd front && npm run build` (타입 검사 + 빌드)

## 이 프로젝트의 고위험 영역 (항상 사람 확인)
- DB 마이그레이션(`back/src/main/resources/db/migration`, Flyway, 운영은 배포 전 백업 필수)와 테이블 삭제(`guides`·`guide_categories` 삭제 예정)
- 배포 워크플로(`.github/workflows`)와 시크릿(`ENV_FILE`, `TRENDIST_JWT_SECRET`)
- 인증·JWT·리프레시 토큰, 관리자 권한(`/api/admin/**`)
- 게임 밸런스 설정(`SettingKeys`)과 점수식(운영 중인 모든 플레이어에게 영향)

## 문서
- 관리 문서는 넷: 이 파일, `docs/STATUS.md`(지금 상태, 덮어쓰기), `docs/decisions.md`(왜 그렇게 정했는지), `docs/server.md`(서버·배포)
- 작업이 끝나면 Claude가 직접 갱신한다. 작업 일지는 쓰지 않고 변경 이력은 git log에 맡긴다. `docs/archive/`는 지난 기록
- 기능을 바꾸면 같은 작업에서 `back/docs/`의 해당 절을 고친다. 구현하지 않은 것은 1-planning 5.1 "만들지 않은 것"에만 적는다
- **이 저장소는 공개다.** 서버 약점, 어뷰징 우회법, 비밀값은 어떤 문서에도 적지 않는다
