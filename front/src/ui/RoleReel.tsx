import { useEffect, useState } from 'react';
import type { CityRole } from '../game/protocol';
import { t } from '../i18n';
import { playSfx } from '../game/sound';

/** 직업 배정 상태(cityRole 메시지). reason: 리스폰 추첨·근무 교대·경찰 호출, down: 경찰로 쓰러져 시민으로 돌아옴(릴 없이 결과만).
 *  key는 같은 결과가 잇따라 와도 연출을 다시 시작하게 한다 */
export type RoleReason = 'respawn' | 'shift' | 'call';
export interface RoleReelState { role: CityRole; forced: boolean; ms: number; reason: RoleReason; down: boolean; key: number }

// 릴이 넘어가는 간격(ms): 점점 느려지다 멈춘다. 마지막 칸이 결과가 되도록 시작 항목을 맞춘다
const STEPS = [60, 60, 65, 70, 80, 90, 105, 120, 140, 165, 200, 260];
const STEP_SUM = STEPS.reduce((a, b) => a + b, 0);
const LEAD = 200;            // 릴이 돌기 시작하기 전
const MIN_TOTAL = 1200;      // 연출이 너무 짧게 설정돼도 결과는 읽을 수 있게

const other = (r: CityRole): CityRole => (r === 'citizen' ? 'police' : 'citizen');

/**
 * 트렌드 시티 직업 배정 연출: 시민·경찰이 번갈아 넘어가며 느려지다 결과에서 멈추고,
 * 경찰이면 빨강·파랑 경광등, 시민이면 초록 고리가 퍼진다. 총 길이는 서버가 준 ms(보호 시간과 같다).
 * 근무 교대·경찰 호출은 같은 릴을 짧게(서버 ms 1500) 돌린다. 경찰로 쓰러져 돌아왔으면(down) 릴 없이 시민 결과만 보인다.
 * 입력을 막지 않고(pointer-events: none), 결과 문장은 스크린리더가 읽는다.
 */
export function RoleReel({ role, forced, ms, reason = 'respawn', down = false, reducedMotion, onDone }: {
  role: CityRole; forced: boolean; ms: number; reason?: RoleReason; down?: boolean; reducedMotion: boolean; onDone: () => void;
}) {
  const still = reducedMotion || down; // 릴을 돌리지 않고 결과만(움직임을 줄인 설정과 같은 경로)
  // 시작 항목: 칸을 STEPS.length번 넘기면 결과가 되도록 짝수·홀수를 맞춘다
  const [shown, setShown] = useState<CityRole>(still ? role : STEPS.length % 2 === 0 ? role : other(role));
  const [tickKey, setTickKey] = useState(0);
  // 처음엔 잠기지 않은 상태로 붙어서 결과 문장이 나중에 채워진다(라이브 영역이 바뀜을 알아채 읽어 준다)
  const [locked, setLocked] = useState(false);
  // 멈추는 순간의 소리: 경찰은 경보(kill), 시민은 획득음(gain)
  const lock = () => { setLocked(true); playSfx(role === 'police' ? 'kill' : 'gain'); };

  useEffect(() => {
    const timers: number[] = [];
    const total = Math.max(MIN_TOTAL, ms); // 움직임을 줄인 설정도 결과는 같은 시간 동안 보인다(움직임만 뺀다)
    if (still) {
      timers.push(window.setTimeout(lock, 50));
      timers.push(window.setTimeout(onDone, total));
      return () => timers.forEach(clearTimeout);
    }
    const k = Math.min(1, (total * 0.62) / (LEAD + STEP_SUM)); // 연출이 짧으면 릴도 그만큼 빨리 돈다
    let at = LEAD * k;
    STEPS.forEach((d, i) => {
      at += d * k;
      timers.push(window.setTimeout(() => {
        setShown((s) => (i === STEPS.length - 1 ? role : other(s)));
        setTickKey((n) => n + 1);
      }, at));
    });
    timers.push(window.setTimeout(lock, at + 80));
    timers.push(window.setTimeout(onDone, total));
    return () => timers.forEach(clearTimeout);
    // 연출 한 번에 한 번만 돈다(새 추첨은 key가 바뀌어 새로 붙는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const msg = down ? t('city.reelDown') : reason === 'shift' ? t('city.reelShift') : reason === 'call' ? t('city.reelCall')
    : forced ? t('city.reelForced') : role === 'police' ? t('city.reelPolice') : t('city.reelCitizen');
  const label = reason === 'shift' ? t('city.reelShiftLabel') : reason === 'call' ? t('city.reelCallLabel') : t('city.reelLabel');
  return (
    <div className={`role-reel${locked ? ` locked fx-${role}` : ''}`}>
      {locked && !reducedMotion && <span className={role === 'police' ? 'rr-strobe' : 'rr-burst'} aria-hidden="true" />}
      {/* 결과 카드는 화면 가운데(시작 지점에 나타나는 내 원) 위쪽에 띄워 원과 주변이 보이게 한다 */}
      <div className="rr-stack">
      <div className={`rr-box${locked && !reducedMotion ? ' lock' : ''}`}>
        <span className="rr-label">{label}</span>
        <div key={tickKey} className={`rr-item ${shown}${!locked ? ' tick' : ''}`} aria-hidden="true">
          <span className="rr-ico">{shown === 'police' ? '🚓' : '🧑'}</span>
          {t(shown === 'police' ? 'city.cop' : 'city.citizen')}
        </div>
      </div>
      <p className="rr-msg" role="status" aria-live="polite">{locked ? msg : ''}</p>
      </div>
    </div>
  );
}
