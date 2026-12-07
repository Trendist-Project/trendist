import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CityDistrict, CityRole } from '../game/protocol';
import { t } from '../i18n';
import type { CityGrabState } from './gameMessages';

/** 내 트렌드 시티 상태(cityMe). at은 받은 시각(performance.now): clearMs·jailMs·shiftMs를 그때부터 내려 센다.
 *  shiftMs: 경찰이면 남은 근무 ms(0은 체포 마무리로 교대 대기, -1은 교대 없음), 시민은 0 */
export interface CityMeState { role: CityRole; wanted: number; blink: boolean; clearMs: number; alley: boolean; jailMs: number; shiftMs: number; seen?: boolean; at: number }

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** 상태가 바뀔 때만 스크린리더에 알릴 문장(매초 바뀌는 카운트다운은 읽지 않는다) */
function announcement(me: CityMeState | null): string {
  if (!me) return '';
  if (me.jailMs > 0) return t('city.arrestedSub');
  const n = Math.max(0, Math.min(5, me.wanted));
  if (me.role === 'police' || n === 0) return '';
  return me.blink ? `${t('city.wantedAria', { n })} · ${t('city.hiddenAria')}` : t('city.wantedAria', { n });
}

/**
 * 트렌드 시티 내 상태 칩: 직업, 수배 ★ 5칸, 경찰 시야 밖이면 별이 깜빡이며 해제 카운트다운(뒷골목이면 빨리 풀린다고 표시).
 * 감옥이면 큰 카운트다운 카드로 바뀐다. city가 꺼져 있으면(me가 null) 그리지 않는다. 입력은 막지 않는다.
 * 순찰 봇이 쫓고 있으면 🚓×n 배지, 내가 붙잡히는 중이면 칩 아래 줄에 "붙잡히는 중!"과 빨강·파랑 진행 막대를 둔다.
 * onBottom으로 칩의 아래 끝(px)을 알려 알림 묶음이 칩을 가리지 않게 한다(사라지면 0).
 */
