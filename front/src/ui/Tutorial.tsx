import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { playSfx } from '../game/sound';
import { api } from '../api/client';

/** 첫 입장 튜토리얼(4.43): 이동 → 키워드 추가 → 부딪히기 → 알아두기(구슬·불꽃·무적) 4단계. 끝내거나 건너뛰면 이 브라우저에 기억하고 다시 보이지 않는다 */
const KEY = 'trendist.tutorial';
export function tutorialDone() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function markTutorialDone() { try { localStorage.setItem(KEY, '1'); } catch { /* 무시 */ } }

const FIRST_PLUS = 'trendist.firstPlus';
export function firstPlusSeen() { try { return localStorage.getItem(FIRST_PLUS) === '1'; } catch { return true; } }
export function markFirstPlus() { try { localStorage.setItem(FIRST_PLUS, '1'); } catch { /* 무시 */ } }

export type TutorialEvent = 'plus' | 'fight';
export interface TutorialApi { event: (e: TutorialEvent) => void }

interface Props {
  /** 내 원의 지금 위치(움직였는지 보려고) */
  position: () => { x: number; y: number } | null;
  /** 검색 시트·패널을 연다 */
  onOpenSearch: () => void;
  onClose: () => void;
  /** 부모가 plus·fight 사건을 알릴 때 쓸 함수를 받아 간다 */
  bind: (api: TutorialApi) => void;
  /** 단계가 바뀔 때(3단계에서 가까운 봇을 가리키려고) */
  onStep?: (step: number) => void;
  /** 2단계: 입력칸에 채워 검색할 키워드를 알린다 */
  onFill?: (text: string) => void;
}

const MOVE_PX = 140;
const DONE_MS = 4500; // 완료 카드를 보여 주는 시간(알림 카드와 같은 모양, 남은 시간 막대 포함)

