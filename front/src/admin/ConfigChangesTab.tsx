import { useCallback, useEffect, useState } from 'react';
import { adminApi, type AdminConfigChange } from '../api/client';
import { successToast } from '../ui/toast';
import { adminConfirm, errMsg } from './format';

const SCOPES: [string, string][] = [['', '전체'], ['SETTING', '밸런스 설정'], ['MONSTER', '몬스터'], ['SKILL', '스킬']];
const SCOPE_LABEL: Record<string, string> = { SETTING: '밸런스 설정', MONSTER: '몬스터', SKILL: '스킬' };
const FIELD_LABEL: Record<string, string> = { value: '값', enabled: '사용 여부', cooldown: '쿨타임(초)', level: '해금 레벨' };
const PAGE = 50;

/** true·false는 켜짐·꺼짐으로 보여 준다 */
const show = (field: string, v: string | null) => (v === null ? '-' : field === 'enabled' ? (v === 'true' ? '켜짐' : '꺼짐') : v);

/** 날짜 묶음 이름: 오늘·어제, 그 밖은 "12월 3일 (수)" */
function dayLabel(iso: string) {
  const d = new Date(iso), now = new Date();
  const key = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (key(d) === key(now)) return '오늘';
  if (key(d) === key(y)) return '어제';
  return d.toLocaleDateString('ko-KR', { year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
}
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** 숫자끼리 바뀌었으면 늘어난·줄어든 양(+10, −50%)을 보인다. 숫자가 아니면 없다 */
function deltaOf(from: string | null, to: string | null): { text: string; up: boolean } | null {
  if (from === null || to === null) return null;
  const a = Number(from), b = Number(to);
  if (!Number.isFinite(a) || !Number.isFinite(b) || from.trim() === '' || to.trim() === '' || a === b) return null;
  const diff = b - a, round = (n: number) => Math.round(n * 100) / 100;
  const pct = a !== 0 ? ` (${diff > 0 ? '+' : '−'}${round(Math.abs(diff / a) * 100)}%)` : '';
  return { text: `${diff > 0 ? '+' : '−'}${round(Math.abs(diff))}${pct}`, up: diff > 0 };
}

/**
 * 설정 변경 이력(13.17): 밸런스 설정·몬스터 설정·스킬 설정을 누가 언제 무엇을 어떤 값에서 어떤 값으로 바꿨는지 최신순으로 보여 주고,
 * 이전 값으로 되돌리거나 변경 이유를 메모로 남긴다. 이후에 값이 또 바뀌었으면 되돌리기 전에 확인을 받는다.
 */
export function ConfigChangesTab() {
  const [scope, setScope] = useState('');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<AdminConfigChange[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((sc: string, query: string) => {
    adminApi.configChanges(sc, query, 0, PAGE).then((r) => { setRows(r); setMore(r.length >= PAGE); setError(null); }).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(() => { const id = setTimeout(() => load(scope, q), 250); return () => clearTimeout(id); }, [scope, q, load]);

  const loadMore = async () => {
    if (!rows || rows.length === 0) return;
    try {
      const r = await adminApi.configChanges(scope, q, rows[rows.length - 1].id, PAGE);
      setRows([...rows, ...r]); setMore(r.length >= PAGE);
    } catch (e) { setError(errMsg(e)); }
  };

  const rollback = async (c: AdminConfigChange) => {
    if (busy) return;
    const f = FIELD_LABEL[c.field] ?? c.field;
    const changedSince = c.currentValue !== null && c.currentValue !== c.newValue;
    const msg = `'${c.target}'의 ${f}을(를) ${show(c.field, c.oldValue)}(으)로 되돌릴까요?`
      + (changedSince ? ` 이 변경 뒤에 값이 ${show(c.field, c.currentValue)}(으)로 또 바뀌었어요. 그래도 덮어써요.` : '')
      + ' 되돌린 것도 새 이력으로 남아요.';
    if (!(await adminConfirm(msg))) return;
    setBusy(true);
    try { await adminApi.rollbackConfigChange(c.id); successToast('되돌렸어요'); load(scope, q); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const saveMemo = async () => {
    if (!editing) return;
    try {
      await adminApi.setConfigChangeMemo(editing.id, editing.text);
      setRows((l) => l?.map((r) => (r.id === editing.id ? { ...r, memo: editing.text.trim() || null } : r)) ?? null);
      setEditing(null);
    } catch (e) { setError(errMsg(e)); }
  };

  // 날짜별로 묶는다(오늘·어제·그 밖은 날짜). 서버가 최신순으로 준다
  const groups: { day: string; items: AdminConfigChange[] }[] = [];
  for (const c of rows ?? []) {
    const day = dayLabel(c.createdAt);
    if (groups.length === 0 || groups[groups.length - 1].day !== day) groups.push({ day, items: [] });
    groups[groups.length - 1].items.push(c);
  }

  return (
    <section className="admin-panel cc-panel">
      <header className="ap-head">
        <div>
          <h2>변경 이력</h2>
          <p>밸런스 설정·몬스터·스킬 설정이 바뀔 때마다 한 줄씩 남아요. 이전 값으로 되돌리거나 왜 바꿨는지 메모를 남길 수 있어요. 되돌려도 새 이력으로 남아요.</p>
        </div>
      </header>
      <div className="set-toolbar cc-toolbar">
        <div className="set-groups" role="group" aria-label="범위">
          {SCOPES.map(([k, label]) => <button key={k} type="button" className={k === scope ? 'on' : ''} aria-pressed={k === scope} onClick={() => setScope(k)}>{label}</button>)}
        </div>
        <label className="cc-search">
          <span aria-hidden="true">🔍</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="대상 이름 검색 (예: dash_seconds, elder_turtle/hp_margin)" aria-label="대상 검색" />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!rows ? <p className="muted">불러오는 중…</p> : rows.length === 0 ? <p className="cc-empty">이력이 없어요.</p> : (
        <div className="cc-days">
          {groups.map((g) => (
            <section key={g.day} className="cc-day" aria-label={g.day}>
              <h3 className="cc-day-head">{g.day}<span>{g.items.length}건</span></h3>
              <ol className="cc-list">
                {g.items.map((c) => {
                  const f = FIELD_LABEL[c.field] ?? c.field;
                  const changedSince = c.currentValue !== null && c.currentValue !== c.newValue;
                  const delta = deltaOf(c.oldValue, c.newValue);
                  const cantRevert = c.oldValue === null || c.currentValue === null;
                  return (
                    <li key={c.id} className={`cc-item scope-${c.scope.toLowerCase()}${c.revertedFromId ? ' is-revert' : ''}`}>
                      <div className="cc-when">
                        <time dateTime={c.createdAt}>{timeOf(c.createdAt)}</time>
                        <span className="cc-scope">{SCOPE_LABEL[c.scope] ?? c.scope}</span>
                      </div>
                      <div className="cc-body">
                        <div className="cc-title">
                          <strong>{c.label ?? c.target}</strong>
                          {c.label && <code>{c.target}</code>}
                          <span className="cc-field">{f}</span>
                          {c.revertedFromId && <span className="cc-badge revert">↩ 되돌림 #{c.revertedFromId}</span>}
                        </div>
                        <div className="cc-change">
                          <span className="cc-old">{show(c.field, c.oldValue)}</span>
                          <span className="cc-arrow" aria-label="에서">→</span>
                          <span className="cc-new">{show(c.field, c.newValue)}</span>
                          {delta && <span className={`cc-delta ${delta.up ? 'up' : 'down'}`}>{delta.text}</span>}
                          {changedSince
                            ? <span className="cc-badge warn" title="이 변경 뒤에 값이 또 바뀌었어요">지금은 {show(c.field, c.currentValue)}</span>
                            : c.currentValue !== null && <span className="cc-badge ok">✓ 적용 중</span>}
                        </div>
                        <div className="cc-meta">
                          <span className="cc-who"><i aria-hidden="true">{(c.adminName ?? '#').slice(0, 1)}</i>{c.adminName ?? `#${c.adminUserId}`}</span>
                          {editing?.id === c.id ? (
                            <span className="cc-memo-edit">
                              <input value={editing.text} maxLength={300} autoFocus placeholder="왜 바꿨는지 적어 두세요"
                                     onChange={(e) => setEditing({ id: c.id, text: e.target.value })}
                                     onKeyDown={(e) => { if (e.key === 'Enter') saveMemo(); if (e.key === 'Escape') setEditing(null); }} aria-label="변경 이유 메모" />
                              <button type="button" className="primary" onClick={saveMemo}>저장</button>
                              <button type="button" onClick={() => setEditing(null)}>취소</button>
                            </span>
                          ) : c.memo ? (
                            <button type="button" className="cc-memo" onClick={() => setEditing({ id: c.id, text: c.memo ?? '' })} title="메모 고치기">“{c.memo}”</button>
                          ) : (
                            <button type="button" className="cc-memo add" onClick={() => setEditing({ id: c.id, text: '' })}>＋ 메모</button>
                          )}
                        </div>
                      </div>
                      <div className="cc-actions">
                        <button type="button" className="cc-revert-btn" disabled={busy || cantRevert} onClick={() => rollback(c)}
                                title={cantRevert ? '이전 값이나 지금 값이 없어 되돌릴 수 없어요' : `${show(c.field, c.oldValue)}(으)로 되돌리기`}>↩ 되돌리기</button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
      {more && <p className="cc-more"><button type="button" onClick={loadMore}>더 보기</button></p>}
    </section>
  );
}
