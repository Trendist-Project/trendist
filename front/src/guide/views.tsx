import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { getLang } from '../country';
import { SKILL_DEFS } from '../game/skills';
import { t } from '../i18n';
import { accentOf, bossColor, bossName, CAT_COLOR, splitName } from '../ui/GuideCards';
import { RichText } from '../ui/RichText';
import { SkillIcon } from '../ui/SkillIcon';
import { SkillText } from '../ui/SkillText';
import { categoryKey } from '../ui/skillMeta';
import { guidePath } from './paths';
import type { GuideArticle, GuideCategory, GuideHome } from './types';

/** 글 한 건과 그 카테고리 */
export interface Entry { category: GuideCategory; article: GuideArticle }

export const hrefOf = (e: Entry) => guidePath(getLang(), e.category.code, e.article.slug);

const NEW_DAYS = 45;
export const isNew = (a: GuideArticle) => !!a.added && Date.now() - Date.parse(a.added) < NEW_DAYS * 86400000;

export const flatten = (data: GuideCategory[]): Entry[] => data.flatMap((category) => category.articles.map((article) => ({ category, article })));

/** 홈 추천 묶음의 `카테고리/slug`를 글로 바꾼다. 없는 것은 건너뛴다 */
export function resolveList(data: GuideCategory[], ids: string[]): Entry[] {
  const all = flatten(data);
  return ids.map((id) => all.find((e) => `${e.category.code}/${e.article.slug}` === id)).filter((e): e is Entry => !!e);
}

/** 위쪽 큰 탭: 카테고리를 네 묶음으로 나눈다(새 카테고리는 게임정보로) */
export type TabId = 'info' | 'skills' | 'boss' | 'faq';
export const TABS: TabId[] = ['info', 'skills', 'boss', 'faq'];
export const tabOf = (code: string): TabId => (code === 'skills' ? 'skills' : code === 'boss' ? 'boss' : code === 'faq' || code === 'account' ? 'faq' : 'info');
export const TAB_ICON: Record<TabId, string> = { info: '📘', skills: '⚔️', boss: '👑', faq: '❓' };

const ART_COLORS = ['#3fb68b', '#ff7a90', '#ffd166', '#7dd3fc', '#b9a8ff', '#ff9d5c', '#5fd3c2', '#f3a6d0'];
const hashOf = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** 카드 머리의 그림: 스킬은 스킬 아이콘, 보스는 초상화, 나머지는 글의 이모지(없으면 카테고리 이모지) */
export function Thumb({ entry, size = 'md' }: { entry: Entry; size?: 'sm' | 'md' | 'lg' }) {
  const { article: a, category: c } = entry;
  const h = hashOf(a.slug);
  let color = ART_COLORS[h % ART_COLORS.length], art: ReactNode;
  if (a.skill) {
    const def = SKILL_DEFS.find((d) => d.code === a.skill);
    if (def) color = CAT_COLOR[categoryKey(def.category)];
    art = <span className="gx-art skill"><SkillIcon code={a.skill} /></span>;
  } else if (a.boss) {
    color = bossColor(a.boss);
    art = <img className="gx-art boss" src={`/monsters/${a.boss}.svg`} alt="" loading="lazy" />;
  } else {
    art = <span className="gx-art emoji" aria-hidden="true">{a.icon || splitName(c.name).icon || '📘'}</span>;
  }
  return <div className={`gx-thumb ${size} p${(h >> 3) % 4} l${(h >> 5) % 4}`} style={{ '--c': color } as CSSProperties}>{art}</div>;
}

export function LevelBadge({ level }: { level?: GuideArticle['level'] }) {
  if (!level) return null;
  return <span className={`gx-level ${level}`}>{t(`guide.level_${level}`)}</span>;
}

/** 큰 그림 카드(홈·카테고리 목록) */
export function ArticleCard({ entry, onOpen, showCategory = false }: { entry: Entry; onOpen(e: Entry): void; showCategory?: boolean }) {
  const { article: a, category: c } = entry;
  const title = a.boss ? bossName(a.title) : a.title;
  return (
    <a className="gx-card" href={hrefOf(entry)} onClick={(ev) => { ev.preventDefault(); onOpen(entry); }} style={{ '--gc': accentOf(c.code) } as CSSProperties}>
      <Thumb entry={entry} />
      <div className="gx-card-body">
        <div className="gx-card-meta">
          {showCategory && <span className="gx-cat">{c.name}</span>}
          <LevelBadge level={a.level} />
          {isNew(a) && <span className="gx-new">{t('guide.badgeNew')}</span>}
        </div>
        <strong className="gx-card-title"><SkillText text={title} title /></strong>
        {a.summary && <p className="gx-card-sum">{a.summary}</p>}
      </div>
    </a>
  );
}

export function CardGrid({ entries, onOpen, showCategory }: { entries: Entry[]; onOpen(e: Entry): void; showCategory?: boolean }) {
  return <div className="gx-grid">{entries.map((e) => <ArticleCard key={`${e.category.code}/${e.article.slug}`} entry={e} onOpen={onOpen} showCategory={showCategory} />)}</div>;
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="gx-section">
      <header><h2>{title}</h2>{hint && <p>{hint}</p>}</header>
      {children}
    </section>
  );
}

