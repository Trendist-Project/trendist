import { useEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';

/** titleExtra: 제목 바로 옆에 두는 버튼 등(예: 키워드 공유) */
interface Props { title: string; onClose(): void; children: ReactNode; className?: string; titleExtra?: ReactNode }

/** 열려 있는 창의 순서. Escape는 맨 위 창만 닫는다(창이 겹쳐도 한꺼번에 닫히지 않게) */
const openStack: symbol[] = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 게임 위에 뜨는 창. 바깥 클릭·ESC·닫기 버튼으로 닫고, 게임은 멈추지 않는다. */
export function Modal({ title, onClose, children, className, titleExtra }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // 게임 화면이 자주 다시 그려져도 포커스가 닫기 버튼으로 다시 튀지 않게, 열 때 한 번만 등록하고 최신 onClose는 ref로 부른다
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const id = Symbol('modal');
    openStack.push(id);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; // 닫으면 여기로 포커스를 돌려준다
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openStack[openStack.length - 1] === id) onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const i = openStack.indexOf(id);
      if (i >= 0) openStack.splice(i, 1);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  // Tab이 창 밖(뒤의 게임 화면)으로 나가지 않게 창 안에서 돌린다
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(sectionRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((el) => el.offsetParent !== null);
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1], active = document.activeElement;
    if (e.shiftKey && (active === first || !sectionRef.current?.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !sectionRef.current?.contains(active))) { e.preventDefault(); first.focus(); }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section ref={sectionRef} onKeyDown={trapTab} className={className ? `modal ${className}` : 'modal'} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <div className="modal-title"><h2>{title}</h2>{titleExtra}</div>
          <button ref={closeRef} className="icon-button" onClick={onClose} aria-label={t('dialogs.close')}>✕</button>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}
