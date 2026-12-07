import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { GoogleButton } from './GoogleButton';
import { Select, type SelectOption } from './Select';
import { COUNTRIES, getCountry, getLang, setCountry, type Country } from '../country';
import { t } from '../i18n';
import { api } from '../api/client';

/** loggedIn: 구글 계정으로 로그인한 상태면 true(구글 버튼을 숨긴다), 확인 중이면 null. admin: 로그인한 계정이 관리자면 true([관리자 페이지] 버튼을 보인다). nickname: 이 서버 레벨·닉네임(없으면 "로그인됨") */
interface Props { onStart(): void; error: string | null; loggedIn: boolean | null; admin: boolean; nickname?: { nickname: string; level: number } | null; onLogout(): void }

/** 배경 원: [왼쪽 %, 위 %, 크기 px, 움직임 경로 1~3, 한 바퀴 초, 시작 지연 초]. 원마다 경로·속도를 달리해 따로 떠다니게 한다. */
const BUBBLES: [number, number, number, number, number, number][] = [
  [8, 12, 120, 1, 9, 0], [70, 20, 60, 2, 6, -2], [78, 62, 180, 3, 11, -4], [20, 72, 40, 1, 5, -1],
  [45, 82, 90, 2, 8, -3], [55, 8, 30, 3, 5, -2], [5, 45, 70, 2, 7, -5], [88, 35, 50, 1, 6, -3],
  [32, 30, 26, 3, 4.5, -1], [62, 45, 110, 1, 10, -6], [15, 88, 64, 3, 7, -2], [92, 85, 36, 2, 5.5, -4],
  [38, 5, 80, 2, 9, -7], [72, 92, 24, 1, 4, -1],
];

/** 배경에 떠다니는 키워드 알약(장식): [왼쪽 %, 위 %, 움직임 경로, 한 바퀴 초, 시작 지연 초]와 언어별 단어 */
const PILLS: [number, number, number, number, number][] = [[14, 30, 2, 9, -2], [60, 12, 3, 8, -5], [84, 52, 1, 10, -1], [24, 62, 3, 7, -4], [48, 90, 1, 9, -6]];
/** 실제 최근 활성 키워드 10개가 들어갈 자리: 가운데 카드를 피해 위·아래 띠와 양옆에 흩어 둔다 [왼쪽 %, 위 %, 움직임 경로, 한 바퀴 초, 시작 지연 초] */
const REAL_PILLS: [number, number, number, number, number][] = [[6, 6, 1, 11, -1], [40, 3, 2, 9, -3], [70, 8, 3, 10, -5], [86, 24, 1, 12, -2], [3, 40, 2, 9, -6],
  [88, 62, 3, 11, -4], [5, 76, 1, 10, -7], [30, 93, 2, 9, -1], [58, 91, 3, 12, -3], [80, 86, 1, 10, -6]];
/** 세로 폰: 카드가 폭을 거의 다 차지해서, 카드 위·아래의 빈 띠에 두 줄씩 모은다 [왼쪽 %, 위 %] (REAL_PILLS와 같은 순서) */
const REAL_PILLS_PORTRAIT: [number, number][] = [[2, 1], [38, 1], [72, 1], [18, 6], [54, 6], [4, 90], [40, 90], [72, 90], [20, 95], [58, 95]];
/** 시작 화면의 실제 키워드는 서버가 한 시간마다 새로 뽑는 값이라, 브라우저도 한 시간 동안 기억해 새로고침마다 부르지 않는다 */
const TRENDING_TTL_MS = 60 * 60 * 1000;
function readTrending(country: string, allowStale: boolean): string[] | null {
  try {
    const raw = localStorage.getItem(`trendist.trending.${country}`);
    if (!raw) return null;
    const v = JSON.parse(raw) as { at: number; items: string[] };
    return Array.isArray(v.items) && (allowStale || Date.now() - v.at < TRENDING_TTL_MS) ? v.items : null;
  } catch { return null; }
}
const PILL_WORDS: Record<'ko' | 'en', string[]> = { ko: ['#신조어', '#핫이슈', '#밈', '#챌린지', '#먹방'], en: ['#viral', '#trending', '#meme', '#challenge', '#hot'] };

/** "🔍 키워드 찾기"처럼 맨 앞 이모지가 붙은 문구를 아이콘과 글자로 나눈다 */
function iconText(text: string): [string, string] {
  const m = /^(\S+)\s+(.*)$/u.exec(text.trim());
  return m && !/[\p{L}\p{N}]/u.test(m[1]) ? [m[1], m[2]] : ['', text];
}

