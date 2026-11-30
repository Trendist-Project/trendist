// 가이드 프리렌더(4.17): vite build 뒤에 돌려, 글 데이터(src/guide/data)로 모든 가이드 주소의 index.html과 사이트맵을 만든다.
//   dist/guide/index.html                  한국어 홈          dist/guide/en/index.html            영어 홈
//   dist/guide/<카테고리>/index.html        카테고리           dist/guide/<카테고리>/<slug>/index.html   글
// 각 파일은 vite가 만든 dist/guide/index.html(해시된 스크립트·CSS 링크 포함)을 틀로 쓰고, 제목·설명·canonical·hreflang·og와
// #static-guide(JS 없이도 읽히는 본문)를 채운다. 브라우저에서는 React가 마운트되며 이 본문을 걷는다. 사용: node scripts/prerender-guide.mjs [dist 폴더]
import { buildSync } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(process.argv[2] ?? join(root, 'dist'));
const fail = (m) => { console.error(`prerender-guide: ${m}`); process.exit(1); };

const read = (p) => readFileSync(join(root, p), 'utf8');
let template;
try { template = readFileSync(join(dist, 'guide/index.html'), 'utf8'); } catch { fail(`${dist}/guide/index.html 이 없다(vite build를 먼저 돌린다)`); }

// 브라우저와 같은 함수 묶기
const tmp = mkdtempSync(join(tmpdir(), 'guide-lib-'));
buildSync({ entryPoints: [join(root, 'scripts/guide-lib.ts')], bundle: true, format: 'esm', platform: 'node', outfile: join(tmp, 'lib.mjs'), logLevel: 'error' });
const lib = await import(pathToFileURL(join(tmp, 'lib.mjs')).href);
const { bodyToHtml, HOME_META, pageMeta, plainText, SITE, DEFAULT_VALUES, renderBody, guidePath } = lib;

const data = { ko: JSON.parse(read('src/guide/data/ko.json')), en: JSON.parse(read('src/guide/data/en.json')) };
let home = null;
try { home = JSON.parse(read('src/guide/data/home.json')); } catch { /* 추천 묶음 없이 */ }

// ko·en의 카테고리·글 slug가 같아야 hreflang이 짝을 이룬다
const keyOf = (d) => d.map((c) => `${c.code}:${c.articles.map((a) => a.slug).join(',')}`).join('|');
if (keyOf(data.ko) !== keyOf(data.en)) fail('ko.json과 en.json의 카테고리·글 slug 구성이 다르다');

const names = (lang) => Object.fromEntries([...read(`src/i18n/${lang}/skills.ts`).matchAll(/^\s*([a-z]+)_name:\s*'((?:[^'\\]|\\.)*)'/gm)].map((m) => [m[1], m[2].replace(/\\'/g, "'")]));
const intros = (lang) => Object.fromEntries([...read(`src/i18n/${lang}/guide.ts`).matchAll(/^\s*'intro_([a-z-]+)':\s*'((?:[^'\\]|\\.)*)'/gm)].map((m) => [m[1], m[2].replace(/\\'/g, "'")]));
const skillNames = { ko: names('ko'), en: names('en') }, introOf = { ko: intros('ko'), en: intros('en') };

