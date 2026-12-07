import { useMemo, useState, type CSSProperties } from 'react';
import { getLang } from '../country';
import { guidePath } from '../guide/paths';
import type { GuideArticle, GuideCategory } from '../guide/types';
import { SKILL_DEFS, type DemoSkillCode, type SkillCode } from '../game/skills';
import { t, tOr } from '../i18n';
import { RichText } from './RichText';
import { SkillDemo } from './SkillDemo';
import { MOTION_CODES, SkillMotion } from './SkillMotion';
import { SkillIcon } from './SkillIcon';
import { SkillText } from './SkillText';
import { categoryKey } from './skillMeta';
import { useSkills } from './useSkills';

/**
 * 가이드 페이지의 카드 디자인(4.17).
 *  - 카테고리마다 대표 색과 소개 머리말(CategoryHero)
 *  - ⚔️ 스킬: 스킬 도감(종류 필터 + 아이콘 타일 → 고른 스킬 카드: 큰 아이콘·설명·해금 레벨·쿨타임·키 + 움직이는 그림)
 *  - 👑 보스: 보스 도감(초상화 타일 → 초상화 영웅 머리 + 패턴 글)
 *  - 그 밖의 문서형은 번호 목차 + 색 띠 카드, FAQ는 Q/A 아코디언
 */

const ACCENT: Record<string, string> = {
  'getting-started': '#3fb68b', 'score-and-size': '#ff7a90', keywords: '#ffd166', arena: '#7dd3fc', 'icons-and-titles': '#b9a8ff',
  skills: '#ff9d5c', boss: '#ffcf5a', faq: '#5fd3c2', account: '#94a3b8',
  systems: '#7dd3fc', glossary: '#f3a6d0', 'trend-city': '#7fb2ff',
};
export const accentOf = (code: string) => ACCENT[code] ?? '#3fb68b';
export const CAT_COLOR: Record<string, string> = { attack: '#ff7a90', defense: '#5fd3c2', utility: '#ffd166', cc: '#b9a8ff' };

/** 보스 그림(public/monsters/<이름>.svg)의 오라 색 */
const BOSS_COLOR: Record<string, string> = {
  'elder-turtle': '#3fb68b', 'moon-rabbit': '#f3a6d0', 'deep-octopus': '#a778ff', 'electric-eel': '#ffe45c',
  'puffer-king': '#ffae6b', 'great-shark': '#6fb6e8', 'great-whale': '#5b8def',
};
export const bossColor = (image: string) => BOSS_COLOR[image] ?? '#ffcf5a';
export const bossName = (title: string) => title.replace(/\s*\((?:보스|boss)\)\s*$/i, '');

const keyLabel = (k: string) => (k.startsWith('Digit') ? k.slice(5) : k.startsWith('Key') ? k.slice(3) : k);
const DEMO_TOKEN = /^\[\[(?:스킬|skill) [^\]]+\]\]\s*$/gim;

/** 카테고리 이름 "🚀 시작하기"를 아이콘과 이름으로 나눈다 */
export function splitName(name: string): { icon: string; label: string } {
  const m = /^(\S+)\s+(.*)$/u.exec(name);
  return m && !/[\p{L}\p{N}]/u.test(m[1]) ? { icon: m[1], label: m[2] } : { icon: '', label: name };
}

export function CategoryHero({ category }: { category: GuideCategory }) {
  const { icon, label } = splitName(category.name);
  const intro = tOr(`guide.intro_${category.code}`, '');
  const n = category.articles.length;
  return (
    <header className="gc-cat-hero" style={{ '--gc': accentOf(category.code) } as CSSProperties}>
      {icon && <span className="gc-cat-icon" aria-hidden="true">{icon}</span>}
      <div>
        <h2 className="guide-heading">{label}</h2>
        {intro && <p className="gc-cat-intro">{intro}</p>}
      </div>
      {n > 1 && <span className="gc-cat-count">{t('guide.articleCount', { n })}</span>}
    </header>
  );
}

interface ListProps {
  category: GuideCategory;
  pick: string | null;
  onPick(slug: string): void;
}

