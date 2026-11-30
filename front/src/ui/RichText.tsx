import { Fragment, type ReactNode } from 'react';
import { GrowthIcons } from './GrowthIcons';
import { LevelIconGallery } from './LevelText';
import { ArenaLegend, Controls, KeywordStates, LevelExpTable, OrbOdds, SkillUnlockTable, StartSteps } from './GuideArt';
import { SkillDemo } from './SkillDemo';
import { GUIDE_DEMOS } from '../game/skills';
import { skillText } from './SkillText';

/** 본문에 넣을 수 있는 게임 그림. 이름이 틀리면 글자 그대로 보인다. */
const EMBEDS: Record<string, () => ReactNode> = {
  '[[성장 아이콘]]': () => <GrowthIcons />,
  '[[레벨 아이콘]]': () => <LevelIconGallery />,
  '[[시작 3단계]]': () => <StartSteps />,
  '[[조작]]': () => <Controls />,
  '[[키워드 상태]]': () => <KeywordStates />,
  '[[아레나 표시]]': () => <ArenaLegend />,
  '[[스킬 해금 표]]': () => <SkillUnlockTable />,
  '[[구슬 확률]]': () => <OrbOdds />,
  '[[레벨 필요 경험치]]': () => <LevelExpTable />,
};

// 스킬마다의 움직이는 그림(4.33). 이름은 game/skills.ts의 SKILL_DEFS가 정한다(영어 이름도 같은 표에서 온다)
for (const [name, code] of Object.entries(GUIDE_DEMOS)) if (name.startsWith('[[스킬 ')) EMBEDS[name] = () => <SkillDemo skill={code} />;

/** 관리자 편집기의 [그림] 메뉴가 쓰는 이름들(한국어 이름이 기준) */
export const EMBED_NAMES = Object.keys(EMBEDS);

/** 영어 본문에서도 쓸 수 있는 영어 이름(한국어 이름과 같은 그림). 영어 가이드는 어느 쪽으로 써도 된다 */
const EN_ALIASES: Record<string, string> = {
  '[[growth icons]]': '[[성장 아이콘]]',
  '[[level icons]]': '[[레벨 아이콘]]',
  '[[start steps]]': '[[시작 3단계]]',
  '[[controls]]': '[[조작]]',
  '[[keyword states]]': '[[키워드 상태]]',
  '[[arena legend]]': '[[아레나 표시]]',
  '[[skill unlock table]]': '[[스킬 해금 표]]',
  '[[orb odds]]': '[[구슬 확률]]',
  '[[level exp table]]': '[[레벨 필요 경험치]]',
};

/**
 * 공지·가이드 본문을 그린다. 마크다운 중 문단, `## ` 소제목, `- ` 목록, `1. ` 번호 목록, `**굵게**`, `` `키` ``(키 모양), `> ` 팁 상자,
 * http(s) 주소 자동 링크만 지원한다(4.17 허용 문법).
 * HTML로 넣지 않고 React 요소로만 만들어서, 본문에 태그가 섞여 있어도 글자로만 보인다.
 * 한 문단이 정해진 이름의 `[[...]]` 하나뿐이면 그 자리에 게임 그림을 넣는다(EMBEDS).
 */
export function RichText({ text, rich = false }: { text: string; rich?: boolean }) {
  return <div className={rich ? 'rich-text rich-guide' : 'rich-text'}><RichTextBlocks text={text} rich={rich} /></div>;
}

/** 가이드용 목록: "**이름**: 설명" 꼴의 줄을 아이콘이 붙은 설명 행으로 그린다(앞에 이모지가 있으면 그것이 아이콘) */
const ROW_RE = /^((?:[\p{Extended_Pictographic}\uFE0F\u200d]+\s*)?)\*\*([^*]{1,28})\*\*\s*[:：]\s*(.+)$/u;
const ROW_TONES: [RegExp, string, string][] = [
  [/내 화면|your screen/i, '🙋', 'mine'], [/상대 화면|other player/i, '👀', 'theirs'], [/겨누|aim/i, '🎯', 'aim'],
  [/주의|조심|careful|warning/i, '⚠️', 'warn'], [/효과|effect/i, '✨', 'fx'], [/쿨타임|cooldown/i, '⏱', 'fx'],
];
function parseRow(s: string) {
  const m = ROW_RE.exec(s);
  if (!m) return null;
  const tone = ROW_TONES.find(([re]) => re.test(m[2]));
  return { icon: m[1].trim() || tone?.[1] || '', tone: tone?.[2] ?? '', label: m[2], body: m[3] };
}

function RichTextBlocks({ text, rich }: { text: string; rich: boolean }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        const lower = block.toLowerCase(), demo = GUIDE_DEMOS[lower];
        const embed = demo && lower.startsWith('[[skill ') ? () => <SkillDemo skill={demo} /> : EMBEDS[EN_ALIASES[lower] ?? block];
        if (embed) return <Fragment key={i}>{embed()}</Fragment>;
        const lines = block.split('\n').map((l) => l.trim());
        // 소제목: 문단 첫 줄이 `## `이면 소제목, 나머지 줄은 그 아래 문단
        if (lines[0].startsWith('## ')) {
          const rest = lines.slice(1).join('\n');
          return <Fragment key={i}><h4 className="rt-heading">{inline(lines[0].slice(3))}</h4>{rest && <RichTextBlocks text={rest} rich={rich} />}</Fragment>;
        }
        if (lines.every((l) => /^> ?/.test(l))) {
          return <aside key={i} className="tip"><span aria-hidden="true">💡</span><p>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l.replace(/^> ?/, ''))}</Fragment>)}</p></aside>;
        }
        if (lines.every((l) => /^- /.test(l))) {
          const rows = rich ? lines.map((l) => parseRow(l.slice(2))) : [];
          if (rows.filter(Boolean).length >= 2 && rows.filter(Boolean).length * 2 >= lines.length) {
            return (
              <ul key={i} className="gl-rows">
                {lines.map((l, j) => {
                  const r = rows[j];
                  return r
                    ? <li key={j} className={`gl-row ${r.tone}`}><span className="gl-ico" aria-hidden="true">{r.icon || '•'}</span><div><strong>{r.label}</strong><p>{inline(r.body)}</p></div></li>
                    : <li key={j} className="gl-row plain"><span className="gl-ico" aria-hidden="true">•</span><div><p>{inline(l.slice(2))}</p></div></li>;
                })}
              </ul>
            );
          }
          return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>;
        }
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>;
      })}
    </>
  );
}

// 끝의 문장 부호(.,!? 등)와 닫는 괄호는 주소에 넣지 않는다
const URL_RE = /(https?:\/\/[^\s<>"'`]*[^\s<>"'`.,!?;:)\]])/g;

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{links(part.slice(2, -2))}</strong>
      : part.length > 2 && part.startsWith('`') && part.endsWith('`') ? <kbd key={i}>{part.slice(1, -1)}</kbd>
        : <Fragment key={i}>{links(part)}</Fragment>);
}

/** http(s) 주소만 링크로 만든다(새 탭, 주소 그대로 보인다). javascript: 같은 주소는 글자로 남는다 */
function links(s: string): ReactNode[] {
  return s.split(URL_RE).filter(Boolean).map((part, i) =>
    /^https?:\/\//.test(part) ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a>
      : <Fragment key={i}>{skillText(part)}</Fragment>); // 스킬 이름 앞 이모지는 실제 스킬 아이콘으로
}