export function CityHud({ me, patrol = 0, grab = null, reducedMotion, onBottom, docked = false }: {
  me: CityMeState | null; patrol?: number; grab?: CityGrabState | null; reducedMotion: boolean; onBottom?: (px: number) => void;
  /** 모바일 세로: 오른쪽 도구 줄 안에 놓인다(위치를 따로 잡지 않는다) */
  docked?: boolean;
}) {
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const counting = !!me && (me.blink || me.jailMs > 0 || !!grab || (me.role === 'police' && me.shiftMs > 0));
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => tick((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, [counting]);
  // 칩 아래 끝: 그릴 때마다 재되 값이 바뀔 때만 알린다(보스 HUD 아래로 밀리거나 감옥 카드로 커질 때)
  const lastBottom = useRef(-1);
  useLayoutEffect(() => {
    if (!onBottom) return;
    const el = box.current, b = el ? Math.round(el.offsetTop + el.offsetHeight) : 0;
    if (b !== lastBottom.current) { lastBottom.current = b; onBottom(b); }
  });
  // 붙잡혔다 풀리면(감옥이 아니면) "빠져나왔어요!"를 한 번 읽고, 그 뒤에는 수배 문장이 실제로 바뀔 때만 다시 읽는다
  const [escaped, setEscaped] = useState(false);
  const prevGrab = useRef(grab);
  const jailed = !!me && me.jailMs > 0;
  useEffect(() => {
    if (grab) setEscaped(false);
    else if (prevGrab.current && !jailed) setEscaped(true);
    prevGrab.current = grab;
  }, [grab, jailed]);
  const said = announcement(me);
  useEffect(() => { setEscaped(false); }, [said]);
  useEffect(() => {
    if (!onBottom) return;
    const sync = () => { const el = box.current, b = el ? Math.round(el.offsetTop + el.offsetHeight) : 0; if (b !== lastBottom.current) { lastBottom.current = b; onBottom(b); } };
    window.addEventListener('resize', sync);
    return () => { window.removeEventListener('resize', sync); onBottom(0); };
  }, [onBottom]);
  if (!me) return null;
  const passed = performance.now() - me.at;
  // 상태 변화만 읽어 주는 숨은 알림 영역(카운트다운 글자는 라이브 영역이 아니다)
  const live = <span className="sr-only" role="status" aria-live="polite">{grab && me.jailMs <= 0 ? t('city.beingArrested') : escaped && me.jailMs <= 0 ? t('city.grabEscaped') : said}</span>;

  if (me.jailMs > 0) {
    const sec = Math.max(0, Math.ceil((me.jailMs - passed) / 1000));
    return (
      <div ref={box} className={`city-hud city-jail${docked ? ' docked' : ''}`} role="group" aria-label={t('city.hudAria')}>
        {live}
        <strong><span aria-hidden="true">🔒 </span>{t('city.jailTitle', { time: mmss(sec) })}</strong>
        <span className="city-sub">{t('city.jailChat')}</span>
      </div>
    );
  }

  const police = me.role === 'police';
  const n = Math.max(0, Math.min(5, me.wanted));
  const clearSec = me.blink ? Math.max(0, Math.ceil((me.clearMs - passed) / 1000)) : 0;
  const chased = !police && patrol > 0 ? patrol : 0;
  // 남은 근무: 경찰이고 교대가 켜져 있을 때만(0이 되면 체포 마무리를 기다리는 교대 대기)
  const shiftSec = police && me.shiftMs >= 0 ? Math.max(0, Math.ceil((me.shiftMs - passed) / 1000)) : -1;
  const grabPct = grab ? Math.max(0, Math.min(100, ((performance.now() - grab.start) / grab.ms) * 100)) : 0;
  return (
    <div ref={box} className={`city-hud${docked ? ' docked' : ''}${police ? ' police' : ' citizen'}${me.blink ? (reducedMotion ? ' hiding-still' : ' hiding') : ''}${grab || (me.blink && n > 0) ? ' stacked' : ''}`} role="group" aria-label={t('city.hudAria')}>
      {live}
      <span className="city-role"><span aria-hidden="true">{police ? '🚓' : '🧑'}</span> {t(police ? 'city.cop' : 'city.citizen')}</span>
      {shiftSec >= 0 && (
        <span className="city-sub city-shift"><span aria-hidden="true">⏱ </span>{shiftSec > 0 ? t('city.shiftLeft', { time: mmss(shiftSec) }) : t('city.shiftHold')}</span>
      )}
      {!police && (
        <span className="city-stars" role="img" aria-label={n > 0 ? t('city.wantedAria', { n }) : t('city.noWanted')}>
          {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < n ? 'on' : undefined}>★</i>)}
        </span>
      )}
      {me.blink && n > 0 && (
        <span className="city-sub">
          {t('city.hidden', { sec: clearSec })}{me.alley && <b className="city-alley"> · {t('city.alleyFast')}</b>}
        </span>
      )}
      {!police && n === 0 && me.seen && <span className="city-seen" role="img" aria-label={t('city.seenAria')}><span aria-hidden="true">👁 </span>{t('city.seen')}</span>}
      {chased > 0 && <span className="city-patrol" role="img" aria-label={t('city.patrolAria', { n: chased })}><span aria-hidden="true">🚓×{chased}</span></span>}
      {grab && (
        <span className={`city-grab${reducedMotion ? ' still' : ''}`}>
          <b>{t('city.beingArrested')}</b>
          <span className="city-grab-bar" aria-hidden="true"><i style={{ width: `${grabPct}%` }} /></span>
        </span>
      )}
    </div>
  );
}