/** 홈: 큰 머리말, 추천 묶음, 새 글, 카테고리 */
export function HomeView({ data, home, onOpen, onCategory }: { data: GuideCategory[]; home: GuideHome | null; onOpen(e: Entry): void; onCategory(code: string): void }) {
  const must = useMemo(() => (home ? resolveList(data, home.must) : []), [data, home]);
  const tips = useMemo(() => (home ? resolveList(data, home.tips) : []), [data, home]);
  const fresh = useMemo(() => flatten(data).filter((e) => isNew(e.article)).slice(0, 6), [data]);
  const bosses = ['moon-rabbit', 'deep-octopus', 'great-shark'];
  return (
    <>
      <section className="gx-hero">
        <div className="gx-hero-text">
          <span className="gx-kicker">{t('guide.heroKicker')}</span>
          <h1>{t('guide.homeTitle')}</h1>
          <p>{t('guide.homeLead')}</p>
          <div className="gx-hero-links">
            {must[0] && <button className="primary" onClick={() => onOpen(must[0])}>{t('guide.heroStart')}</button>}
            <button onClick={() => onCategory('skills')}>{t('guide.heroSkills')}</button>
            <button onClick={() => onCategory('boss')}>{t('guide.heroBoss')}</button>
          </div>
        </div>
        <div className="gx-hero-art" aria-hidden="true">
          {bosses.map((b, i) => <img key={b} src={`/monsters/${b}.svg`} alt="" className={`b${i}`} />)}
          <span className="s0"><SkillIcon code="hook" /></span><span className="s1"><SkillIcon code="invincibility" /></span><span className="s2"><SkillIcon code="stealth" /></span>
        </div>
      </section>
      {must.length > 0 && <Section title={t('guide.secMust')} hint={t('guide.secMustHint')}><CardGrid entries={must} onOpen={onOpen} /></Section>}
      {fresh.length > 0 && <Section title={t('guide.secNew')}><CardGrid entries={fresh} onOpen={onOpen} showCategory /></Section>}
      {tips.length > 0 && <Section title={t('guide.secTips')} hint={t('guide.secTipsHint')}><CardGrid entries={tips} onOpen={onOpen} showCategory /></Section>}
      <Section title={t('guide.secCategories')}>
        <div className="gx-cats">
          {data.map((c) => {
            const { icon, label } = splitName(c.name);
            return (
              <button key={c.code} className="gx-cat-card" onClick={() => onCategory(c.code)} style={{ '--gc': accentOf(c.code) } as CSSProperties}>
                <span className="gx-cat-ico" aria-hidden="true">{icon}</span>
                <span><strong>{label}</strong><em>{t('guide.articleCount', { n: c.articles.length })}</em></span>
              </button>
            );
          })}
        </div>
      </Section>
    </>
  );
}

/** 카테고리 첫 화면: 글 카드 목록 */
export function CategoryListView({ category, onOpen }: { category: GuideCategory; onOpen(e: Entry): void }) {
  const entries = category.articles.map((article) => ({ category, article }));
  return <CardGrid entries={entries} onOpen={onOpen} />;
}

/** 글 한 편: 머리(그림·제목·요약·배지), 본문, 관련 글, 이전·다음 */
export function ArticleView({ entry, onOpen, onCategory }: { entry: Entry; onOpen(e: Entry): void; onCategory(code: string): void }) {
  const { article: a, category: c } = entry;
  const list = c.articles, i = list.findIndex((x) => x.slug === a.slug);
  const prev = i > 0 ? list[i - 1] : null, next = i < list.length - 1 ? list[i + 1] : null;
  const related = list.filter((x) => x.slug !== a.slug && x !== prev && x !== next).slice(0, 3);
  const { label } = splitName(c.name);
  return (
    <article className="gx-article" style={{ '--gc': accentOf(c.code) } as CSSProperties}>
      <nav className="gx-crumb" aria-label="breadcrumb">
        <a href={guidePath(getLang(), c.code)} onClick={(e) => { e.preventDefault(); onCategory(c.code); }}>‹ {label}</a>
      </nav>
      <header className="gx-article-head">
        <Thumb entry={entry} size="lg" />
        <div>
          <div className="gx-card-meta"><LevelBadge level={a.level} />{isNew(a) && <span className="gx-new">{t('guide.badgeNew')}</span>}</div>
          <h1><SkillText text={a.title} title /></h1>
          {a.summary && <p className="gx-article-sum">{a.summary}</p>}
        </div>
      </header>
      <div className="gx-article-body guide-content"><RichText text={a.body} rich /></div>
      {related.length > 0 && (
        <Section title={t('guide.related')}>
          <CardGrid entries={related.map((article) => ({ category: c, article }))} onOpen={onOpen} />
        </Section>
      )}
      <div className="gx-pager">
        {prev ? <a href={guidePath(getLang(), c.code, prev.slug)} onClick={(e) => { e.preventDefault(); onOpen({ category: c, article: prev }); }}><span>{t('guide.prev')}</span><strong>{prev.title}</strong></a> : <span />}
        {next && <a className="next" href={guidePath(getLang(), c.code, next.slug)} onClick={(e) => { e.preventDefault(); onOpen({ category: c, article: next }); }}><span>{t('guide.next')}</span><strong>{next.title}</strong></a>}
      </div>
    </article>
  );
}
