# 보관함·가진 사람 수·점수를 메모리 원천으로 (1단계)

## 목표
구슬·합성·잃기·빼앗기가 DB 왕복에 묶여 느리다(구슬 1개 ≈ SQL 35개, 100개 몰아 먹으면 수십 초). 보관함 데이터는 24시간이면 만료되는 일회성 값이므로,
**서버 메모리를 원천으로 두고 DB는 시작할 때 읽고 정상 종료할 때 저장**한다(스냅샷·주기 저장 없음, 서버 1대 기준).

## 정한 것
- 메모리 원천: 보관함 행(플레이어×직접 가진 키워드, 얻은·만료 시각), 키워드별 가진 사람 수·추가 횟수·점수(trend), 플레이어의 키워드 몫 점수와 보유 수.
- DB에 그대로 두는 것: 계정·프로필·레벨·EXP·칭호·꾸미기·통계 카운터, 키워드 카탈로그(이름·AI 설명·합성 구성), 제재·신고·댓글·공지·공유 카드·시간별 통계·점수 이력.
- 새로고침(소켓 재연결)은 영향 없음: 보관함을 연결이 아니라 **플레이어 번호**에 붙인다. 서버 프로세스가 재시작되면 정상 종료 저장분만 이어진다.
- 서버를 여러 대로 늘리면 이 구조는 깨진다(코드에 이미 "서버 1대 기준").

## 데이터 모델 (구현됨: `keyword.memory.HoldingsStore`)
- `Holding(keywordId, createdAt, expiresAt)`: 직접 가진 키워드 한 행. 합성 키워드도 한 행이고 구성 원본은 `partsOf`(카탈로그)로 안다.
- 플레이어별 맵과 "키워드 → 직접 가진 플레이어" 역색인. 플레이어 단위 잠금(`lock(playerId)`)으로 여러 단계 작업을 직렬화한다.
- 읽기: `active`, `row`, `covering`(합성으로 가진 것도 가진 것), `coveredIds`, `holderPlayerIds`, `holdCount`(합성은 성으로 센다). 쓰기: `upsert`, `remove`, `removeExpired`.
- 시작·종료: `load(rows)` / `exportAll()` (DB의 player_keywords와 변환).

## 지금 코드와의 대응 (바꿔야 하는 곳)
`playerKeywords.*`를 쓰는 곳은 총 약 65곳: `KeywordServiceImpl` 55, `PlayerServiceImpl` 4, `PlayerInfoServiceImpl` 3, `ActivePopulation` 3, `KeywordActivityServiceImpl` 3, `KeywordJobs` 3.
| DB 호출 | 메모리 대체 |
|---|---|
| `findByPlayerIdAndKeywordId` | `store.row` |
| `findCovering` | `store.covering` |
| `findActiveByPlayer` | `store.active` (+ 키워드 카탈로그로 엔티티 정보) |
| `findLosableByPlayer` | `store.active` 중 금지 제외 |
| `findHolderPlayerIds` | `store.holderPlayerIds` |
| `findExpiredIds`·만료 배치 | `store.removeExpired` |
| `countUnexpired`(보유 수) | `store.holdCount` |
| `sumActiveTrendValue`(점수의 키워드 몫) | `store.active` × 키워드 점수(메모리) 합 |
| save/delete/renew | `store.upsert/remove` |

## 중요한 발견: 부분 전환이 안 된다
보관함 행의 원천이 둘이 되면(일부는 DB, 일부는 메모리) 즉시 어긋난다. 그래서 **보관함 읽기·쓰기를 한 번에 전부** 메모리 저장소로 바꿔야 한다(구슬·합성·잃기·빼앗기·+·만료·조회·점수). 키워드 카운터(가진 사람 수·점수)도 같은 이유로 함께 옮긴다.
단계는 "코드 전환"이 아니라 **검증 단위**로 나눈다:
1. 저장소 + 시작 읽기/종료 저장 + 단위 테스트 (완료: 저장소·테스트. 시작 읽기/종료 저장 어댑터는 다음)
2. `KeywordServiceImpl`의 보관함 접근을 저장소 인터페이스 뒤로 모으기(동작 변화 없이 DB 구현으로 먼저 이전) → 테스트 397개로 회귀 확인
3. 인터페이스의 메모리 구현으로 교체(플래그로 켜고 끔) + 시작·종료 어댑터 + 만료 배치
4. 키워드 카운터(가진 사람 수·점수)와 플레이어 점수 합을 메모리로, 구슬·잃기 경로의 DB 쓰기 제거
5. 읽기 소비자(상세·대시보드·사이트맵·칭호 조건)를 메모리 값으로 전환

## 위험과 안전장치
- 정상 종료가 아닌 종료(강제 종료·전원)는 마지막 저장 이후 변화가 사라진다: 일회성으로 감수.
- 점수·보유 수는 메모리에서 계산하므로 시작할 때 한 번 재계산해 어긋남을 바로잡는다.
- 플래그(`trendist.memory-holdings`)로 켜고 끌 수 있게 하고, 3단계까지는 기본 끔.
- 회귀 테스트: 기존 397개 + 저장소 단위 테스트 + 구슬 대량·합성·잃기 동등성 테스트.

