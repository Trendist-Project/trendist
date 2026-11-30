import type { Lang } from '../country';

/**
 * 가이드 주소(4.17): 한국어 `/guide/`, `/guide/<카테고리>/`, `/guide/<카테고리>/<slug>/`, 영어는 `/guide/en/…`.
 * 모든 주소는 빌드 때 실제 파일(dist/guide/…/index.html)로 만들어져서 검색엔진이 글마다 색인한다(scripts/prerender-guide.mjs).
 */
export interface Route { lang: Lang; cat: string | null; slug: string | null }

export const guidePath = (lang: Lang, cat?: string | null, slug?: string | null): string =>
  `/guide/${lang === 'en' ? 'en/' : ''}${cat ? `${cat}/${slug ? `${slug}/` : ''}` : ''}`;

export function parsePath(pathname: string): Route {
  const parts = pathname.replace(/^\/guide\/?/, '').split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
  let lang: Lang = 'ko';
  if (parts[0] === 'en') { lang = 'en'; parts.shift(); }
  return { lang, cat: parts[0] ?? null, slug: parts[1] ?? null };
}

/** 옛 해시 주소(`#skills/hook`)를 풀어 본다. 해시가 없으면 null */
export function parseLegacyHash(hash: string): { cat: string; slug: string | null } | null {
  const raw = hash.replace(/^#\/?/, '');
  if (!raw) return null;
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch { /* 그대로 */ }
  const [cat, slug] = decoded.split('/');
  return cat ? { cat, slug: slug || null } : null;
}