/** 카테고리의 글. 스킬·보스는 도감(타일 + 한 장 상세), FAQ는 아코디언, 나머지는 번호 목차 + 카드 */
export function ArticleList({ category, pick, onPick }: ListProps) {
  const [filter, setFilter] = useState('all');
  const live = useSkills();
  // 해금 레벨은 이 페이지를 서빙하는 서버의 값(개발·운영이 다를 수 있음). 못 받으면 코드 기본값
  const levelOf = (code: string) => live.find((k) => k.code === code)?.requiredLevel ?? SKILL_DEFS.find((d) => d.code === code)?.requiredLevel ?? 0;
  const articles = category.articles;
  const accent = { '--gc': accentOf(category.code) } as CSSProperties;
  const mapped = useMemo(() => {
    const list = articles.filter((a) => a.skill || a.boss);
    return category.code === 'skills' ? [...list].sort((a, b) => levelOf(a.skill!) - levelOf(b.skill!)) : list;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articles, category.code, live]);

  if (category.displayType === 'FAQ') {
    return (
      <div className="accordion guide-faq" style={accent}>
        {articles.map((a) => (
          <details key={a.slug} id={a.slug} data-article={a.slug} open={pick === a.slug || undefined}>
            <summary><span className="faq-q" aria-hidden="true">Q</span><span className="summary-title"><SkillText text={a.title} title /></span><span className="faq-chevron" aria-hidden="true">⌄</span></summary>
            <div className="faq-a"><span className="faq-a-mark" aria-hidden="true">A</span><RichText text={a.body} rich /></div>
          </details>
        ))}
      </div>
    );
  }

  if (mapped.length < 3) {
    return (
      <div className="gc-stack" style={accent}>
        {articles.length > 1 && (
          <nav className="guide-toc" aria-label={t('guide.toc')}>
            {articles.map((a, i) => (
              <a key={a.slug} className="chip" href={guidePath(getLang(), category.code, a.slug)} onClick={(e) => { e.preventDefault(); onPick(a.slug); }}>
                <b>{i + 1}</b><SkillText text={a.title} title />
              </a>
            ))}
          </nav>
        )}
        <div className="articles">{articles.map((a, i) => <GenericCard key={a.slug} article={a} no={articles.length > 1 ? i + 1 : 0} />)}</div>
      </div>
    );
  }

  // 도감이 먼저 보이게 하고, 개요·장착 방법·보상 같은 일반 글은 도감 아래에 둔다
  const intro: GuideArticle[] = [], outro = articles.filter((a) => !(a.skill || a.boss));
  const current = mapped.find((a) => a.slug === pick) ?? mapped[0];
  const isSkill = category.code === 'skills';
  const catOf = (a: GuideArticle) => categoryKey(SKILL_DEFS.find((d) => d.code === a.skill)?.category ?? '');
  const shown = isSkill && filter !== 'all' ? mapped.filter((a) => catOf(a) === filter) : mapped;
  const idx = mapped.indexOf(current);
  const title = t(isSkill ? 'guide.codexSkills' : 'guide.codexBoss');
  return (
    <div className="gc-stack" style={accent}>
      {intro.map((a) => <GenericCard key={a.slug} article={a} no={0} />)}
      <section className="gc-codex" aria-label={title}>
        <h3 className="gc-codex-title">{title}</h3>
        {isSkill && (
          <div className="gc-filter" role="group" aria-label={t('guide.filterAria')}>
            {['all', 'attack', 'defense', 'cc', 'utility'].map((k) => (
              <button key={k} className={filter === k ? 'active' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}
                      style={{ '--cat': CAT_COLOR[k] ?? '#cbd5e1' } as CSSProperties}>
                {k === 'all' ? t('guide.filterAll') : t(`gamescreen.skillCat_${k}`)}
              </button>
            ))}
          </div>
        )}
        <div className={isSkill ? 'gc-tiles skills' : 'gc-tiles bosses'} role="tablist">
          {shown.map((a) => (isSkill ? <SkillTile key={a.slug} article={a} level={levelOf(a.skill!)} active={a === current} onPick={onPick} />
            : <BossTile key={a.slug} article={a} active={a === current} onPick={onPick} />))}
        </div>
        <div className="gc-detail" key={current.slug} id={current.slug} data-article={current.slug}>
          {current.skill ? <SkillCard article={current} code={current.skill as SkillCode} /> : <BossCard article={current} />}
        </div>
        <div className="gc-step">
          <button disabled={idx <= 0} onClick={() => onPick(mapped[idx - 1].slug)}>‹ {idx > 0 ? bossName(mapped[idx - 1].title) : ''}</button>
          <span className="muted small">{idx + 1} / {mapped.length}</span>
          <button disabled={idx >= mapped.length - 1} onClick={() => onPick(mapped[idx + 1].slug)}>{idx < mapped.length - 1 ? bossName(mapped[idx + 1].title) : ''} ›</button>
        </div>
      </section>
      {outro.map((a) => <GenericCard key={a.slug} article={a} no={0} />)}
    </div>
  );
}

