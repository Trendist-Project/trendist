import type { Lang } from '../country';

/**
 * 가이드의 검색·공유 메타(4.17). 브라우저(글을 옮길 때 제목 갱신)와 빌드 스크립트(프리렌더)가 같이 쓴다 — 번역 모듈(vite 전용)을 쓰지 않는 순수 함수만 둔다.
 */
export const SITE = 'https://trendist.kr';

export const HOME_META: Record<Lang, { title: string; description: string }> = {
  ko: { title: 'Trendist 가이드 - 스킬·보스·키워드 공략', description: 'Trendist 게임 가이드: 처음 시작하기, 점수와 대결, 키워드, 스킬 도감, 보스 공략, 자주 묻는 질문을 한곳에서 확인하세요.' },
  en: { title: 'Trendist Guide - Skills, Bosses & Keywords', description: 'The Trendist game guide: getting started, scoring and fights, keywords, the skill codex, boss strategies and FAQ in one place.' },
};
const SUFFIX: Record<Lang, string> = { ko: 'Trendist 가이드', en: 'Trendist Guide' };

/** 글 제목에서 "(보스)"·"(boss)" 꼬리를 뗀다 */
const clean = (s: string) => s.replace(/\s*\((?:보스|boss)\)\s*$/i, '').replace(/^[^\p{L}\p{N}]+\s*/u, '');

export function pageMeta(lang: Lang, cat?: { name: string; intro?: string } | null, article?: { title: string; summary?: string } | null): { title: string; description: string } {
  if (cat && article) return { title: `${clean(article.title)} - ${SUFFIX[lang]}`, description: article.summary || HOME_META[lang].description };
  if (cat) return { title: `${clean(cat.name)} - ${SUFFIX[lang]}`, description: cat.intro || HOME_META[lang].description };
  return HOME_META[lang];
}

/** 본문(마크다운 일부 문법)에서 `[[그림]]` 자리와 문법 기호를 뺀 글자 */
export const plainText = (s: string) => s.replace(/\[\[[^\]]+\]\]/g, '').replace(/\*\*|`/g, '').replace(/^[>-] |^\d+\. |^## /gm, '').replace(/\s+/g, ' ').trim();

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inlineHtml(s: string, skillNames: Record<string, string>): string {
  let t = s.replace(/\[\[(?:아이콘|icon) ([a-z]+)\]\]/gi, (_m, code: string) => skillNames[code.toLowerCase()] ?? code).replace(/\[\[[^\]]+\]\]/g, '');
  t = esc(t);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<kbd>$1</kbd>');
  return t.replace(/(https?:\/\/[^\s<]*[^\s<.,!?;:)])/g, '<a href="$1" rel="noopener nofollow">$1</a>');
}

/**
 * 크롤러·JS 없는 화면용 정적 본문 HTML. RichText와 같은 문법(문단, `## `, `- `, `1. `, `> `)만 단순하게 바꾼다.
 * 그림만 있는 문단은 버리고, 값 자리(`{{…}}`)는 호출하기 전에 채워서 넘긴다.
 */
export function bodyToHtml(body: string, skillNames: Record<string, string>): string {
  const blocks = body.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const out: string[] = [];
  for (const block of blocks) {
    if (/^(?:\[\[[^\]]+\]\]\s*)+$/.test(block)) continue;
    const lines = block.split('\n').map((l) => l.trim());
    if (lines[0].startsWith('## ')) {
      out.push(`<h3>${inlineHtml(lines[0].slice(3), skillNames)}</h3>`);
      const rest = lines.slice(1).join('\n');
      if (rest) out.push(bodyToHtml(rest, skillNames));
    } else if (lines.every((l) => /^> ?/.test(l))) out.push(`<blockquote><p>${lines.map((l) => inlineHtml(l.replace(/^> ?/, ''), skillNames)).join('<br>')}</p></blockquote>`);
    else if (lines.every((l) => /^- /.test(l))) out.push(`<ul>${lines.map((l) => `<li>${inlineHtml(l.slice(2), skillNames)}</li>`).join('')}</ul>`);
    else if (lines.every((l) => /^\d+\. /.test(l))) out.push(`<ol>${lines.map((l) => `<li>${inlineHtml(l.replace(/^\d+\. /, ''), skillNames)}</li>`).join('')}</ol>`);
    else out.push(`<p>${lines.map((l) => inlineHtml(l, skillNames)).join('<br>')}</p>`);
  }
  return out.join('\n');
}