## 진행 상태
- 1단계 저장소(`HoldingsStore`): 완료
- 2단계 `Holdings` 인터페이스 + `JpaHoldings`: 완료
- 3단계 `MemoryHoldings`(플래그 `trendist.memory-holdings`, 트랜잭션 저널, 시작 읽기·종료 저장): 완료
- 4a 키워드 카운터(가진 사람 수·추가 횟수·점수)를 메모리로(플래그 `trendist.memory-counters`): 완료
  - `KeywordCounters`(메모리 원천, 트랜잭션 저널, 증감 반영) + `KeywordCounterSync`(바뀐 것만 1분마다·종료 때 DB 저장)
  - `Keyword` 엔티티의 세 값 읽기·쓰기가 메모리를 거친다(꺼져 있으면 필드). 이 값만 바뀐 트랜잭션은 keywords UPDATE가 없다
  - 측정(테스트 DB, ! 구슬 100개): SQL 236 -> 34(그중 17은 테스트 전용 칭호 동기 검사). 두 플래그를 모두 켠 채 전체 테스트 통과
- 보관함 증분 저장·시작 보정: 완료 (바뀐 행만 1분마다·종료 때, 시작할 때 가진 사람 수·보유 수를 보관함에서 다시 세어 바로잡음. 운영: graceful shutdown)
- 4b 잃기 경로 묶음 처리: 완료 — 플레이어 엔티티를 메모리로 옮기는 대신(여러 JPQL UPDATE가 같은 컬럼을 직접 고쳐 위험) 불꽃·사망으로 한꺼번에 잃는 경로(`loseFraction`·`loseAll`)를
  키워드를 한 번에 잠그고 점수는 한 번만 다시 계산하도록 고쳤다.
  - 측정(테스트 DB, 키워드 100개 중 50%를 잃기): SQL 513 -> 112(플래그 끔) -> 11(두 플래그 켬)
  - 남은 플레이어 UPDATE는 작업당 1~2개라 PlayerCounters(플레이어 카운터 메모리화)는 보류
- 4c 엔티티 2차 캐시(Hibernate + Caffeine JCache, 켜기: `TRENDIST_ENTITY_CACHE=true`): 완료
  - 대상: Keyword·KeywordState·DataSource·Level·Country (읽기 위주). 합성 구성 원본은 `HoldingsStore`에 한 번 읽으면 기억(`partIdsOf`).
  - 보너스 후보를 한 번에 읽도록 고침(하나씩 최대 30번 조회하던 것).
  - 측정(테스트 DB, 합성 1회 SQL): 첫 조합 34 -> 23(세 플래그 켬), 이미 있는 조합 9 -> 6. 남은 `select keywords`는 잠금 조회(for update)와 정규화 글자로 찾는 조회라 캐시가 닿지 않는다.
  - 자동 테스트에서 JCache 관리자는 JVM 안에서 공유돼, 컨텍스트를 닫는 시험(KeywordCountersTest·AiCommentTest)은 2차 캐시를 끄고 돈다.


## 2026-11-29 메모리 원천 고정 + 2·3단계
- 선택 플래그 제거: 보관함(`MemoryHoldings`만, `JpaHoldings` 삭제)·키워드 카운터·킬/빼앗기 버퍼·엔티티 2차 캐시를 로컬·운영 모두 항상 켬
- 2차 캐시 다건 조회: `KeywordRepository.findAllCached`(Hibernate `findMultiple`)로 보관함·합성의 키워드 읽기가 캐시를 거친다
- 플레이어 수치 메모리 원천: `PlayerCounters`(EXP·레벨·점수·보유 수·칭호용 누적 수치·검색 수·활동한 날, 트랜잭션 작업본) + `PlayerCounterSync`(1분·종료 때 JDBC 일괄 저장). `Player`는 `@DynamicUpdate` + 2차 캐시
- 잠금 메모리화: `PlayerRepository.findByIdForUpdate`·`KeywordRepository.findByIdForUpdate/findAllByIdForUpdate`를 직접 구현으로 덮어 DB 행 잠금 대신 `PlayerLocks`·`KeywordLocks`(트랜잭션 끝에 풀림, 10초 못 잡으면 RETRY)
- 처치·콤보·무승부·불꽃 끄기 기록은 메모리 증감만(UPDATE·잠금 대기 없음)
- 칭호 검사: 조건 목록 1분 캐시, 받은 칭호 메모리 기억
- 배치 작업: 트렌드 다시 계산은 트랜잭션 없이 키워드별 메모리 잠금, 만료는 플레이어별 묶음, 재합산은 100명 묶음, 매시 활동·점수 기록은 묶음 조회 + 일괄 저장, 검색·조회수는 JDBC 일괄 + 해당 키워드만 캐시 제거, 보관함 1분 저장은 일괄 DELETE·UPDATE·다중 INSERT
- 3단계(합성 카탈로그): `MergeCatalog` — 구성 원본 번호와 정체성 색인(나라별, 처음 한 번 읽음)을 메모리에. 새 조합만 INSERT(번호는 DB가 정함), 색인에 없을 때만 DB를 한 번 확인
- MySQL `rewriteBatchedStatements=true`(dev·prod), Hibernate `batch_size=100`, 설정·레벨 캐시는 refreshAfterWrite(틱이 DB를 기다리지 않게)
- 측정(`SqlBudgetTest`, 상한 검사 포함): 구슬 10회 82→2, 봇 5회 54→1, 빼앗기 5회 82→1, 잃기 5회 35→0, 합성 22→4, 자동 합성 20장 14→5, 사망 기록 5회 21→1, 매시 작업 449→135(남은 것은 처음 생기는 기록 행 INSERT)
