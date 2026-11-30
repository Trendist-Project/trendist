/** 가이드 정적 데이터(guide/data/ko.json·en.json). 글은 코드로 관리하고 DB·관리자 화면에는 두지 않는다 */
export interface GuideArticle {
  /** 주소(#카테고리/slug)에 쓰는 고정 이름. 스킬·보스 글은 스킬 코드·보스 그림 이름 */
  slug: string;
  title: string;
  /** 마크다운 일부 문법(RichText) + `[[그림]]` 자리 */
  body: string;
  /** 카드에 보이는 한 줄 요약 */
  summary?: string;
  /** 카드의 대표 이모지(스킬·보스 글은 스킬 아이콘·초상화를 쓴다) */
  icon?: string;
  /** 읽는 사람의 수준: 입문·일반·심화 */
  level?: 'beginner' | 'normal' | 'advanced';
  /** 새로 넣은 날(YYYY-MM-DD). 45일 동안 NEW 배지가 붙는다 */
  added?: string;
  /** 스킬 글이면 스킬 코드(game/skills.ts) */
  skill?: string;
  /** 보스 글이면 그림 이름(public/monsters/<이름>.svg) */
  boss?: string;
}
export interface GuideCategory { code: string; name: string; displayType: 'FAQ' | 'ARTICLE'; articles: GuideArticle[] }

/** 홈의 추천 묶음(data/home.json): `카테고리코드/slug` 목록 */
export interface GuideHome { must: string[]; tips: string[] }
