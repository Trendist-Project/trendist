# trendist front

React + Vite 프런트엔드.

| 입구 | 주소 | 내용 |
|---|---|---|
| `index.html` | `/` | 게임 |
| `guide/index.html` | `/guide/` | 가이드·FAQ(글은 `src/guide/data/ko.json`·`en.json`) |
| `admin/index.html` | `/admin/` | 관리자 |

```bash
npm run dev          # http://localhost:8080 (백엔드 8081로 /api·/ws 프록시)
npm run typecheck    # 타입 검사
npm run build        # 타입 검사 + 빌드(dist/)
```

문구는 `src/i18n/ko/`·`src/i18n/en/`에 영역별로 둔다(영어에 없으면 한국어로 대체). 마케팅 자료는 [marketing/README.md](marketing/README.md).
