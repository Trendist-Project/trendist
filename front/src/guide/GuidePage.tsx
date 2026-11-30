import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { forceLang, type Lang } from '../country';
import { t } from '../i18n';
import { accentOf, ArticleList, CategoryHero, splitName } from '../ui/GuideCards';
import { ArticleView, CategoryListView, HomeView, TAB_ICON, TABS, tabOf, type Entry, type TabId } from './views';
import { SkillText } from '../ui/SkillText';
import { api } from '../api/client';
import type { GuideCategory, GuideHome } from './types';
import { DEFAULT_VALUES, renderCategories, type GuideValues } from './values';
import { guidePath, parseLegacyHash, parsePath, type Route } from './paths';
import { pageMeta, SITE } from './seo';

/**
 * 가이드 페이지(/guide/, 4.17). 글은 DB가 아니라 이 폴더의 정적 데이터(data/ko.json·en.json)다.
 * 주소는 실제 경로다: `/guide/`(홈) · `/guide/skills/` · `/guide/skills/hook/`, 영어는 `/guide/en/…`(paths.ts). 빌드 때 모든 경로가 파일로 만들어진다(프리렌더).
 * 언어는 경로가 정한다. 게임의 나라 선택과는 따로이고, `/guide/`로 바로 들어올 때만 ?lang=en·저장된 선택(이 브라우저)이 영어 경로로 안내한다.
 * 옛 해시 주소(`#skills/hook`)는 새 경로로 바꿔 준다. 검색은 브라우저에서 모든 글을 훑는다.
 */
const LANG_KEY = 'trendist.guideLang';
const HOME_FILES = import.meta.glob<{ default: GuideHome }>('./data/home.json', { eager: true });
const HOME: GuideHome | null = Object.values(HOME_FILES)[0]?.default ?? null;
const CODEX = new Set(['skills', 'boss']);

/** 처음 열 때의 위치. 옛 해시 주소는 경로로 바꾸고, 루트(`/guide/`)로 바로 왔을 때만 언어 힌트(?lang·저장된 선택)를 따른다 */
function initialRoute(): Route {
  let r = parsePath(location.pathname);
  const legacy = parseLegacyHash(location.hash);
  if (legacy) r = { ...r, cat: legacy.cat, slug: legacy.slug };
  if (!r.cat && !/^\/guide\/en(\/|$)/.test(location.pathname)) {
    let hint: string | null = new URLSearchParams(location.search).get('lang');
    if (hint !== 'ko' && hint !== 'en') { try { hint = localStorage.getItem(LANG_KEY); } catch { hint = null; } }
    if (hint === 'en') r = { ...r, lang: 'en' };
  }
  const want = guidePath(r.lang, r.cat, r.slug);
  if (location.pathname !== want || location.hash || location.search) history.replaceState(null, '', want);
  return r;
}

