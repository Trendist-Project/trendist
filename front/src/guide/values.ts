import defaults from './data/values.json';
import type { GuideCategory } from './types';

/**
 * 가이드 본문의 설정값 자리(4.17): `{{설정이름}}`을 서버의 지금 값으로 바꾼다. 스킬 수치처럼 운영에서 바뀌는 숫자를 글에 박지 않아,
 * 개발·운영 설정이 달라도 글이 어긋나지 않는다. 사칙 식(`{{poison_ticks*poison_tick_seconds}}`, `{{100-slow_percent}}`, 숫자도 된다, 왼쪽부터 차례로 계산)과
 * 내림(`{{… |floor}}`)을 쓸 수 있다. 숫자는 소수 둘째 자리까지, 끝의 0은 뺀다(3.0 → 3, 0.15 → 0.15). 모르는 이름이 섞이면 그 자리는 그대로 둔다.
 * 서버 값을 못 받으면 코드의 기본값(data/values.json, 서버 SettingKeys의 기본값)을 쓴다.
 */
export type GuideValues = Record<string, number>;
export const DEFAULT_VALUES: GuideValues = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, Number(v)]));

const SLOT = /\{\{\s*([a-z0-9_.*/+\- ]+?)\s*(\|\s*floor\s*)?\}\}/g;
const TERM = /\s*([*/+-])?\s*([a-z0-9_.]+)/y;

function evaluate(expr: string, values: GuideValues): number {
  TERM.lastIndex = 0;
  let acc = 0, first = true, end = 0, m: RegExpExecArray | null;
  while ((m = TERM.exec(expr)) !== null && m.index === end) {
    end = TERM.lastIndex;
    const term = m[2];
    const v = /^\d/.test(term) ? Number(term) : values[term];
    if (v === undefined || Number.isNaN(v)) throw new Error(expr);
    if (first) { if (m[1]) throw new Error(expr); acc = v; first = false; }
    else if (m[1] === '*') acc *= v;
    else if (m[1] === '/') acc /= v;
    else if (m[1] === '+') acc += v;
    else if (m[1] === '-') acc -= v;
    else throw new Error(expr);
  }
  if (first || end !== expr.length) throw new Error(expr);
  return acc;
}

export const formatValue = (v: number) => String(Number(v.toFixed(2)));

export function renderBody(body: string, values: GuideValues): string {
  if (!body.includes('{{')) return body;
  return body.replace(SLOT, (whole, expr: string, floor?: string) => {
    try {
      let v = evaluate(expr, values);
      if (floor) v = Math.floor(v + 1e-9);
      return formatValue(v);
    } catch { return whole; }
  });
}

export function renderCategories(data: GuideCategory[], values: GuideValues): GuideCategory[] {
  return data.map((c) => ({ ...c, articles: c.articles.map((a) => ({ ...a, body: renderBody(a.body, values) })) }));
}