function GenericCard({ article, no }: { article: GuideArticle; no: number }) {
  return (
    <article className="guide-card gc-card" id={article.slug} data-article={article.slug}>
      <h3>{no > 0 && <span className="gc-no" aria-hidden="true">{no}</span>}<SkillText text={article.title} title /></h3>
      <RichText text={article.body} rich />
    </article>
  );
}

function SkillTile({ article, level, active, onPick }: { article: GuideArticle; level: number; active: boolean; onPick(slug: string): void }) {
  const def = SKILL_DEFS.find((d) => d.code === article.skill)!;
  return (
    <button role="tab" aria-selected={active} className={active ? 'gc-tile active' : 'gc-tile'} onClick={() => onPick(article.slug)}
            style={{ '--cat': CAT_COLOR[categoryKey(def.category)] } as CSSProperties}>
      <span className="gc-tile-icon"><SkillIcon code={def.code} /></span>
      <span className="gc-tile-name">{article.title}</span>
      <span className="gc-tile-lv">{level <= 1 ? t('guide.statBase') : `Lv ${level}`}</span>
    </button>
  );
}

function BossTile({ article, active, onPick }: { article: GuideArticle; active: boolean; onPick(slug: string): void }) {
  const image = article.boss!;
  return (
    <button role="tab" aria-selected={active} className={active ? 'gc-tile boss active' : 'gc-tile boss'} onClick={() => onPick(article.slug)}
            style={{ '--cat': bossColor(image) } as CSSProperties}>
      <span className="gc-tile-icon"><img src={`/monsters/${image}.svg`} alt="" loading="lazy" /></span>
      <span className="gc-tile-name">{bossName(article.title)}</span>
    </button>
  );
}

function SkillCard({ article, code }: { article: GuideArticle; code: SkillCode }) {
  const live = useSkills().find((s) => s.code === code);
  const def = SKILL_DEFS.find((d) => d.code === code)!;
  const cat = categoryKey(live?.category ?? def.category);
  const level = live?.requiredLevel ?? def.requiredLevel;
  const cooldown = live?.cooldownSeconds ?? def.cooldownSeconds;
  const key = keyLabel(live?.defaultKey ?? def.defaultKey);
  const aimed = live?.aimed ?? def.aimed;
  const hasDemo = !!def.guideKo;
  const body = article.body.replace(DEMO_TOKEN, '').trim();
  return (
    <article className="gc-skill" style={{ '--cat': CAT_COLOR[cat] } as CSSProperties}>
      <header className="gc-hero">
        <span className="gc-hero-icon"><SkillIcon code={code} /></span>
        <div className="gc-hero-text">
          <span className="gc-kind">{t(`gamescreen.skillCat_${cat}`)}{aimed ? ` · ${t('guide.chipAimed')}` : ''}</span>
          <h3>{article.title}</h3>
        </div>
      </header>
      <dl className="gc-stats">
        <div><dt>{t('guide.statLevel')}</dt><dd>{level <= 1 ? t('guide.statBase') : `Lv ${level}`}</dd></div>
        <div><dt>{t('guide.statCooldown')}</dt><dd>{t('guide.statSeconds', { n: cooldown })}</dd></div>
        <div><dt>{t('guide.statKey')}</dt><dd>{key || '—'}</dd></div>
      </dl>
      {hasDemo ? <div className="gc-stage"><SkillDemo skill={code as DemoSkillCode} /></div>
        : MOTION_CODES.includes(code) ? <div className="gc-stage single"><SkillMotion code={code} width={420} /></div> : null}
      <RichText text={body} rich />
    </article>
  );
}

function BossCard({ article }: { article: GuideArticle }) {
  const image = article.boss!;
  return (
    <article className="gc-boss" style={{ '--cat': bossColor(image) } as CSSProperties}>
      <header className="gc-boss-hero">
        <span className="gc-boss-art"><img src={`/monsters/${image}.svg`} alt={bossName(article.title)} /></span>
        <div className="gc-hero-text">
          <span className="gc-kind">👑 {t('guide.bossKind')}</span>
          <h3>{bossName(article.title)}</h3>
        </div>
      </header>
      <RichText text={article.body} rich />
    </article>
  );
}
