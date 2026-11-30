# trendist

트렌드 키워드를 모아 내 원을 키우는 실시간 멀티플레이 아레나 게임.

| 폴더 | 내용 | 배포 워크플로 |
|---|---|---|
| `front/` | React + Vite 프런트엔드(게임 `/`, 가이드 `/guide/`, 관리자 `/admin/`) | `.github/workflows/front.yml` |
| `back/` | Spring Boot 백엔드(REST·WebSocket 게임 서버·배치) | `.github/workflows/back.yml` |
| `back/docs/` | 기획·기술·운영·스키마 문서(코드가 진실, 구현하지 않은 것은 1-planning 5.1) | |

main에 push하면 바뀐 폴더의 워크플로만 실행된다.

## 로컬 실행

브라우저는 **http://localhost:8080** 하나로 접속한다(Vite가 `/api`·`/ws`를 백엔드로 넘긴다).

```bash
cd back  && ./gradlew bootRun      # 백엔드(dev 프로필, 8081). DB 주소·계정은 back/src/main/resources/application.env
cd front && npm run dev            # 프런트(8080)
```

## 검증

```bash
cd back  && ./gradlew test         # 백엔드 테스트
cd front && npm run build          # 타입 검사 + 빌드
```

자세한 환경 변수·코딩 규칙은 [back/README.md](back/README.md), 문서 목록은 [back/docs/README.md](back/docs/README.md).