export function Tutorial({ position, onOpenSearch, onClose, bind, onStep, onFill }: Props) {
  const [step, setStep] = useState(1);
  const [finished, setFinished] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const stepRef = useRef(1);
  const closeRef = useRef(onClose); // 부모가 매번 새 함수를 넘겨도 완료 카드의 타이머가 다시 시작되지 않게
  closeRef.current = onClose;
  stepRef.current = step;

  useEffect(() => { onStep?.(step); return () => onStep?.(0); }, [step, onStep]);
  const [picked, setPicked] = useState<string | null>(null); // 서버가 골라 준 짧은 🔥 키워드(없으면 직접 입력)
  const pickedRef = useRef<string | null>(null);
  const [phase, setPhase] = useState(1); // 2단계 안의 순서: 1 검색창에 입력 · 2 검색 · 3 추가
  useEffect(() => { // 2단계: 검색 패널을 열고, 지금 눌러야 할 곳을 화면에서 깜빡이게 한다(data-tutorial-phase)
    if (step !== 2) return;
    const root = document.documentElement;
    onOpenSearch();
    let alive = true;
    let typing = 0;
    api.tutorialKeyword().then((r) => { // 키워드를 2초 동안 한 글자씩 입력칸에 써 준다(검색은 사용자가 직접 누른다)
      if (!alive || !r.text) return;
      const chars = Array.from(r.text), gap = Math.max(40, Math.floor(2000 / chars.length));
      setPicked(r.text);
      let i = 0;
      typing = window.setInterval(() => { i++; onFill?.(chars.slice(0, i).join('')); if (i >= chars.length) window.clearInterval(typing); }, gap);
    }).catch(() => { /* 직접 입력으로 진행 */ });
    root.style.setProperty('--tut-hint-1', JSON.stringify(t('tutorial.hintInput')));
    root.style.setProperty('--tut-hint-2', JSON.stringify(t('tutorial.hintSearch')));
    root.style.setProperty('--tut-hint-3', JSON.stringify(t('tutorial.hintAdd')));
    const id = window.setInterval(() => {
      const card = document.querySelector('.search-row ~ .card');
      const input = document.querySelector<HTMLInputElement>('.search-row input');
      const typed = input?.value.trim() ?? '';
      const n = card ? 3 : pickedRef.current ? (typed === pickedRef.current ? 2 : 1) : typed ? 2 : 1;
      // 골라 준 키워드가 있으면 입력·검색은 자동이라, 카드가 뜰 때까지는 표시 없이 기다린다
      setPhase(n); root.dataset.tutorialPhase = pickedRef.current && n < 2 ? '0' : String(n);
    }, 250);
    root.dataset.tutorialPhase = '1';
    return () => { alive = false; window.clearInterval(typing); window.clearInterval(id); delete root.dataset.tutorialPhase; for (const k of [1, 2, 3]) root.style.removeProperty(`--tut-hint-${k}`); };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  pickedRef.current = picked;
  const go = (n: number) => { stepRef.current = n; setStep(n); };
  useEffect(() => {
    bind({ event: (e) => { if (e === 'plus' && stepRef.current === 2) go(3); else if (e === 'fight' && stepRef.current === 3) go(4); } });
  }, [bind]);
  useEffect(() => { // 1단계: 처음 자리에서 멀어지면 다음으로
    if (step !== 1) return;
    const id = window.setInterval(() => {
      const p = position(); if (!p) return;
      if (!start.current) { start.current = p; return; }
      if (Math.hypot(p.x - start.current.x, p.y - start.current.y) >= MOVE_PX) go(2);
    }, 250);
    return () => window.clearInterval(id);
  }, [step, position]);
  useEffect(() => { // 끝: 축하하고 잠시 뒤 닫는다
    if (step < 5) return;
    setFinished(true); playSfx('levelup'); markTutorialDone(); // 바로 띄운다(결과 알림 카드보다 아래에 놓여 겹치지 않는다)
    const id = window.setTimeout(() => closeRef.current(), DONE_MS);
    return () => window.clearTimeout(id);
  }, [step]);

  const skip = () => { markTutorialDone(); onClose(); };
  return (
    finished ? (
      <div className="orb-reveal tutorial-reveal" role="status" aria-live="polite" style={{ animationDuration: `${DONE_MS}ms` }}>
        <p className="tutorial-reveal-emoji" aria-hidden="true">🎉</p>
        <p className="orb-title">{t('tutorial.done')}</p>
        <p className="orb-keyword"><strong>{t('tutorial.doneSub')}</strong></p>
        <span className="orb-timer" style={{ animationDuration: `${DONE_MS}ms` }} />
      </div>
    ) : (
    <aside className="tutorial" role="status" aria-live="polite">
      {(<>
        <div className="tutorial-head">
          <span className="tutorial-dots" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={n < step ? 'done' : n === step ? 'now' : ''} />)}</span>
          <strong>{t(`tutorial.step${step}`)}</strong>
          <button type="button" className="tutorial-skip" onClick={skip}>{t('tutorial.skip')}</button>
        </div>
        {step === 4 ? (
          <>
            <ul className="tutorial-rules">
              <li><span className="orb-icon" aria-hidden="true">?</span><span>{t('tutorial.rule1')}</span></li>
              <li><span aria-hidden="true">🔥</span><span>{t('tutorial.rule2')}</span></li>
              <li><span aria-hidden="true">🛡️</span><span>{t('tutorial.rule3')}</span></li>
            </ul>
            <button type="button" className="tutorial-go" onClick={() => go(5)} autoFocus>{t('tutorial.ok')}</button>
          </>
        ) : <p>{step === 2 && picked ? t('tutorial.step2DescPick', { kw: picked }) : t(`tutorial.step${step}Desc`)}</p>}
        {step === 2 && (<>
          <ol className="tutorial-sub">{(picked ? [2, 3] : [1, 2, 3]).map((n) => { // 키워드를 써 주는 경우 입력 단계는 보여 주지 않는다
            const cur = picked ? Math.max(phase, 2) : phase;
            return <li key={n} className={n < cur ? 'done' : n === cur ? 'now' : ''}>{t(`tutorial.sub${n}`)}</li>;
          })}</ol>
          <button type="button" className="tutorial-go" onClick={onOpenSearch}>{t('tutorial.openSearch')}</button>
        </>)}
      </>)}
    </aside>
    )
  );
}