/** 검색에 쓰는 본문: 문법 기호와 그림 자리(`[[...]]`)를 뺀 글자 */
const plain = (s: string) => s.replace(/\[\[[^\]]+\]\]|\*\*|`|^[>-] |^\d+\. |^## /gm, '').replace(/\s+/g, ' ');

function snippet(body: string, q: string): string {
  const text = plain(body), i = text.toLowerCase().indexOf(q);
  if (i < 0) return text.slice(0, 80);
  const from = Math.max(0, i - 30);
  return (from > 0 ? '…' : '') + text.slice(from, i + q.length + 70) + (i + q.length + 70 < text.length ? '…' : '');
}

export function GuidePage() {
  const [route, setRoute] = useState<Route>(initialRoute);
  const lang = route.lang;
  forceLang(lang); // 번역 t()가 읽기 전에 정한다(렌더 도중 호출해도 값만 바꾸므로 안전)
  const [raw, setRaw] = useState<GuideCategory[] | null>(null);
  const [values, setValues] = useState<GuideValues>(DEFAULT_VALUES);
  // 글 속 {{설정이름}} 자리는 이 서버의 지금 설정값으로 채운다(받기 전·실패하면 기본값)
  const data = useMemo(() => (raw ? renderCategories(raw, values) : null), [raw, values]);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const scrollTo = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    setRaw(null); setError(false);
    (lang === 'ko' ? import('./data/ko.json') : import('./data/en.json'))
      .then((m) => { if (alive) setRaw(m.default as GuideCategory[]); })
      .catch(() => { if (alive) setError(true); });
    document.documentElement.lang = lang;
    return () => { alive = false; };
  }, [lang]);

  useEffect(() => {
    let alive = true;
    api.guideValues().then((v) => { if (alive) setValues({ ...DEFAULT_VALUES, ...v }); }).catch(() => { /* 기본값 그대로 */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parsePath(location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((cat: string | null, slug: string | null = null, replace = false) => {
    const path = guidePath(route.lang, cat, slug);
    scrollTo.current = slug ?? '';
    setQuery('');
    if (replace) history.replaceState(null, '', path);
    else history.pushState(null, '', path);
    setRoute({ lang: route.lang, cat, slug });
  }, [route.lang]);

  /** 같은 글의 반대 언어 경로로 간다(슬러그는 두 언어가 같다) */
  const changeLang = (l: Lang) => {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* 저장 실패는 무시 */ }
    if (l === route.lang) return;
    history.pushState(null, '', guidePath(l, route.cat, route.slug));
    setRoute({ ...route, lang: l });
  };

  const category = data?.find((c) => c.code === route.cat) ?? null;
  const entry: Entry | null = category && route.slug && !CODEX.has(category.code) && category.displayType === 'ARTICLE'
    ? (() => { const article = category.articles.find((a) => a.slug === route.slug); return article ? { category, article } : null; })() : null;
  const tab: TabId | null = category ? tabOf(category.code) : null;
  const tabCategories = data && tab ? data.filter((c) => tabOf(c.code) === tab) : [];
  const mainRef = useRef<HTMLElement>(null);

  // 없는 카테고리·글 주소는 홈으로(주소도 맞춘다)
  useEffect(() => {
    if (!data || !route.cat) return;
    const c = data.find((x) => x.code === route.cat);
    if (!c) { history.replaceState(null, '', guidePath(route.lang, null)); setRoute({ lang: route.lang, cat: null, slug: null }); }
    else if (route.slug && !c.articles.some((a) => a.slug === route.slug)) { history.replaceState(null, '', guidePath(route.lang, c.code)); setRoute({ lang: route.lang, cat: c.code, slug: null }); }
  }, [data, route]);

  // 글을 옮기면 제목·설명·대표 주소를 갱신한다(프리렌더가 넣은 값과 같은 규칙)
  useEffect(() => {
    if (!data) return;
    const c = route.cat ? data.find((x) => x.code === route.cat) : null;
    const a = c && route.slug ? c.articles.find((x) => x.slug === route.slug) : null;
    const m = pageMeta(lang, c && { name: c.name, intro: t(`guide.intro_${c.code}`) }, a);
    document.title = m.title;
    const set = (sel: string, attr: string, val: string) => document.head.querySelector(sel)?.setAttribute(attr, val);
    const url = SITE + guidePath(lang, c?.code, a?.slug);
    set('meta[name="description"]', 'content', m.description);
    set('link[rel="canonical"]', 'href', url);
    set('meta[property="og:title"]', 'content', m.title);
    set('meta[property="og:description"]', 'content', m.description);
    set('meta[property="og:url"]', 'content', url);
    set('link[rel="alternate"][hreflang="ko"]', 'href', SITE + guidePath('ko', c?.code, a?.slug));
    set('link[rel="alternate"][hreflang="en"]', 'href', SITE + guidePath('en', c?.code, a?.slug));
    set('link[rel="alternate"][hreflang="x-default"]', 'href', SITE + guidePath('ko', c?.code, a?.slug));
  }, [data, route, lang]);

  // 정적 본문(프리렌더)을 걷고 React 화면을 보인다
  useEffect(() => {
    if (!data) return;
    document.getElementById('static-guide')?.remove();
    const root = document.getElementById('root');
    if (root) root.hidden = false;
  }, [data]);

  // 화면을 옮긴 뒤 본문 제목으로 포커스를 옮겨 스크린리더가 새 위치를 읽게 한다. 처음 열 때나 설정값이 들어와 글이 다시 그려질 때는 옮기지 않는다
  const routeKey = `${route.lang}/${route.cat ?? ''}/${route.slug ?? ''}`;
  const lastKey = useRef(routeKey);
  useEffect(() => {
    if (!data || lastKey.current === routeKey) return;
    lastKey.current = routeKey;
    const h = mainRef.current?.querySelector<HTMLElement>('h1, h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [routeKey, data]);

  // 위치가 바뀌면 그 글(또는 맨 위)로 간다
  useEffect(() => {
    if (!data) return;
    const target = scrollTo.current;
    scrollTo.current = null;
    if (target === null && !route.slug) return; // 처음 열 때 해시 없이는 맨 위 그대로
    requestAnimationFrame(() => {
      const el = route.slug && category && (CODEX.has(category.code) || category.displayType === 'FAQ') ? document.getElementById(route.slug) : null;
      if (el) {
        if (el instanceof HTMLDetailsElement) el.open = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, [route, data, category]);

  const q = query.trim().toLowerCase();
  useEffect(() => { if (q) window.scrollTo({ top: 0 }); }, [q]);
  const results = useMemo(() => {
    if (!q || !data) return [];
    return data.flatMap((c) => c.articles
      .filter((a) => a.title.toLowerCase().includes(q) || (a.summary ?? '').toLowerCase().includes(q) || plain(a.body).toLowerCase().includes(q))
      .map((a) => ({ category: c, article: a })));
  }, [q, data]);

  const open = (e: Entry) => go(e.category.code, e.article.slug);
  const openCategory = (code: string) => go(code);
  const openTab = (id: TabId) => { const first = data?.find((c) => tabOf(c.code) === id); if (first) go(first.code); };

  return (
    <div className="gp" key={lang}>
      <a className="gp-skip" href="#gp-main" onClick={(e) => { e.preventDefault(); const h = mainRef.current?.querySelector<HTMLElement>('h1, h2'); if (h) { h.tabIndex = -1; h.focus(); } else mainRef.current?.focus(); }}>{t('guide.skip')}</a>
      <header className="gp-top">
        <div className="gp-top-in">
          <a className="gp-brand" href={guidePath(lang)} onClick={(e) => { e.preventDefault(); go(null); }}>
            <img src="/logo.png" alt="" width="30" height="30" />
            <span><b>Trendist</b> <i>{t('guide.pageName').replace(/^Trendist\s*/, '')}</i></span>
          </a>
          <label className="gp-search">
            <span aria-hidden="true">🔎</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('guide.searchPlaceholder').replace(/^🔎\s*/, '')} aria-label={t('guide.searchAria')} />
          </label>
          <div className="gp-lang" role="group" aria-label="Language">
            <button aria-pressed={lang === 'ko'} lang="ko" className={lang === 'ko' ? 'active' : ''} onClick={() => changeLang('ko')}>{t('guide.langKo')}</button>
            <button aria-pressed={lang === 'en'} lang="en" className={lang === 'en' ? 'active' : ''} onClick={() => changeLang('en')}>{t('guide.langEn')}</button>
          </div>
          <a className="gp-play" href="/">{t('guide.toGame')}</a>
        </div>
        {data && (
          <nav className="gp-tabs" aria-label={t('guide.categories')}>
            <div className="gp-tabs-in">
              {TABS.map((id) => (
                <button key={id} className={!q && tab === id ? 'active' : ''} aria-current={!q && tab === id ? 'page' : undefined} onClick={() => openTab(id)}><span aria-hidden="true">{TAB_ICON[id]}</span>{t(`guide.tab_${id}`)}</button>
              ))}
            </div>
          </nav>
        )}
      </header>
      {data && tabCategories.length > 1 && !q && (
        <nav className="gp-pills" aria-label={t('guide.categories')}>
          {tabCategories.map((c) => (
            <button key={c.code} className={route.cat === c.code ? 'active' : ''} aria-current={route.cat === c.code ? 'page' : undefined} onClick={() => go(c.code)} style={{ '--gc': accentOf(c.code) } as CSSProperties}>{c.name}</button>
          ))}
        </nav>
      )}

      <div className={data && tab && !q ? 'gp-body has-side' : 'gp-body'}>
        {data && tab && !q && (
          <nav className="gp-side" aria-label={t('guide.categories')}>
            {tabCategories.map((c) => {
              const { icon, label } = splitName(c.name), on = route.cat === c.code, tree = on && !CODEX.has(c.code) && c.displayType === 'ARTICLE';
              return (
                <div key={c.code} className={on ? 'gs-group on' : 'gs-group'} style={{ '--gc': accentOf(c.code) } as CSSProperties}>
                  <button className="gs-cat" aria-current={on && !route.slug ? 'page' : undefined} aria-expanded={tree} onClick={() => go(c.code)}><span aria-hidden="true">{icon}</span><b>{label}</b><i aria-hidden="true">{tree ? '−' : '+'}</i></button>
                  {tree && (
                    <ul>
                      {c.articles.map((a) => (
                        <li key={a.slug}><a className={route.slug === a.slug ? 'on' : ''} aria-current={route.slug === a.slug ? 'page' : undefined} href={guidePath(lang, c.code, a.slug)} onClick={(e) => { e.preventDefault(); go(c.code, a.slug); }}>{a.title}</a></li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>
        )}
        <main className="gp-main" id="gp-main" tabIndex={-1} ref={mainRef}>
          {error && <p className="muted">{t('guide.loadFailed')}</p>}
          {!data && !error && <p className="muted">{t('common.loading')}</p>}
          {data && q && (
            <section aria-label={t('guide.results')} className="gx-results">
              <p className="muted small" role="status" aria-live="polite">{t('guide.resultCount', { query: query.trim(), n: results.length })}</p>
              {results.length === 0 ? <p className="muted">{t('guide.noResults')}</p> : (
                <ul className="guide-results">
                  {results.map(({ category: c, article: a }) => (
                    <li key={`${c.code}/${a.slug}`}>
                      <button onClick={() => go(c.code, a.slug)} style={{ '--gc': accentOf(c.code) } as CSSProperties}>
                        <span className="gr-cat">{c.name}</span>
                        <strong><SkillText text={a.title} title /></strong>
                        <span className="muted small">{a.summary ?? snippet(a.body, q)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {data && !q && !category && <HomeView data={data} home={HOME} onOpen={open} onCategory={openCategory} />}
          {data && !q && category && entry && <ArticleView entry={entry} onOpen={open} onCategory={openCategory} />}
          {data && !q && category && !entry && (
            <div className="gp-cat-view">
              <CategoryHero category={category} />
              {CODEX.has(category.code) || category.displayType === 'FAQ'
                ? <ArticleList category={category} pick={route.slug} onPick={(slug) => go(category.code, slug, true)} />
                : <CategoryListView category={category} onOpen={open} />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
