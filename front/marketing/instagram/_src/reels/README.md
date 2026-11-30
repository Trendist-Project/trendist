# 릴스 제작 양식 (2026-12 개편)

영상은 `front/marketing/instagram/reels/게시일-제목.mp4`로 만들어지고 **git에 올리지 않는다**(`front/.gitignore`). 소스(이 폴더)만 올린다. 참고용 `reels/example.mp4`(02 거북이 성장)만 올라가 있다.

## 한 편의 구성(15초, 1080×1920, 30fps, 효과음+공통 BGM)
2026-12 트렌드 조사(시청 지속·완주, 공유·저장, 첫 1~3초 훅, 짧을수록 유리, 화면 글자와 캡션의 키워드, 다시 보게 하는 반복)를 반영해 기존 18.6초 구성을 다음으로 바꿨다.

| 시간 | 구성 | 이유 |
|---|---|---|
| 0 ~ 1.6초 | **훅**: 화면 한가운데 큰 한 문장(구체적인 상황·문제, 예: "여럿에게 둘러싸였다!") + 이모지. 페이드 없이 톡 튀어나온다 | 첫 3초 이탈 방지 |
| 1.6 ~ 11초 | **본문**: 3박자(스킬·규칙 3개 또는 3단계). 박자마다 시연 + 큰 자막 2줄 + 위의 요소 배지, 박자 점(1/3·2/3·3/3), 위쪽 진행 막대 | 끝까지 보게 하는 장치, 2~3초마다 장면 전환 |
| 11 ~ 13.4초 | **저장용 정리 카드**("📌 저장해 두세요" + 이름·해금 레벨·쿨타임 표) | 저장·공유 유도 |
| 13.4 ~ 15초 | **짧은 마무리**: 로고·`trendist.kr`·"설치 없이 · 가입 없이 · 바로 시작"·"📌 저장해 두고 🔁 친구에게 보내기" | 행동 유도 |
| 마지막 0.35초 | 첫 장면(훅)으로 이어 붙임 | 반복 시청 |

- 자막은 인스타 UI가 가리는 위 250px·아래 400px·오른쪽 130px를 피한다(자막 y=1400 근처, 시연 y=540~1290).
- 화면 글자에 검색 키워드(스킬 이름·보스 이름·"키워드 합성" 같은 말)를 넣는다. 캡션은 `reels.md`에 있다.
- 디자인 문법은 `example.mp4`와 같다: 짙은 남색 + 민트 빛 + 격자, 가운데 큰 피사체, 노란색 보조 글자, 마지막 로고 화면.

## 만들기
```bash
cd front/marketing/instagram/_src
npm install                      # 처음 한 번(글꼴·Twemoji·Playwright)
pip install numpy                # 소리 합성용
FFMPEG=<libx264·aac가 든 ffmpeg> node reels.mjs reel19-defense3        # 한 편 → ../reels/<file>.mp4
ONLY_T=6.5 node reels.mjs reel19-defense3                               # 6.5초 장면 한 장만 ../reels/_still-<이름>.png (눈으로 확인)
node bundle-build.mjs            # 게임의 거북이·스킬 연출이 바뀌었을 때 game.bundle.js 다시 만들기
```
- ffmpeg는 시스템에 없으면 `npm i ffmpeg-static`(임시 폴더)로 받는다. 크로미엄이 `libnss3`을 못 찾으면 `.libs/`(git 제외)에 `.so`를 둔다(`../README.md`).
- 게임 연출은 `performance.now`·`Math.random`을 쓰므로 렌더러가 가짜 시계·고정 난수를 넣어 프레임마다 같은 모양이 나온다.

## 한 편(`reelNN-slug.js`)의 모양
`window.REEL = { file, duration, emojis, hook, badge, beats, caps, stage(ctx, t, R), info, cues }`
- `file`: 저장 이름(날짜-제목, 확장자 제외). `duration`: 15.0
- `emojis`: 쓰는 이모지(미리 불러온다. 글자 속 이모지는 `R.line`/`R.pill({icon})`/`R.emo`로만 그려진다. `R.text`는 이모지를 못 그린다)
- `hook: { lines: ['한 줄', '*강조 줄'], emoji }`, `badge: { icon, name, sub, kicker? }`
- `beats: { n: 3, at: (t) => 0|1|2 }`, `caps: [[t0, t1, '*강조 줄', '일반 줄'], ...]`
- `stage(ctx, t, R)`: 가운데 시연(y 540~1290)을 그린다. 시연 영역 `R.STAGE`, 스킬용 `R.ARENA`
- `info: { t0, t1, title, rows: [{ icon, name, val, hot? }] }`
- `cues: [[초, '효과음 이름', 음량], ...]` 효과음: whoosh hit pop ding boom zap heal levelup tick shield swirl lock coin roar splash zapbig

`R`의 도구(`runtime.js`): `text line pill panel rrect emo arena motion boss bg` + 이징(`easeOut easeInOut fade lerp clamp`) + 색(`MINT AMBER RED WHITE MUTED`).
- **스킬 시연**: `R.motion(ctx, key, script, tMs, R.ARENA, { hpBar, ... })` — 게임의 `SkillFxLayer`로 그리는 모션 미리보기(`front/src/ui/SkillMotion.tsx`의 `MOTION_SCRIPTS`와 같은 대본 형식, 왼쪽 나·오른쪽 상대, 300×190 논리 공간). 박자마다 `key`를 달리하고 `tMs`는 박자 안의 시간(ms)이다.
- **보스**: `bosses: ['moon-rabbit', ...]`를 선언하고 `R.boss(name)`을 `ctx.drawImage`로 그린다(그림은 `front/public/monsters/*.svg`). 예고선·고리는 직접 그린다.
- 거북이·원: `R.L.orb(ctx, x, y, r, { level, bg, me, name })`(게임 그리기 코드).
- 소리는 `audio.py`가 BGM(116bpm 심장박동 + E minor)과 효과음을 numpy로 합성한다(외부 샘플 없음, 라이선스 문제 없음).

## 올리기 전에
`../reels/reels.md` "올리기 전에 확인할 것"(수치는 기본값, 보스 정기 등장이 켜져 있는지 등)을 본다. 화면 수치가 운영 값과 다르면 해당 `reelNN-*.js`의 `badge`·`info` 문구를 고쳐 다시 만든다.