const L = {
  ko: { locale: 'ko_KR', alt: 'en_US', home: '가이드 홈', play: '게임 하러 가기', other: 'English', otherLang: 'en', cats: '카테고리', must: '처음이라면 필독', read: '자세히 보기', prev: '이전 글', next: '다음 글', back: '목록으로', noscript: 'Trendist 가이드는 자바스크립트를 켜면 더 편하게 볼 수 있어요. 아래 내용은 그대로 읽을 수 있어요.', h1: 'Trendist 가이드' },
  en: { locale: 'en_US', alt: 'ko_KR', home: 'Guide home', play: 'Play the game', other: '한국어', otherLang: 'ko', cats: 'Categories', must: 'Read this first', read: 'Read more', prev: 'Previous', next: 'Next', back: 'Back to list', noscript: 'The Trendist guide works best with JavaScript, but everything below can be read as is.', h1: 'Trendist Guide' },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (lang, cat, slug) => SITE + guidePath(lang, cat, slug);
const labelOf = (name) => name.replace(/^[^\p{L}\p{N}]+\s*/u, '');

const once = (html, re, to, what) => {
  if (!re.test(html)) fail(`틀 html에서 ${what}을(를) 찾지 못했다`);
  return html.replace(re, () => to);
};

function render(lang, cat, article) {
  const l = L[lang], cats = data[lang];
  const meta = pageMeta(lang, cat && { name: cat.name, intro: introOf[lang][cat.code] }, article);
  const self = url(lang, cat?.code, article?.slug);
  const alt = { ko: url('ko', cat?.code, article?.slug), en: url('en', cat?.code, article?.slug) };

  const nav = `<nav aria-label="${esc(l.cats)}"><ul><li><a href="${guidePath(lang)}">${esc(l.home)}</a></li>${cats.map((c) => `<li><a href="${guidePath(lang, c.code)}">${esc(c.name)}</a></li>`).join('')}<li><a href="${guidePath(l.otherLang, cat?.code, article?.slug)}" hreflang="${l.otherLang}">${esc(l.other)}</a></li><li><a href="/">${esc(l.play)}</a></li></ul></nav>`;
  let main;
  if (article) {
    const body = bodyToHtml(renderBody(article.body, DEFAULT_VALUES), skillNames[lang]);
    const list = cat.articles, i = list.findIndex((a) => a.slug === article.slug);
    const pn = [i > 0 && [l.prev, list[i - 1]], i < list.length - 1 && [l.next, list[i + 1]]].filter(Boolean)
      .map(([label, a]) => `<li>${esc(label)}: <a href="${guidePath(lang, cat.code, a.slug)}">${esc(a.title)}</a></li>`).join('');
    main = `<p><a href="${guidePath(lang, cat.code)}">‹ ${esc(labelOf(cat.name))}</a></p><h1>${esc(article.title)}</h1>${article.summary ? `<p><strong>${esc(article.summary)}</strong></p>` : ''}${body}<ul class="sg-list">${pn}</ul>`;
  } else if (cat) {
    main = `<h1>${esc(labelOf(cat.name))}</h1>${introOf[lang][cat.code] ? `<p>${esc(introOf[lang][cat.code])}</p>` : ''}<ul class="sg-list">${cat.articles.map((a) => `<li><a href="${guidePath(lang, cat.code, a.slug)}">${esc(a.title)}</a>${a.summary ? ` — ${esc(a.summary)}` : ''}</li>`).join('')}</ul>`;
  } else {
    const must = (home?.must ?? []).map((id) => { const [c, s] = id.split('/'); const cc = cats.find((x) => x.code === c); const aa = cc?.articles.find((x) => x.slug === s); return cc && aa ? `<li><a href="${guidePath(lang, c, s)}">${esc(aa.title)}</a>${aa.summary ? ` — ${esc(aa.summary)}` : ''}</li>` : ''; }).join('');
    main = `<h1>${esc(l.h1)}</h1><p>${esc(HOME_META[lang].description)}</p>${must ? `<h3>${esc(l.must)}</h3><ul class="sg-list">${must}</ul>` : ''}<h3>${esc(l.cats)}</h3><ul class="sg-list">${cats.map((c) => `<li><a href="${guidePath(lang, c.code)}">${esc(c.name)}</a>${introOf[lang][c.code] ? ` — ${esc(introOf[lang][c.code])}` : ''}</li>`).join('')}</ul>`;
  }

  let h = template;
  h = once(h, /<html lang="[^"]*"/, `<html lang="${lang}"`, '<html lang>');
  h = once(h, /<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`, '<title>');
  h = once(h, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(meta.description)}" />`, 'description');
  h = once(h, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${self}" />`, 'canonical');
  h = once(h, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(meta.title)}" />`, 'og:title');
  h = once(h, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(meta.description)}" />`, 'og:description');
  h = once(h, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${self}" />`, 'og:url');
  h = once(h, /<meta property="og:locale"[^>]*>/, `<meta property="og:locale" content="${l.locale}" />`, 'og:locale');
  h = once(h, /<meta property="og:locale:alternate"[^>]*>/, `<meta property="og:locale:alternate" content="${l.alt}" />`, 'og:locale:alternate');
  h = once(h, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(meta.title)}" />`, 'twitter:title');
  h = once(h, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(meta.description)}" />`, 'twitter:description');
  h = once(h, /<link rel="alternate" hreflang="ko"[^>]*>/, `<link rel="alternate" hreflang="ko" href="${alt.ko}" />`, 'hreflang ko');
  h = once(h, /<link rel="alternate" hreflang="en"[^>]*>/, `<link rel="alternate" hreflang="en" href="${alt.en}" />`, 'hreflang en');
  h = once(h, /<link rel="alternate" hreflang="x-default"[^>]*>/, `<link rel="alternate" hreflang="x-default" href="${alt.ko}" />`, 'hreflang x-default');
  h = once(h, /<noscript>[\s\S]*?<\/noscript>/, `<noscript><p>${esc(l.noscript)}</p></noscript>`, '<noscript>');
  h = once(h, /<div id="root"><\/div>/, `<div id="static-guide">${nav}<main>${main}</main></div>\n    <div id="root" hidden></div>`, '#root');
  return { html: h, path: guidePath(lang, cat?.code, article?.slug), self, alt };
}

const pages = [];
for (const lang of ['ko', 'en']) {
  pages.push(render(lang, null, null));
  for (const cat of data[lang]) {
    pages.push(render(lang, cat, null));
    for (const a of cat.articles) pages.push(render(lang, cat, a));
  }
}
for (const p of pages) {
  const file = join(dist, p.path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, p.html);
}

const today = new Date().toISOString().slice(0, 10);
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...pages.map((p) => `  <url><loc>${p.self}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="ko" href="${p.alt.ko}"/><xhtml:link rel="alternate" hreflang="en" href="${p.alt.en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${p.alt.ko}"/></url>`),
  '</urlset>', ''].join('\n');
writeFileSync(join(dist, 'guide/sitemap.xml'), sm);
console.log(`prerender-guide: ${pages.length}개 페이지 + guide/sitemap.xml (${dist})`);