/** 나라(방)를 바꾼다. 나라가 곧 화면 언어라 문구를 모두 바꾸려고 새로 읽는다 */
function chooseCountry(c: Country) {
  if (c === getCountry()) return;
  setCountry(c);
  location.reload();
}

/** 서버(나라) 선택지: 문구 "🇰🇷 한국 서버 · 한국어"를 아이콘(국기)·이름·언어(작은 둘째 줄)로 나눠 보여 준다 */
function serverOptions(): SelectOption<Country>[] {
  return COUNTRIES.map((c) => {
    const text = t(`main.country${c}`), sp = text.indexOf(' '), [name, lang] = text.slice(sp + 1).split(' · ');
    return { value: c, icon: <span className="server-flag" aria-hidden="true">{text.slice(0, sp)}</span>, label: name, hint: lang };
  });
}

export function MainScreen({ onStart, error, loggedIn, admin, nickname, onLogout }: Props) {
  const screenRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const [trending, setTrending] = useState<string[]>(() => readTrending(getCountry(), true) ?? []);
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  // PC·노트북: 카드가 화면 높이보다 크면 한 화면에 들어가도록 카드 전체를 줄인다(스크롤이 생기지 않게). 글이 길어 줄이 더 늘어나는 언어·창 크기·확대 비율에서도
  // 실제로 잰 높이로 맞추므로 어긋나지 않는다. 너무 작아지지 않게 60%까지만 줄이고 그 아래는 화면 안에서만 스크롤한다. 폰(너비 760px 이하)은 건드리지 않는다
  // 실제 최근 활성 키워드: 한 시간 안에 받아 둔 값이 있으면 그대로 쓰고, 아니면 서버에서 새로 받는다(실패하면 예전 값을 그대로 둔다)
  useEffect(() => {
    const country = getCountry();
    if (readTrending(country, false)) return;
    let alive = true;
    api.trendingKeywords(country).then((items) => {
      if (!alive || !Array.isArray(items)) return;
      setTrending(items.slice(0, REAL_PILLS.length));
      try { localStorage.setItem(`trendist.trending.${country}`, JSON.stringify({ at: Date.now(), items })); } catch { /* 저장 실패는 무시 */ }
    }).catch(() => { /* 장식이라 실패해도 조용히 */ });
    return () => { alive = false; };
  }, []);
  useLayoutEffect(() => {
    const screen = screenRef.current, card = cardRef.current;
    if (!screen || !card) return;
    const wide = window.matchMedia('(min-width: 761px)');
    const fit = () => {
      card.style.zoom = '1';
      if (!wide.matches) return;
      const cs = getComputedStyle(screen);
      const avail = screen.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2; // 소수점 올림으로 1~2px 넘치지 않게 여유를 둔다
      const natural = card.getBoundingClientRect().height;
      card.style.zoom = String(natural > avail && avail > 0 ? Math.max(0.6, avail / natural) : 1);
    };
    fit();
    const ro = new ResizeObserver(fit); // 창 크기(확대·축소 포함)가 바뀌면 다시 맞춘다. 카드는 보지 않는다(줄이는 것이 다시 알림을 만들지 않게)
    ro.observe(screen);
    document.fonts?.ready.then(fit).catch(() => { /* 글꼴이 늦게 와도 그대로 둔다 */ });
    return () => ro.disconnect();
  }, [loggedIn, error]);
  return (
    <main className="main-screen" ref={screenRef}>
      <div className="main-bg" aria-hidden="true">
        {BUBBLES.map(([left, top, size, path, seconds, delay], i) => (
          <span key={i} className="bubble" style={{
            left: `${left}%`, top: `${top}%`, width: size, height: size,
            animationName: `drift${path}`, animationDuration: `${seconds}s`, animationDelay: `${delay}s`,
          }} />
        ))}
        {PILLS.map(([left, top, path, seconds, delay], i) => (
          <span key={`k${i}`} className="bg-pill" style={{
            left: `${left}%`, top: `${top}%`,
            animationName: `drift${path}`, animationDuration: `${seconds}s`, animationDelay: `${delay}s`,
          }}>{PILL_WORDS[getLang()][i]}</span>
        ))}
        {trending.slice(0, REAL_PILLS.length).map((word, i) => {
          const [left, top, path, seconds, delay] = REAL_PILLS[i];
          const [pl, pt] = REAL_PILLS_PORTRAIT[i];
          return (
            <span key={`r${i}`} className="bg-pill real" style={{
              '--l': `${left}%`, '--t': `${top}%`, '--pl': `${pl}%`, '--pt': `${pt}%`,
              animationName: `drift${path}`, animationDuration: `${seconds}s`, animationDelay: `${delay}s`,
            } as CSSProperties}>🔥 {word}</span>
          );
        })}
      </div>
      <section className="main-card" ref={cardRef}>
        {/* 가로 모드 폰에서는 왼쪽(소개)·오른쪽(방법·시작)의 두 칸이 된다. 그 밖에서는 두 묶음이 레이아웃에 영향을 주지 않는다(CSS display: contents) */}
        <div className="main-hero">
          <img className="main-logo" src="/logo.png" alt="" width={96} height={96} />
          <h1>Trendist</h1>
          <p className="tagline">{t('main.tagline')}</p>
          {/* 게임 방법: 세 단계와 이동법을 한 상자로 묶어 설명 영역임을 보인다 */}
          <section className="main-howbox" aria-labelledby="main-howbox-title">
          <h2 className="main-howbox-title" id="main-howbox-title">{t('main.howTitle')}</h2>
          <ol className="steps">
            {(['main.step1', 'main.step2', 'main.step3'] as const).map((k) => {
              const [icon, label] = iconText(t(k));
              // ❓는 이모지 대신 게임 안 ? 구슬과 같은 모양(금색 구체)으로 그린다
              return <li key={k}><span className="step-ico" aria-hidden="true">{icon === '❓' ? <span className="orb-icon">?</span> : icon}</span><span>{label}</span></li>;
            })}
          </ol>
          {(() => {
            const [icon, label] = iconText(t(touch ? 'main.moveTouch' : 'main.movePc')); // 터치 기기는 끌어서, PC는 WASD·방향키·우클릭
            return <p className="main-move"><span className="how-ico" aria-hidden="true">{icon}</span><span>{label}</span></p>;
          })()}
          </section>
        </div>
        <div className="main-actions">
        <button className="primary big" onClick={onStart} autoFocus>{t('main.start')}</button>
        {/* 이미 로그인한 계정이면 [시작]과 그 아래 [로그아웃](그 계정으로 이어 가거나 다른 계정으로 바꾼다). 확인하는 동안에도 구글 버튼을 잠깐 띄웠다 숨기지 않게 기다린다 */}
        {/* 로그인했으면 [시작] 아래에 계정 줄: 왼쪽은 접속 상태, 오른쪽은 계정 동작.
            중요도 순서대로 모양을 나눈다: [시작](주) > [관리자 페이지](보조, 작은 알약) > [로그아웃](드물게 쓰는 동작이라 테두리 없는 글자 버튼) */}
        {loggedIn === true && (
          <div className="main-account">
            <span className="acc-status" title={t('main.signedInTitle')}>{!nickname && <i className="acc-dot" aria-hidden="true" />}{nickname ? <><span className="acc-lv">{t('main.level', { n: nickname.level })}</span><b className="acc-nick">{nickname.nickname}</b></> : <span className="acc-nick plain">{t('main.signedIn')}</span>}</span>
            <span className="acc-actions">
              {admin && <button type="button" className="acc-btn admin-btn" onClick={() => { location.href = '/admin/'; }} aria-label={t('main.admin')} title={t('main.admin')}><span aria-hidden="true">🛠</span><span className="acc-label">{t('main.adminShort')}</span></button>}
              <button type="button" className="acc-btn logout-btn" onClick={onLogout}>{t('main.logout')}</button>
            </span>
          </div>
        )}
        {loggedIn === false && (<>
          <div className="or-divider" aria-hidden="true"><span>{t('main.or')}</span></div>
          <GoogleButton />
          <p className="muted small">{t('main.googleHint')}</p>
        </>)}
        {error && <p className="error" role="alert">{error}</p>}
        {/* 가이드는 별도 페이지(/guide/)다. 새 탭으로 열어 이 화면을 그대로 둔다 */}
        <a className="main-guide-link" href="/guide/" target="_blank" rel="noopener">📖 {t('main.guide')} <span aria-hidden="true">↗</span></a>
        {/* 서버(나라) 선택: 기본은 브라우저 언어로 정해져 있어 대부분 건드리지 않는다. 눈에 덜 띄게 카드 맨 아래 작은 목록으로 둔다 */}
        <div className="server-select">
          <Select size="sm" className="server-sel" menuWidth="auto" align="center" aria-label={t('main.countryLabel')}
                  value={getCountry()} options={serverOptions()} onChange={(c) => chooseCountry(c)} />
        </div>
        </div>
      </section>
    </main>
  );
}