/** 구역 효과 한 줄(layout.rules 수치로). 효과가 꺼져 있으면(배수 1, 회복 0) 빈 문자열 */
export function districtRule(d: CityDistrict, rules: Record<string, number>): string {
  const x = (v: number | undefined) => (v === undefined ? 0 : Math.round(v * 100) / 100);
  switch (d) {
    case 'hospital': return x(rules.hospitalHeal) > 0 ? t('city.ruleHospital', { n: x(rules.hospitalHeal) }) : '';
    case 'residential': return x(rules.residentialHeal) > 0 ? t('city.ruleResidential', { n: x(rules.residentialHeal) }) : '';
    case 'bank': return x(rules.bankOrb) > 1 ? t('city.ruleBank', { n: x(rules.bankOrb) }) : '';
    case 'market': return x(rules.marketOrb) > 1 ? t('city.ruleMarket', { n: x(rules.marketOrb) }) : '';
    case 'broadcast': return x(rules.broadcastView) > 1 ? t('city.ruleBroadcast', { n: x(rules.broadcastView) }) : '';
    case 'downtown': return x(rules.downtownView) > 1 ? t('city.ruleDowntown', { n: x(rules.downtownView) }) : '';
    case 'alley': return x(rules.alleyClear) > 0 && x(rules.alleyClear) < 1 ? t('city.ruleAlley', { n: Math.round((1 / rules.alleyClear) * 10) / 10 }) : '';
    case 'plaza': return t('city.rulePlaza');
    case 'police': return t('city.rulePolice');
    default: return '';
  }
}

const DISTRICT_ICON: Record<CityDistrict, string> = {
  residential: '🏘️', bank: '🏦', broadcast: '📡', police: '🚓', plaza: '⛲', downtown: '🏙️', hospital: '🏥', market: '🛒', alley: '🌃',
};

/** 진행 중인 구역 이벤트(칩 아래 줄): endAt은 performance.now() 기준 끝 시각 */
export interface CityEventHud { kind: 'truck' | 'sale' | 'live'; endAt: number }

const EVENT_ICON = { truck: '🚚', sale: '🛒', live: '📺' } as const;

/** 구역 이벤트 카드(직업 칩과 따로, 그 아래): 아이콘·제목·남은 시간 한 줄과 짧은 설명 한 줄. 입력은 막지 않는다 */
export function CityEventCard({ event }: { event: CityEventHud | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!event) return;
    const id = window.setInterval(() => tick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, [event]);
  if (!event) return null;
  const sec = Math.max(0, Math.ceil((event.endAt - performance.now()) / 1000));
  return (
    <div className={`city-event city-event-${event.kind}`} role="status">
      <span className="city-event-head">
        <b><span aria-hidden="true">{EVENT_ICON[event.kind]} </span>{t(`city.event_${event.kind}`)}</b>
        <span className="city-event-time">{mmss(sec)}</span>
      </span>
      <span className="city-event-sub">{t(`city.event_${event.kind}Sub`)}</span>
    </div>
  );
}

/** 구역 이름 띠(GTA의 지역명처럼): 다른 구역에 들어가면 화면 아래쪽에 이름과 효과 한 줄을 2.6초 보인다. 같은 띠가 이어서 오면 시간을 새로 센다 */
export function CityDistrictBanner({ banner, reducedMotion, onDone }: {
  banner: { key: number; d: CityDistrict; rule: string } | null; reducedMotion: boolean; onDone: () => void;
}) {
  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(onDone, 2600);
    return () => window.clearTimeout(id);
  }, [banner, onDone]);
  if (!banner) return null;
  const name = t(`city.${banner.d}`);
  return (
    <div key={banner.key} className={`city-district city-d-${banner.d}${reducedMotion ? ' still' : ''}`} role="status" aria-label={t('city.districtAria', { name, rule: banner.rule })}>
      <span className="cd-icon" aria-hidden="true">{DISTRICT_ICON[banner.d]}</span>
      <span className="cd-text" aria-hidden="true">
        <small>{t('city.districtKicker')}</small>
        <b>{name}</b>
        {banner.rule && <span className="cd-rule">{banner.rule}</span>}
      </span>
    </div>
  );
}
