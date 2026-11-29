import type { MergedPart } from '../api/types';
import { fmtNumber } from '../i18n';

/** ★ 표시(4.44): 1성(활성 일반 키워드)은 ★, 2~3성은 ★★, 4성 이상은 ★4 */
export function starLabel(stars: number): string {
  if (stars <= 1) return '★';
  return stars >= 4 ? `★${stars}` : '★'.repeat(stars);
}

/** "맥주 31 + 치킨 36" 처럼 구성 원본과 점수를 이은 글자 */
export function partsSum(parts: Pick<MergedPart, 'text' | 'trendValue'>[]): string {
  return parts.map((p) => `${p.text} ${fmtNumber(p.trendValue)}`).join(' + ');
}

/**
 * 카드 등급(4.42): 점수가 아니라 **별(성) 개수**로 정한다. 노멀 1성~, 레어 3성~, 에픽 5성~, 유니크 7성~, 레전드리 9성~, 신화 11성~ (2성씩 올라간다).
 * 일반 키워드는 1성이다. 반환은 등급 번호(0 노멀, 1 레어, 2 에픽, 3 유니크, 4 레전드리, 5 신화).
 */
export const tierOfStars = (stars: number): number => Math.min(5, Math.floor((Math.max(1, stars) - 1) / 2));
