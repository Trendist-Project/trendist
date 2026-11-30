import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { forceLang, getLang, type Lang } from '../country';
import { t } from '../i18n';
import { accentOf, ArticleList, CategoryHero, splitName } from '../ui/GuideCards';
import { ArticleView, CategoryListView, HomeView, TAB_ICON, TABS, tabOf, type Entry, type TabId } from './views';
import { SkillText } from '../ui/SkillText';
import { api } from '../api/client';
import type { GuideCategory, GuideHome } from './types';
import { DEFAULT_VALUES, renderCategories, type GuideValues } from './values';

/**
 * 가이드 페이지(/guide/, 4.17). 글은 DB가 아니라 이 폴더의 정적 데이터(data/ko.json·en.json)다.
 * 주소 해시로 위치를 나타낸다: `#`(홈) · `#skills` · `#skills/hook`. 검색은 브라우저에서 모든 글을 훑는다.
 * 언어는 게임의 나라 선택과 따로 고른다(?lang=en, 또는 오른쪽 위 버튼. 고른 것은 이 브라우저에 기억한다).
 */
const LANG_KEY = 'trendist.guideLang';
const HOME_FILES = import.meta.glob<{ default: GuideHome }>('./data/home.json', { eager: true });
const HOME: GuideHome | null = Object.values(HOME_FILES)[0]?.default ?? null;
const CODEX = new Set(['skills', 'boss']);

function initialLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ko' || q === 'en') return q;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch { /* 저장소를 못 쓰면 게임과 같은 언어 */ }
  return getLang();
}

function parseHash(): { cat: string | null; slug: string | null } {
  const [cat, slug] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  return { cat: cat || null, slug: slug || null };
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
  const [lang, setLang] = useState<Lang>(initialLang);
  forceLang(lang); // 번역 t()가 읽기 전에 정한다(렌더 도중 호출해도 값만 바꾸므로 안전)
  const [raw, setRaw] = useState<GuideCategory[] | null>(null);
  const [values, setValues] = useState<GuideValues>(DEFAULT_VALUES);
  // 글 속 {{설정이름}} 자리는 이 서버의 지금 설정값으로 채운다(받기 전·실패하면 기본값)
  const data = useMemo(() => (raw ? renderCategories(raw, values) : null), [raw, values]);
  const [error, setError] = useState(false);
  const [route, setRoute] = useState(parseHash);
  const [query, setQuery] = useState('');
  const scrollTo = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    setRaw(null); setError(false);
    (lang === 'ko' ? import('./data/ko.json') : import('./data/en.json'))
      .then((m) => { if (alive) setRaw(m.default as GuideCategory[]); })
      .catch(() => { if (alive) setError(true); });
    document.documentElement.lang = lang;
    document.title = `${t('guide.pageName')} · Trendist`;
    return () => { alive = false; };
  }, [lang]);

  useEffect(() => {
    let alive = true;
    api.guideValues().then((v) => { if (alive) setValues({ ...DEFAULT_VALUES, ...v }); }).catch(() => { /* 기본값 그대로 */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((cat: string | null, slug: string | null = null, replace = false) => {
    const hash = cat ? `#${cat}${slug ? `/${slug}` : ''}` : '';
    scrollTo.current = slug ?? '';
    setQuery('');
    if (replace) history.replaceState(null, '', location.pathname + location.search + hash);
    else history.pushState(null, '', location.pathname + location.search + hash);
    setRoute({ cat, slug });
  }, []);

  const changeLang = (l: Lang) => {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* 저장 실패는 무시 */ }
    setLang(l);
  };

  const category = data?.find((c) => c.code === route.cat) ?? null;
  const entry: Entry | null = category && route.slug && !CODEX.has(category.code) && category.displayType === 'ARTICLE'
    ? (() => { const article = category.articles.find((a) => a.slug === route.slug); return article ? { category, article } : null; })() : null;
  const tab: TabId | null = category ? tabOf(category.code) : null;
  const tabCategories = data && tab ? data.filter((c) => tabOf(c.code) === tab) : [];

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
      <header className="gp-top">
        <div className="gp-top-in">
          <a className="gp-brand" href="/guide/" onClick={(e) => { e.preventDefault(); go(null); }}>
            <img src="/logo.png" alt="" width="30" height="30" />
            <span><b>Trendist</b> <i>{t('guide.pageName').replace(/^Trendist\s*/, '')}</i></span>
          </a>
          <label className="gp-search">
            <span aria-hidden="true">🔎</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('guide.searchPlaceholder').replace(/^🔎\s*/, '')} aria-label={t('guide.searchAria')} />
          </label>
          <div className="gp-lang" role="group" aria-label="Language">
            <button aria-pressed={lang === 'ko'} className={lang === 'ko' ? 'active' : ''} onClick={() => changeLang('ko')}>{t('guide.langKo')}</button>
            <button aria-pressed={lang === 'en'} className={lang === 'en' ? 'active' : ''} onClick={() => changeLang('en')}>{t('guide.langEn')}</button>
          </div>
          <a className="gp-play" href="/">{t('guide.toGame')}</a>
        </div>
        {data && (
          <nav className="gp-tabs" aria-label={t('guide.categories')}>
            <div className="gp-tabs-in">
              {TABS.map((id) => (
                <button key={id} className={!q && tab === id ? 'active' : ''} onClick={() => openTab(id)}><span aria-hidden="true">{TAB_ICON[id]}</span>{t(`guide.tab_${id}`)}</button>
              ))}
            </div>
          </nav>
        )}
      </header>
      {data && tabCategories.length > 1 && !q && (
        <nav className="gp-pills" aria-label={t('guide.categories')}>
          {tabCategories.map((c) => (
            <button key={c.code} className={route.cat === c.code ? 'active' : ''} onClick={() => go(c.code)} style={{ '--gc': accentOf(c.code) } as CSSProperties}>{c.name}</button>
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
                  <button className="gs-cat" onClick={() => go(c.code)}><span aria-hidden="true">{icon}</span><b>{label}</b><i aria-hidden="true">{tree ? '−' : '+'}</i></button>
                  {tree && (
                    <ul>
                      {c.articles.map((a) => (
                        <li key={a.slug}><a className={route.slug === a.slug ? 'on' : ''} href={`#${c.code}/${a.slug}`} onClick={(e) => { e.preventDefault(); go(c.code, a.slug); }}>{a.title}</a></li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>
        )}
        <main className="gp-main">
          {error && <p className="muted">{t('guide.loadFailed')}</p>}
          {!data && !error && <p className="muted">{t('common.loading')}</p>}
          {data && q && (
            <section aria-label={t('guide.results')} className="gx-results">
              <p className="muted small">{t('guide.resultCount', { query: query.trim(), n: results.length })}</p>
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
