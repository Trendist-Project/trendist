import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminApi, resumeSession,
  type AdminReport, type SanctionKind, type AdminNotice, type AdminNoticeInput, type AdminReportPage, type AdminSetting, type AdminSkill, type AdminShareStats, type AdminStatus,
} from '../api/client';
import { ADMIN_COUNTRIES, getAdminCountry, setAdminCountry } from '../api/adminCountry';
import { RichText } from '../ui/RichText';
import { categoryNameKo, skillNameKo } from '../ui/skillMeta';
import { KeywordsTab } from './KeywordsTab';
import { BulkTab } from './BulkTab';
import { EmergencyTab } from './EmergencyTab';
import { IntegrationsTab } from './IntegrationsTab';
import { DashboardTab } from './DashboardTab';
import { StatsTab } from './StatsTab';
import { SpectateTab } from './SpectateTab';
import { AiCommentsTab } from './AiCommentsTab';
import { UsersTab } from './UsersTab';
import { MonstersTab } from './MonstersTab';
import { ConfigChangesTab } from './ConfigChangesTab';
import { ThemeTab } from './ThemeTab';
import { ALL_ITEMS, Icon, isTab, NAV, type Tab } from './AdminNav';
import { Select } from '../ui/Select';
import { MarkupEditor } from './MarkupEditor';
import { ScheduleSwitch } from './monster/ScheduleSwitch';
import { confirmToast, successToast } from '../ui/toast';
import { adminConfirm, errMsg, fmt } from './format';
import { SkillIcon } from '../ui/SkillIcon';
import { SkillHover, SkillOverview } from './SkillMotionHover';

/**
 * 관리자 페이지(13절, /admin/). 게임과 따로 열고, 로그인한 계정(갱신 토큰)으로 들어온다.
 * 서버가 /api/admin/**를 ROLE_ADMIN(users.role = ADMIN)만 받는다. 권한이 없으면 접근할 수 없다는 문구만 보여 준다.
 */

export function AdminApp() {
  const [status, setStatus] = useState<AdminStatus | null | 'nologin'>(null);
  // 지금 탭은 주소의 #해시에 둔다: 새로고침해도 그 화면에 머물고 뒤로 가기·링크 공유가 된다
  const fromHash = (): Tab => { const h = location.hash.replace(/^#\/?/, ''); return isTab(h) ? h : 'dashboard'; };
  const [tab, setTabState] = useState<Tab>(fromHash);
  const [navOpen, setNavOpen] = useState(false); // 좁은 화면의 메뉴 서랍
  const country = getAdminCountry(); // 바꾸면 새로 읽어 모든 탭이 같은 나라를 본다
  // 대시보드에서 눌러 들어갈 때 사용자 탭에 넘길 값(바로 열 사용자, 필터). key가 바뀌면 사용자 탭을 새로 연다
  const [jump, setJump] = useState<{ userId: number | null; filter: string; key: number }>({ userId: null, filter: 'all', key: 0 });
  const go = (t: string, opts?: { userId?: number; filter?: string }) => {
    if (t === 'users') setJump((j) => ({ userId: opts?.userId ?? null, filter: opts?.filter ?? 'all', key: j.key + 1 }));
    if (isTab(t)) { setTabState(t); if (location.hash !== `#${t}`) history.pushState(null, '', `#${t}`); }
    window.scrollTo({ top: 0 });
  };
  useEffect(() => { const on = () => setTabState(fromHash()); window.addEventListener('popstate', on); return () => window.removeEventListener('popstate', on); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const it = ALL_ITEMS.find((i) => i.id === tab); document.title = `${it?.label ?? '관리자'} · Trendist 관리자`; }, [tab]);
  useEffect(() => { if (!navOpen) return; const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setNavOpen(false); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [navOpen]);

  useEffect(() => {
    resumeSession().then((ok) => {
      if (!ok) { setStatus('nologin'); return; }
      adminApi.status().then(setStatus).catch(() => setStatus('nologin'));
    });
  }, []);

  if (status === null) return <main className="admin"><p className="muted">확인하는 중…</p></main>;
  // 로그인하지 않았거나 관리자가 아니면 이유나 방법을 알려 주지 않고 접근할 수 없다고만 보여 준다
  if (status === 'nologin' || !status.admin) {
    return (
      <main className="admin admin-denied">
        <h1>접근할 수 없는 페이지예요</h1>
        <p><a href="/">게임으로 돌아가기</a></p>
      </main>
    );
  }
  const cur = ALL_ITEMS.find((i) => i.id === tab) ?? ALL_ITEMS[0];
  return (
    <div className="adm-shell">
      <aside className={`adm-side${navOpen ? ' open' : ''}`} aria-label="관리자 메뉴">
        <div className="adm-brand">
          <img src="/logo.png" alt="" width="30" height="30" />
          <div><strong>Trendist</strong><span>관리자</span></div>
          <button type="button" className="adm-iconbtn adm-close" aria-label="메뉴 닫기" onClick={() => setNavOpen(false)}><Icon name="close" /></button>
        </div>
        <nav className="adm-nav">
          {NAV.map((g) => (
            <div className="adm-group" key={g.title}>
              <p className="adm-group-title">{g.title}</p>
              {g.items.map((it) => (
                <a key={it.id} href={`#${it.id}`} className="adm-item" aria-current={tab === it.id ? 'page' : undefined}
                   onClick={(e) => { e.preventDefault(); go(it.id); setNavOpen(false); }}>
                  <Icon name={it.id} /><span>{it.label}</span>
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a className="adm-item" href="/"><Icon name="game" /><span>게임으로 돌아가기</span></a>
        </div>
      </aside>
      {navOpen && <div className="adm-scrim" onClick={() => setNavOpen(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-iconbtn adm-burger" aria-label="메뉴 열기" aria-expanded={navOpen} onClick={() => setNavOpen(true)}><Icon name="menu" /></button>
          <div className="adm-title">
            <span className="adm-crumb">{cur.group}</span>
            <h1>{cur.label}</h1>
            {cur.desc && <p>{cur.desc}</p>}
          </div>
          <div className="adm-top-right">
            <span className="adm-top-label">서버</span>
            <Select size="sm" className="adm-server" menuWidth="auto" aria-label="관리할 서버(나라)" align="end" value={country} options={ADMIN_COUNTRIES.map((c) => ({ value: c, label: c === 'KR' ? 'KR 한국' : 'GLOBAL 글로벌' }))}
                    onChange={(c) => { setAdminCountry(c); location.reload(); }} />
          </div>
        </header>
        <main className="admin adm-content" key={tab}>
          {tab === 'dashboard' && <DashboardTab onGo={go} />}
          {tab === 'stats' && <StatsTab />}
          {tab === 'spectate' && <SpectateTab />}
          {tab === 'users' && <UsersTab key={jump.key} initialUserId={jump.userId} initialFilter={jump.filter} />}
          {tab === 'keywords' && <KeywordsTab />}
          {tab === 'ai' && <AiCommentsTab />}
          {tab === 'add' && <BulkTab />}
          {tab === 'reports' && <ReportsTab onGo={go} />}
          {tab === 'notices' && <NoticesTab />}
          {tab === 'emergency' && <EmergencyTab />}
          {tab === 'share' && <ShareTab />}
          {tab === 'integrations' && <IntegrationsTab />}
          {tab === 'skills' && <SkillsTab />}
          {tab === 'monsters' && <MonstersTab />}
          {tab === 'changes' && <ConfigChangesTab />}
          {tab === 'theme' && <ThemeTab />}
          {tab === 'settings' && <SettingsTab />}
        </main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 신고(13.5)

const REPORT_STATUS: [string, string][] = [['RECEIVED', '접수'], ['RESOLVED', '조치함'], ['REJECTED', '문제없음'], ['', '전체']];
const STATUS_LABEL: Record<string, string> = { RECEIVED: '접수', RESOLVED: '조치함', REJECTED: '문제없음' };

/** 신고 유형별로 먼저 골라 두는 조치(13.5): 채팅은 채팅 정지, 댓글은 댓글 작성 정지 + 댓글 지우기, 플레이어는 제재 없이 */
const ACT_DEFAULT: Record<string, { sanction: SanctionKind | null; days: number | null; del: boolean }> = {
  채팅: { sanction: 'CHAT', days: 1, del: false },
  댓글: { sanction: 'COMMENT', days: 1, del: true },
  플레이어: { sanction: null, days: 1, del: false },
  키워드: { sanction: null, days: 1, del: false },
};
const ACT_SANCTIONS: [SanctionKind | null, string][] = [[null, '제재 없이'], ['CHAT', '💬 채팅 정지'], ['COMMENT', '📝 댓글 작성 정지'], ['UPLOAD', '🎨 그림 저장 정지'], ['BAN', '⛔ 계정 금지']];
const ACT_DAYS: [number | null, string][] = [[1, '1일'], [3, '3일'], [7, '7일'], [30, '30일'], [null, '영구']];

function ReportsTab({ onGo }: { onGo(tab: string, opts?: { userId?: number }): void }) {
  const [status, setStatus] = useState('RECEIVED');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AdminReportPage | null>(null);
  const [sameTarget, setSameTarget] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi.reports(status, page).then((d) => { setData(d); setError(null); }).catch((e) => setError(errMsg(e)));
  }, [status, page]);
  useEffect(load, [load]);

  const decide = async (id: number, s: string) => {
    try {
      const r = await adminApi.setReportStatus(id, s, sameTarget);
      successToast(`${STATUS_LABEL[s]}으로 바꿨어요${r.changed > 1 ? ` (같은 대상 ${r.changed}건)` : ''}`);
      load();
    } catch (e) { setError(errMsg(e)); }
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <section className="admin-panel">
      <div className="admin-filters">
        {REPORT_STATUS.map(([s, label]) => (
          <button key={s} className={status === s ? 'on' : undefined} onClick={() => { setStatus(s); setPage(0); }}>{label}</button>
        ))}
        <span className="muted small">{data ? `${data.total.toLocaleString()}건` : ''}</span>
        <label className={sameTarget ? 'admin-switch on' : 'admin-switch'} title="처리할 때 같은 댓글·채팅·플레이어에 들어온 다른 접수 신고도 같은 결과로 바꿔요">
          <input type="checkbox" role="switch" checked={sameTarget} onChange={(e) => setSameTarget(e.target.checked)} />
          <span className="admin-switch-track" aria-hidden="true"><span /></span>
          <span className="admin-switch-text"><strong>같은 대상 함께 처리</strong><span className="muted">같은 대상의 접수 신고도 같은 결과로</span></span>
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <ul className="admin-reports">
        {data?.items.map((r) => (
          <ReportCard key={r.id} r={r} sameTarget={sameTarget} onDone={load} onDecide={decide} onError={setError} onGo={onGo} />
        ))}
        {data && data.items.length === 0 && <li className="muted">신고가 없어요</li>}
      </ul>
      <div className="admin-pager">
        <button disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>‹ 이전</button>
        <span>{page + 1} / {pages}</span>
        <button disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>다음 ›</button>
      </div>
    </section>
  );
}

/**
 * 신고 한 건(13.5). 접수된 신고는 아래 조치 칸에서 제재 종류·기간·사유를 골라 [제재하고 조치함]을 누르면 그 사람에게 제재를 걸고
 * (댓글이면 지우기도) 바로 조치함으로 넘어간다. 문제가 없으면 [문제없음].
 */
function ReportCard({ r, sameTarget, onDone, onDecide, onError, onGo }: {
  r: AdminReport; sameTarget: boolean; onDone(): void; onDecide(id: number, s: string): void; onError(e: string): void;
  onGo(tab: string, opts?: { userId?: number }): void;
}) {
  const def = ACT_DEFAULT[r.type] ?? { sanction: null, days: 1, del: false };
  const [sanction, setSanction] = useState<SanctionKind | null>(def.sanction);
  const [days, setDays] = useState<number | null>(def.days);
  const [reason, setReason] = useState('');
  const [del, setDel] = useState(def.del && !r.contentDeleted);
  const [busy, setBusy] = useState(false);
  const canSanction = r.targetUserId !== null;
  const isComment = r.type === '댓글';
  const isKeyword = r.type === '키워드';
  const [banKeyword, setBanKeyword] = useState(false); // 키워드 신고: 조치하면서 그 키워드도 금지
  const label = ACT_SANCTIONS.find(([k]) => k === sanction)?.[1] ?? '';

  async function act() {
    const what = [banKeyword ? '키워드 금지' : null, sanction ? `${label.replace(/^\S+\s/, '')} ${days ? `${days}일` : '영구'}` : null, del ? '댓글 지우기' : null].filter(Boolean).join(' + ') || '제재 없이 조치함';
    if (!(await adminConfirm(`${r.targetNickname ?? '대상'}: ${what} — 이렇게 처리하고 조치함으로 넘길까요?`))) return;
    setBusy(true);
    try {
      if (banKeyword && isKeyword) await adminApi.ban(r.targetId, true);
      const res = await adminApi.actReport(r.id, { sanction, days, reason: reason.trim(), deleteContent: del && isComment, sameTarget });
      successToast(`처리했어요: ${what}${res.changed > 1 ? ` (신고 ${res.changed}건 조치함)` : ''}`);
      onDone();
    } catch (e) {
      onError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`report-${r.status}`}>
      <div className="report-head">
        <span className="badge">{r.type}</span>
        <strong>{r.targetNickname ?? '(없어진 대상)'}</strong>
        {r.targetUserId !== null && <button className="link-btn small" onClick={() => onGo('users', { userId: r.targetUserId! })}>사용자 보기 ›</button>}
        <span className="muted small">신고 {r.sameTargetCount}건 · {r.reporterNickname} 신고 · {fmt(r.createdAt)}</span>
        <span className={`report-status ${r.status}`}>{STATUS_LABEL[r.status] ?? r.status}</span>
      </div>
      {r.targetSanctions.length > 0 && (
        <div className="report-sanctions">{r.targetSanctions.map((x) => <span key={x} className="badge danger">{x}</span>)}</div>
      )}
      {r.keywordText && <p className="muted small">키워드: {r.keywordText}</p>}
      {r.content && <blockquote className={r.contentDeleted ? 'deleted' : undefined}>{r.content}{r.contentDeleted ? ' (지운 댓글)' : ''}</blockquote>}
      <p className="small">사유: {r.reason ?? '(없음)'}</p>
      {r.status === 'RECEIVED' ? (
        <div className="report-act">
          <div className="admin-filters">
            <span className="muted small">제재</span>
            {ACT_SANCTIONS.map(([k, l]) => (
              <button key={l} type="button" disabled={!canSanction && k !== null} className={sanction === k ? (k === 'BAN' ? 'on danger-on' : 'on') : undefined}
                      onClick={() => setSanction(k)}>{l}</button>
            ))}
          </div>
          {sanction && (
            <div className="admin-filters">
              <span className="muted small">기간</span>
              {ACT_DAYS.map(([v, l]) => <button key={l} type="button" className={days === v ? 'on' : undefined} onClick={() => setDays(v)}>{l}</button>)}
            </div>
          )}
          {sanction && (
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500}
                   placeholder={`사유(비우면 "신고 #${r.id}(${r.type}): ${r.reason ?? ''}"로 남아요)`} aria-label="제재 사유" />
          )}
          {isComment && !r.contentDeleted && (
            <label className="report-check"><input type="checkbox" checked={del} onChange={(e) => setDel(e.target.checked)} /> 신고된 댓글 지우기(사용자에게 "삭제된 댓글"로 보여요)</label>
          )}
          {isKeyword && (
            <label className="report-check"><input type="checkbox" checked={banKeyword} onChange={(e) => setBanKeyword(e.target.checked)} /> 이 키워드를 금지하기(금지어가 들어 있는 키워드도 함께 막혀요)</label>
          )}
          <div className="admin-actions">
            <button className="danger" disabled={busy} onClick={act}>{banKeyword ? '키워드 금지하고 조치함' : sanction || del ? '제재하고 조치함' : '조치함(제재 없이)'}</button>
            <button disabled={busy} onClick={() => onDecide(r.id, 'REJECTED')}>문제없음</button>
          </div>
        </div>
      ) : (
        <div className="admin-actions">
          <button onClick={() => onDecide(r.id, 'RECEIVED')}>접수로 되돌리기</button>
          <span className="muted small">걸린 제재는 사용자 탭에서 풀 수 있어요</span>
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- 공유 통계(13.8)

const SHARE_SORTS: [string, string][] = [['views', '조회순'], ['plays', '클릭순'], ['createdAt', '최신순']];

function ShareTab() {
  const [sort, setSort] = useState('views');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AdminShareStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.shareStats(sort, page).then((d) => { setData(d); setError(null); }).catch((e) => setError(errMsg(e)));
  }, [sort, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  const rate = data && data.views > 0 ? `${((data.plays / data.views) * 100).toFixed(1)}%` : '-';

  return (
    <section className="admin-panel">
      <header className="ap-head">
        <div>
          <h2>카드 공유</h2>
          <p>같은 방문자는 카드마다 하루 1번만 세고, 메신저 미리보기 크롤러는 세지 않아요.</p>
        </div>
      </header>
      <div className="admin-stat-row">
        <div className="admin-stat"><span>만든 카드</span><strong>{data?.cards.toLocaleString() ?? '-'}</strong><em>오늘 {data?.cardsToday.toLocaleString() ?? 0}</em></div>
        <div className="admin-stat"><span>조회</span><strong>{data?.views.toLocaleString() ?? '-'}</strong><em>공유 페이지를 연 사람</em></div>
        <div className="admin-stat"><span>[플레이 하러 가기]</span><strong>{data?.plays.toLocaleString() ?? '-'}</strong><em>게임으로 들어온 사람</em></div>
        <div className="admin-stat highlight"><span>클릭률</span><strong>{rate}</strong><em>클릭 ÷ 조회</em></div>
      </div>
      <div className="seg" role="tablist" aria-label="정렬">
        {SHARE_SORTS.map(([v, l]) => (
          <button key={v} role="tab" aria-selected={sort === v} className={sort === v ? 'on' : undefined} onClick={() => { setSort(v); setPage(0); }}>{l}</button>
        ))}
      </div>
      {error && <p className="ap-note error" role="alert">{error}</p>}
      <div className="admin-table-wrap">
        <table className="admin-table share-table">
          <thead><tr><th>닉네임 <span className="muted small">(공유한 때)</span></th><th className="num">조회</th><th className="num">클릭</th><th className="num">클릭률</th><th>만든 때</th><th></th></tr></thead>
          <tbody>
            {data?.items.map((c) => {
              const r = c.views > 0 ? Math.min(100, (c.plays / c.views) * 100) : 0;
              return (
                <tr key={c.code}>
                  <td><strong>{c.nickname}</strong></td>
                  <td className="num">{c.views.toLocaleString()}</td>
                  <td className="num">{c.plays.toLocaleString()}</td>
                  <td className="num"><span className="rate-cell"><span className="rate-bar"><i style={{ width: `${r}%` }} /></span>{c.views > 0 ? `${r.toFixed(0)}%` : '-'}</span></td>
                  <td className="muted">{fmt(c.createdAt)}</td>
                  <td className="act"><a className="open-link" href={c.url} target="_blank" rel="noreferrer">열기 ↗</a></td>
                </tr>
              );
            })}
            {data && data.items.length === 0 && <tr><td colSpan={6} className="muted empty-cell">아직 만든 카드가 없어요</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="admin-pager">
        <button disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>‹ 이전</button>
        <span>{page + 1} / {pages}</span>
        <button disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>다음 ›</button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 설정(13.3)

/**
 * 스킬 설정(13.3, 4.33): 스킬마다 쿨타임·해금 레벨·사용 여부를 따로 고친다. 저장하면 바로 DB에 들어가고 게임 방에는 1초 안에 반영된다.
 * 카드마다 −/＋로 조금씩 바꾸거나 직접 입력하고(범위를 벗어나면 그 자리에서 알려 저장을 막는다), 바꾼 카드는 노랗게 표시한다.
 * [모두 저장]으로 바뀐 것을 한꺼번에 저장하고, 사용 여부는 스위치로 바로 바뀐다(끌 때는 한 번 묻는다).
 */
const COOLDOWN_MAX = 3600, LEVEL_MAX = 100;
const keyLabel = (code: string) => code.replace(/^Digit/, '').replace(/^Key/, '');
type SkillDraft = { cd?: string; lv?: string };

function checkCooldown(v: string): string | null {
  if (v.trim() === '') return '쿨타임을 입력해 주세요';
  const n = Number(v);
  if (Number.isNaN(n)) return '숫자로 입력해 주세요';
  if (n < 0 || n > COOLDOWN_MAX) return `0~${COOLDOWN_MAX}초로 정해 주세요`;
  return null;
}
function checkLevel(v: string): string | null {
  if (v.trim() === '') return '해금 레벨을 입력해 주세요';
  const n = Number(v);
  if (!Number.isInteger(n)) return '정수로 입력해 주세요';
  if (n < 1 || n > LEVEL_MAX) return `1~${LEVEL_MAX}레벨로 정해 주세요`;
  return null;
}

function SkillsTab() {
  const [items, setItems] = useState<AdminSkill[] | null>(null);
  const [draft, setDraft] = useState<Record<string, SkillDraft>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminApi.skills().then(setItems).catch(() => setItems([])); }, []);

  const valueOf = (s: AdminSkill) => { const d = draft[s.code] ?? {}; return { cd: d.cd ?? String(s.cooldownSeconds), lv: d.lv ?? String(s.requiredLevel) }; };
  const errorsOf = (s: AdminSkill) => { const v = valueOf(s); return { cd: checkCooldown(v.cd), lv: checkLevel(v.lv) }; };
  const changedOf = (s: AdminSkill) => { const v = valueOf(s); return Number(v.cd) !== s.cooldownSeconds || Number(v.lv) !== s.requiredLevel; };
  const dirty = (items ?? []).filter(changedOf);
  const blocked = dirty.filter((s) => { const e = errorsOf(s); return e.cd || e.lv; });

  const set = (code: string, patch: SkillDraft) => setDraft((d) => ({ ...d, [code]: { ...d[code], ...patch } }));
  const step = (s: AdminSkill, field: 'cd' | 'lv', delta: number) => {
    const cur = Number(valueOf(s)[field]);
    const base = Number.isNaN(cur) ? 0 : cur;
    const next = field === 'cd' ? Math.min(COOLDOWN_MAX, Math.max(0, Math.round((base + delta) * 100) / 100)) : Math.min(LEVEL_MAX, Math.max(1, Math.round(base + delta)));
    set(s.code, { [field]: String(next) });
  };
  const revert = (code: string) => { setDraft((d) => { const n = { ...d }; delete n[code]; return n; }); setMsg((m) => { const { [code]: _, ...rest } = m; return rest; }); };

  const patch = async (s: AdminSkill, body: { cooldownSeconds?: number; requiredLevel?: number; enabled?: boolean }): Promise<boolean> => {
    try {
      const updated = await adminApi.updateSkill(s.code, body);
      setItems((l) => l?.map((x) => (x.code === s.code ? updated : x)) ?? null);
      revert(s.code);
      return true;
    } catch (e) {
      setMsg((m) => ({ ...m, [s.code]: errMsg(e) }));
      return false;
    }
  };
  const saveOne = async (s: AdminSkill) => {
    const v = valueOf(s), e = errorsOf(s);
    if (e.cd || e.lv) return;
    const body: { cooldownSeconds?: number; requiredLevel?: number } = {};
    if (Number(v.cd) !== s.cooldownSeconds) body.cooldownSeconds = Number(v.cd);
    if (Number(v.lv) !== s.requiredLevel) body.requiredLevel = Number(v.lv);
    if (await patch(s, body)) successToast(`${skillNameKo(s.code)} 설정을 저장했어요(1초 안에 게임에 반영)`);
  };
  const saveAll = async () => {
    if (busy || blocked.length > 0) return;
    setBusy(true);
    let ok = 0;
    for (const s of dirty) {
      const v = valueOf(s), body: { cooldownSeconds?: number; requiredLevel?: number } = {};
      if (Number(v.cd) !== s.cooldownSeconds) body.cooldownSeconds = Number(v.cd);
      if (Number(v.lv) !== s.requiredLevel) body.requiredLevel = Number(v.lv);
      if (await patch(s, body)) ok++;
    }
    setBusy(false);
    if (ok > 0) successToast(`스킬 ${ok}개를 저장했어요(1초 안에 게임에 반영)`);
  };
  // 모든 스킬의 입력칸을 시더의 기본값으로 채운다. 바로 저장하지 않는다: 현재 값과 다른 스킬만 "바뀐 칸"(저장하지 않은 변경)으로 표시되어
  // 어디가 바뀌는지 보고 [모두 저장]으로 저장하거나 [모두 되돌리기]로 취소할 수 있다. 사용 여부는 건드리지 않는다
  const atDefaults = (items ?? []).every((s) => s.cooldownSeconds === s.defaultCooldown && s.requiredLevel === s.defaultRequiredLevel);
  const fillDefaults = () => {
    const list = items ?? [];
    setDraft(Object.fromEntries(list.map((s) => [s.code, { cd: String(s.defaultCooldown), lv: String(s.defaultRequiredLevel) }])));
    setMsg({});
    const n = list.filter((s) => s.cooldownSeconds !== s.defaultCooldown || s.requiredLevel !== s.defaultRequiredLevel).length;
    successToast(n > 0 ? `기본값과 다른 스킬 ${n}개를 기본값으로 채웠어요. 확인하고 저장하세요` : '모든 스킬이 이미 기본값이에요');
  };
  // 테스트용: 모든 스킬을 쿨타임 1초·해금 레벨 1로 채운다(기본값 버튼처럼 칸만 채우고, 확인한 뒤 [모두 저장]으로 저장한다)
  const fillTest = () => {
    const list = items ?? [];
    setDraft(Object.fromEntries(list.map((s) => [s.code, { cd: '1', lv: '1' }])));
    setMsg({});
    const n = list.filter((s) => s.cooldownSeconds !== 1 || s.requiredLevel !== 1).length;
    successToast(n > 0 ? `스킬 ${n}개를 쿨타임 1초·해금 레벨 1로 채웠어요. 확인하고 저장하세요` : '모든 스킬이 이미 쿨타임 1초·해금 레벨 1이에요');
  };
  const toggle = async (s: AdminSkill, on: boolean) => {
    if (!on && !(await confirmToast(`${skillNameKo(s.code)} 스킬을 끌까요? 게임의 스킬 목록에서 빠지고 서버도 이 스킬을 받지 않아요.`))) return;
    if (await patch(s, { enabled: on })) successToast(`${skillNameKo(s.code)} 스킬을 ${on ? '켰어요' : '껐어요'}`);
  };

  const [view, setView] = useState<'settings' | 'preview'>('settings'); // 설정 목록 / 전체 스킬 모션 미리보기
  const [catFilter, setCatFilter] = useState<string>(''); // 종류 필터: '' = 전체, ATTACK·DEFENSE·CC·UTILITY
  const cats = ['ATTACK', 'DEFENSE', 'CC', 'UTILITY'];
  const countOf = (c: string) => (items ?? []).filter((s) => s.category === c).length;
  const sorted = [...(items ?? [])].filter((s) => !catFilter || s.category === catFilter); // 서버가 준 정렬 순서(sort_order) 그대로 보여 준다
  return (
    <section className="admin-panel">
      <header className="ap-head">
        <div>
          <h2>스킬 설정</h2>
          <p>스킬마다 쿨타임과 해금 레벨을 따로 고쳐요. 저장하면 게임 방에는 1초 안에 반영돼요. 사용을 끄면 스킬 목록에서 빠지고 서버도 그 스킬을 받지 않아요. 키·아이콘·효과 범위는 코드·설정 탭에서 바꿔요.</p>
        </div>
        {items && <span className="ap-total" role="status"><strong>{items.length}</strong>개</span>}
      </header>
      <div className="admin-chip-filter sk-view" role="tablist" aria-label="스킬 화면">
        <button type="button" role="tab" aria-selected={view === 'settings'} className={view === 'settings' ? 'on' : undefined} onClick={() => setView('settings')}>설정</button>
        <button type="button" role="tab" aria-selected={view === 'preview'} className={view === 'preview' ? 'on' : undefined} onClick={() => setView('preview')}>전체 모션 미리보기</button>
      </div>
      {view === 'preview' ? <SkillOverview items={items} /> : (<>
      <div className="set-toolbar sk-toolbar">
        {dirty.length > 0
          ? <span className="set-dirty-note" role="status">저장하지 않은 변경 {dirty.length}개{blocked.length > 0 ? ` · 입력을 고쳐야 저장돼요(${blocked.length}개)` : ''}</span>
          : <span className="muted small">바꾸면 여기에 표시돼요</span>}
        <span className="sk-toolbar-actions">
          <button type="button" disabled={items === null || (atDefaults && dirty.length === 0) || busy} onClick={fillDefaults}>전체 기본값으로</button>
          <button type="button" disabled={items === null || busy} onClick={fillTest} title="테스트용: 모든 스킬을 쿨타임 1초, 해금 레벨 1로 채워요(저장해야 적용돼요)">전체 테스트 값으로</button>
          <button type="button" disabled={dirty.length === 0 || busy} onClick={() => dirty.forEach((s) => revert(s.code))}>모두 되돌리기</button>
          <button type="button" className={dirty.length > 0 ? 'primary' : undefined} disabled={dirty.length === 0 || blocked.length > 0 || busy} onClick={saveAll}>
            {busy ? '저장 중…' : `모두 저장${dirty.length > 0 ? ` (${dirty.length})` : ''}`}
          </button>
        </span>
      </div>
      {items !== null && (
        <div className="admin-chip-filter sk-filter" role="group" aria-label="스킬 종류">
          <span className="admin-chip-label">종류</span>
          {['', ...cats].map((c) => {
            const on = catFilter === c;
            return (
              <button key={c || 'all'} type="button" className={`sort-chip${on ? ' active' : ''}`} aria-pressed={on} onClick={() => setCatFilter(c)}>
                {c ? categoryNameKo(c) : '전체'} <span className="chip-count">{c ? countOf(c) : items.length}</span>
              </button>
            );
          })}
        </div>
      )}
      {items === null ? <p className="muted">불러오는 중…</p> : sorted.length === 0 ? <p className="muted">이 종류의 스킬이 없어요</p> : (
        <ul className="sk-list">
          {sorted.map((s) => {
            const v = valueOf(s), e = errorsOf(s), changed = changedOf(s);
            const name = skillNameKo(s.code);
            return (
              <li key={s.code} className={`sk-card${changed ? ' dirty' : ''}${s.enabled ? '' : ' off'}`}>
                <div className="sk-head">
                  <SkillHover code={s.code}><span className="sk-icon"><SkillIcon code={s.code} /></span></SkillHover>
                  <div className="sk-title">
                    <strong>{name}</strong>
                    <span className="sk-sub"><code>{s.code}</code><span className={`sk-cat cat-${s.category.toLowerCase()}`}>{categoryNameKo(s.category)}</span>{s.defaultKey && <kbd>{keyLabel(s.defaultKey)}</kbd>}</span>
                  </div>
                  <label className="sk-switch" title={s.enabled ? '사용 중 — 끄면 게임에서 빠져요' : '꺼짐 — 켜면 게임에 나와요'}>
                    <input type="checkbox" role="switch" checked={s.enabled} onChange={(ev) => void toggle(s, ev.target.checked)} aria-label={`${name} 사용`} />
                    <span className="sk-track" aria-hidden="true"><i /></span>
                    <span className="sk-switch-text">{s.enabled ? '사용' : '꺼짐'}</span>
                  </label>
                </div>
                <div className="sk-fields">
                  <div className={`sk-field${e.cd ? ' bad' : ''}`}>
                    <label htmlFor={`cd-${s.code}`}>쿨타임</label>
                    <div className="sk-stepper">
                      <input id={`cd-${s.code}`} value={v.cd} inputMode="decimal" onChange={(ev) => set(s.code, { cd: ev.target.value })}
                             onKeyDown={(ev) => { if (ev.key === 'Enter') void saveOne(s); }} aria-invalid={!!e.cd} />
                      <button type="button" onClick={() => step(s, 'cd', 1)} aria-label={`${name} 쿨타임 1초 늘리기`}>＋</button>
                      <button type="button" onClick={() => step(s, 'cd', -1)} aria-label={`${name} 쿨타임 1초 줄이기`}>−</button>
                      <span className="sk-unit">초</span>
                    </div>
                    <div className="sk-hint">
                      {e.cd ? <span className="error small">{e.cd}</span> : (
                        <>
                          <button type="button" className="set-reset" onClick={() => set(s.code, { cd: '0' })}>없음(0)</button>
                          {s.cooldownSeconds !== s.defaultCooldown && <button type="button" className="set-reset" onClick={() => set(s.code, { cd: String(s.defaultCooldown) })}>기본 {s.defaultCooldown}초로</button>}
                        </>
                      )}
                    </div>
                  </div>
                  <div className={`sk-field${e.lv ? ' bad' : ''}`}>
                    <label htmlFor={`lv-${s.code}`}>해금 레벨</label>
                    <div className="sk-stepper">
                      <input id={`lv-${s.code}`} value={v.lv} inputMode="numeric" onChange={(ev) => set(s.code, { lv: ev.target.value })}
                             onKeyDown={(ev) => { if (ev.key === 'Enter') void saveOne(s); }} aria-invalid={!!e.lv} />
                      <button type="button" onClick={() => step(s, 'lv', 1)} aria-label={`${name} 해금 레벨 올리기`}>＋</button>
                      <button type="button" onClick={() => step(s, 'lv', -1)} aria-label={`${name} 해금 레벨 내리기`}>−</button>
                      <span className="sk-unit">레벨</span>
                    </div>
                    <div className="sk-hint">{e.lv ? <span className="error small">{e.lv}</span> : (<><span className="muted small">{s.requiredLevel <= 1 && Number(v.lv) <= 1 ? '처음부터 쓸 수 있어요' : ''}</span>{Number(v.lv) !== s.defaultRequiredLevel && <button type="button" className="set-reset" onClick={() => set(s.code, { lv: String(s.defaultRequiredLevel) })}>기본 {s.defaultRequiredLevel}레벨로</button>}</>)}</div>
                  </div>
                </div>
                <div className="sk-foot">
                  <span className="muted small">수정 {fmt(s.updatedAt)}</span>
                  {msg[s.code] && <span className="error small" role="alert">{msg[s.code]}</span>}
                  <span className="sk-foot-actions">
                    <button type="button" disabled={!changed || busy} onClick={() => revert(s.code)}>되돌리기</button>
                    <button type="button" className={changed ? 'primary' : undefined} disabled={!changed || !!e.cd || !!e.lv || busy} onClick={() => void saveOne(s)}>저장</button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </>)}
    </section>
  );
}

/** "3분 전"·"2시간 전"·"5일 전"처럼 지금부터 얼마나 지났는지(30일이 넘으면 날짜) */
function ago(iso: string | null) {
  if (!iso) return '-';
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return '방금';
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
  if (sec < 86400 * 30) return `${Math.floor(sec / 86400)}일 전`;
  return fmt(iso);
}

/**
 * 게임 설정(13.3): 왼쪽 그룹 목록(PC) | 검색·"기본값과 다른 것만" 필터 | 그룹별 설정 카드(설명이 제목, 코드 이름, 기본값과 다름 배지,
 * 단위가 붙은 입력칸과 범위 막대, 기본값으로·저장) | 저장하지 않은 변경이 있으면 아래에 따라오는 [모두 저장]·[모두 취소] 줄.
 */
function SettingsTab() {
  const [items, setItems] = useState<AdminSetting[] | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [filter, setFilter] = useState('');
  const [group, setGroup] = useState<string | null>(null); // 고른 그룹(없으면 전체)
  const [changedOnly, setChangedOnly] = useState(false); // 기본값과 다른 것만
  const [savingAll, setSavingAll] = useState(false);

  useEffect(() => { adminApi.settings().then(setItems).catch(() => setItems([])); }, []);

  /** 한 설정 저장. quiet면 알림을 띄우지 않는다(모두 저장) */
  const save = async (s: AdminSetting, direct?: string, quiet = false) => {
    const value = direct ?? draft[s.name];
    if (value === undefined || value === s.value) return true;
    try {
      const updated = await adminApi.updateSetting(s.name, value);
      setItems((list) => list?.map((x) => (x.name === s.name ? updated : x)) ?? null);
      setDraft((d) => { const n = { ...d }; delete n[s.name]; return n; });
      setMsg((m) => { const { [s.name]: _, ...rest } = m; return rest; });
      if (!quiet) successToast(`${s.description || s.name} 값을 저장했어요(바로 반영)`);
      return true;
    } catch (e) {
      setMsg((m) => ({ ...m, [s.name]: { ok: false, text: errMsg(e) } }));
      return false;
    }
  };

  const isDirty = (s: AdminSetting) => draft[s.name] !== undefined && draft[s.name] !== s.value;
  const differs = (s: AdminSetting) => s.defaultValue != null && Number(s.value) !== Number(s.defaultValue);
  const dirtyList = (items ?? []).filter(isDirty);
  const saveAll = async () => {
    if (savingAll || dirtyList.length === 0) return;
    setSavingAll(true);
    let ok = 0;
    for (const s of dirtyList) if (await save(s, undefined, true)) ok++;
    setSavingAll(false);
    if (ok > 0) successToast(`${ok}개를 저장했어요(바로 반영)`);
  };

  const q = filter.trim().toLowerCase();
  const matched = (items ?? []).filter((s) => (!q || s.name.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q)) && (!changedOnly || differs(s) || isDirty(s)));
  const groupNames = [...new Set((items ?? []).map((s) => s.group))]; // 서버가 그룹 순서대로 준다
  const countOf = (g: string) => matched.filter((s) => s.group === g).length;
  const shown = group ? matched.filter((s) => s.group === group) : matched;
  const dirtyOf = (list: AdminSetting[]) => list.filter(isDirty).length;
  const changedCount = (items ?? []).filter(differs).length;
  const onOff = (s: AdminSetting) => s.type === 'INT' && Number(s.min) === 0 && Number(s.max) === 1;

  const row = (s: AdminSetting) => {
    const v = draft[s.name] ?? s.value;
    const dirty = isDirty(s);
    const isDefault = s.defaultValue != null && Number(v) === Number(s.defaultValue);
    const min = Number(s.min), max = Number(s.max), num = Number(v), def = Number(s.defaultValue);
    const ranged = !onOff(s) && Number.isFinite(min) && Number.isFinite(max) && max > min;
    const pos = (x: number) => `${Math.max(0, Math.min(100, ((x - min) / (max - min)) * 100))}%`;
    const out = ranged && Number.isFinite(num) && (num < min || num > max);
    return (
      <li key={s.name} className={`set-row${dirty ? ' dirty' : ''}${differs(s) && !dirty ? ' changed' : ''}`}>
        <div className="set-info">
          <div className="set-title">
            <strong>{s.description || s.name}</strong>
          </div>
          <div className="set-sub">
            <code>{s.name}</code>
            {differs(s) && <span className="set-badge changed" title="운영 중 바꾼 값">기본값과 다름 · 기본 {s.defaultValue}{s.unit ? ` ${s.unit}` : ''}</span>}
            {dirty && <span className="set-badge dirty">저장 안 함</span>}
            <span className="set-ago" title={fmt(s.updatedAt)}>{ago(s.updatedAt)} 수정</span>
          </div>
        </div>
        <div className="set-edit-col">
          {onOff(s) ? ( // 0·1 정수 설정(켜기/끄기)은 스위치: 누르면 바로 저장한다
            <ScheduleSwitch enabled={s.value === '1'} label={s.value === '1' ? '켜짐' : '꺼짐'} title={s.value === '1' ? '누르면 꺼요(바로 반영)' : '누르면 켜요(바로 반영)'}
                            onChange={(on) => { void save(s, on ? '1' : '0'); }} />
          ) : (<>
            <form className="set-edit" onSubmit={(e: FormEvent) => { e.preventDefault(); void save(s); }}>
              <label className={`set-input${out ? ' bad' : ''}`}>
                <input value={v} inputMode="decimal" onChange={(e) => setDraft((d) => ({ ...d, [s.name]: e.target.value }))}
                       onKeyDown={(e) => { if (e.key === 'Escape') setDraft((d) => { const n = { ...d }; delete n[s.name]; return n; }); }}
                       aria-label={`${s.description || s.name} 값${s.unit ? `(${s.unit})` : ''}`} />
                {s.unit && <span className="set-unit" aria-hidden="true">{s.unit}</span>}
              </label>
              {s.defaultValue != null && !isDefault && (
                <button type="button" className="set-reset" title={`기본값 ${s.defaultValue}${s.unit ? ` ${s.unit}` : ''}으로 되돌리기(저장해야 반영)`}
                        onClick={() => setDraft((d) => ({ ...d, [s.name]: s.defaultValue as string }))}>↺</button>
              )}
              <button type="submit" className={dirty ? 'primary set-save' : 'set-save'} disabled={!dirty}>저장</button>
            </form>
            {ranged && (
              <div className="set-range" title={`범위 ${s.min} ~ ${s.max}${s.unit ? ` ${s.unit}` : ''}${s.type === 'INT' ? ' · 정수' : ''}`}>
                <span className="sr-min">{s.min}</span>
                <span className="sr-track" aria-hidden="true">
                  {Number.isFinite(def) && <i className="sr-def" style={{ left: pos(def) }} />}
                  {Number.isFinite(num) && <i className="sr-now" style={{ left: pos(num) }} />}
                </span>
                <span className="sr-max">{s.max}</span>
              </div>
            )}
          </>)}
          {msg[s.name] && <div className={msg[s.name].ok ? 'ok small' : 'error small'}>{msg[s.name].text}</div>}
        </div>
      </li>
    );
  };

  return (
    <section className="admin-panel set-panel">
      <header className="ap-head">
        <div>
          <h2>게임 설정</h2>
          <p>저장하면 서버가 바로 읽고, 게임 방에는 1초 안에 반영돼요. 범위를 벗어난 값은 저장되지 않아요. 모든 변경은 [변경 이력]에 남아 되돌릴 수 있어요.</p>
        </div>
        {items && <span className="ap-total" role="status"><strong>{shown.length}</strong>{filter || group || changedOnly ? ` / ${items.length}` : ''}개</span>}
      </header>
      <div className="set-toolbar">
        <label className="set-search">
          <span aria-hidden="true">🔍</span>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="이름·설명으로 찾기 (예: 세이프존, dash)" aria-label="설정 찾기" />
          {filter && <button type="button" className="set-clear" onClick={() => setFilter('')} aria-label="검색어 지우기">✕</button>}
        </label>
        <button type="button" className={`set-filter${changedOnly ? ' on' : ''}`} aria-pressed={changedOnly} onClick={() => setChangedOnly((v) => !v)}>
          기본값과 다른 것만 <span>{changedCount}</span>
        </button>
      </div>
      <div className="set-layout">
        {items && groupNames.length > 1 && (
          <nav className="set-nav" aria-label="설정 그룹">
            <button type="button" aria-current={group === null} className={group === null ? 'on' : undefined} onClick={() => setGroup(null)}>전체 <span>{matched.length}</span></button>
            {groupNames.map((g) => {
              const n = countOf(g), d = dirtyOf((items ?? []).filter((s) => s.group === g));
              return (
                <button key={g} type="button" aria-current={group === g} className={group === g ? 'on' : undefined} disabled={n === 0}
                        onClick={() => setGroup(group === g ? null : g)}>
                  {g}<span>{n}</span>{d > 0 && <i className="set-dot" title="저장하지 않은 변경이 있어요" />}
                </button>
              );
            })}
          </nav>
        )}
        <div className="set-main">
          {groupNames.filter((g) => shown.some((s) => s.group === g)).map((g) => {
            const list = shown.filter((s) => s.group === g);
            const d = dirtyOf(list);
            return (
              <details key={g} className="set-group" open>
                <summary><h3>{g}</h3><span className="set-count">{list.length}개</span>{d > 0 && <span className="set-dirty-note">변경 {d}개</span>}</summary>
                <ul className="set-list">{list.map(row)}</ul>
              </details>
            );
          })}
          {items && shown.length === 0 && <div className="ap-empty">{changedOnly ? '기본값과 다른 설정이 없어요' : '찾는 설정이 없어요'}</div>}
        </div>
      </div>
      {dirtyList.length > 0 && (
        <div className="set-savebar" role="region" aria-label="저장하지 않은 변경">
          <span><b>{dirtyList.length}</b>개를 바꿨어요 · 아직 저장하지 않았어요</span>
          <button type="button" onClick={() => setDraft({})} disabled={savingAll}>모두 취소</button>
          <button type="button" className="primary" onClick={() => { void saveAll(); }} disabled={savingAll}>{savingAll ? '저장 중…' : '모두 저장'}</button>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- 공지(4.16)

const NOTICE_TITLE_MAX = 50, NOTICE_BODY_MAX = 5000;
const EMPTY_NOTICE: AdminNoticeInput = { title: '', body: '', titleEn: '', bodyEn: '', pinned: false, popupEnabled: true, popupDays: 7 };
const chars = (s: string) => [...s].length; // 서버와 같이 글자(코드 포인트) 수로 센다

/** 공지 쓰기·수정·삭제. 본문은 게임의 공지 창과 같은 모양으로 미리 본다(문단, `- ` 목록, **굵게** 등). */
function NoticesTab() {
  const [list, setList] = useState<AdminNotice[] | null>(null);
  const [form, setForm] = useState<AdminNoticeInput>(EMPTY_NOTICE);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const load = useCallback(() => { adminApi.notices().then(setList).catch((e) => setMessage({ text: errMsg(e), ok: false })); }, []);
  useEffect(load, [load]);

  const titleLen = chars(form.title.trim()), bodyLen = chars(form.body.trim());
  const valid = titleLen >= 1 && titleLen <= NOTICE_TITLE_MAX && bodyLen >= 1 && bodyLen <= NOTICE_BODY_MAX
    && (!form.popupEnabled || (form.popupDays !== null && form.popupDays >= 1 && form.popupDays <= 90));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true); setMessage(null);
    try {
      // 영어판은 비우면 null(영어 사용자에게는 한국어가 대신 보인다)
      const input: AdminNoticeInput = { ...form, titleEn: form.titleEn?.trim() || null, bodyEn: form.bodyEn?.trim() || null };
      if (editing === null) await adminApi.createNotice(input); else await adminApi.updateNotice(editing, input);
      successToast(editing === null ? '공지를 올렸어요' : '공지를 수정했어요');
      setForm(EMPTY_NOTICE); setEditing(null);
      load();
    } catch (err) {
      setMessage({ text: errMsg(err), ok: false });
    } finally {
      setBusy(false);
    }
  }

  function startEdit(n: AdminNotice) {
    setEditing(n.id);
    setForm({ title: n.title, body: n.body, titleEn: n.titleEn ?? '', bodyEn: n.bodyEn ?? '', pinned: n.pinned, popupEnabled: n.popupEnabled, popupDays: n.popupDays ?? 7 });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      await adminApi.deleteNotice(id);
      if (editing === id) { setEditing(null); setForm(EMPTY_NOTICE); }
      successToast('공지를 삭제했어요');
      load();
    } catch (err) {
      setMessage({ text: errMsg(err), ok: false });
    } finally {
      setBusy(false); setConfirmDelete(null);
    }
  }

  const popupState = (n: AdminNotice) => !n.popupEnabled || !n.popupUntil ? null
    : new Date(n.popupUntil).getTime() > Date.now() ? { on: true, text: `팝업 중 · ${fmt(n.popupUntil)}까지` } : { on: false, text: '팝업 끝남' };
  const editingNotice = editing === null ? null : list?.find((n) => n.id === editing) ?? null;

  function cancelEdit() { setEditing(null); setForm(EMPTY_NOTICE); setMessage(null); }

  return (
    <section className="admin-panel notice-admin">
      <form className={editing === null ? 'notice-form' : 'notice-form editing'} onSubmit={submit}>
        <div className="notice-form-head">
          <h2>{editing === null ? '✍️ 새 공지 쓰기' : '✏️ 공지 수정'}</h2>
          {editingNotice && <span className="muted small">{fmt(editingNotice.createdAt)}에 올린 공지</span>}
          {editing !== null && <button type="button" className="notice-cancel" onClick={cancelEdit} disabled={busy}>취소</button>}
        </div>

        <label className="notice-field">
          <span className="notice-label">제목<span className={titleLen > NOTICE_TITLE_MAX ? 'count over' : 'count'}>{titleLen}/{NOTICE_TITLE_MAX}</span></span>
          <input className="notice-title-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                 placeholder="예) 10월 31일 새벽 점검 안내" />
        </label>

        <label className="notice-field">
          <span className="notice-label">제목 (English)<span className="count">비우면 영어 사용자에게도 한국어가 보여요</span></span>
          <input className="notice-title-input" value={form.titleEn ?? ''} onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                 placeholder="e.g. Maintenance on Oct 31" />
        </label>

        <div className="notice-edit">
          <div className="notice-field">
            <label className="notice-label" htmlFor="notice-body">본문<span className={bodyLen > NOTICE_BODY_MAX ? 'count over' : 'count'}>{bodyLen.toLocaleString()}/{NOTICE_BODY_MAX.toLocaleString()}</span></label>
            <MarkupEditor id="notice-body" value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))}
                          placeholder={'공지 내용을 쓰세요. 위 단추로 굵게·목록·팁 상자를 넣을 수 있어요.\n빈 줄로 문단을 나눠요.'} />
          </div>
          <div className="notice-field">
            <label className="notice-label" htmlFor="notice-body-en">본문 (English)</label>
            <MarkupEditor id="notice-body-en" value={form.bodyEn ?? ''} onChange={(bodyEn) => setForm((f) => ({ ...f, bodyEn }))}
                          placeholder="English body. Leave empty to show the Korean text." />
          </div>
          <div className="notice-preview" aria-label="미리 보기">
            <span className="notice-label">미리 보기<span className="count">사용자 화면과 같은 모양</span></span>
            <div className="notice-preview-box notice-article">
              <div className="notice-article-badges">
                {form.pinned && <span className="notice-badge pin">📌 고정</span>}
                <span className="notice-badge new">NEW</span>
              </div>
              <h3 className="notice-article-title">{form.title.trim() || '제목을 입력하세요'}</h3>
              {form.body.trim() ? <RichText text={form.body} /> : <p className="muted small">본문을 쓰면 여기에 보여요</p>}
            </div>
          </div>
        </div>

        <div className="notice-options">
          <label className={form.pinned ? 'notice-toggle on' : 'notice-toggle'}>
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
            <span className="notice-toggle-text"><strong>📌 맨 위에 고정</strong><span className="muted small">목록에서 항상 맨 위에 보여요</span></span>
          </label>
          <div className={form.popupEnabled ? 'notice-toggle on' : 'notice-toggle'}>
            <label className="notice-toggle-main">
              <input type="checkbox" checked={form.popupEnabled} onChange={(e) => setForm({ ...form, popupEnabled: e.target.checked })} />
              <span className="notice-toggle-text"><strong>🔔 팝업으로 띄우기</strong><span className="muted small">게임에 들어올 때 아직 안 본 사람에게 한 번 보여요</span></span>
            </label>
            {form.popupEnabled && (
              <label className="notice-days-row">
                <span>올린 날부터</span>
                <input type="number" min={1} max={90} value={form.popupDays ?? ''} className="notice-days"
                       onChange={(e) => setForm({ ...form, popupDays: e.target.value === '' ? null : Number(e.target.value) })} />
                <span>일 동안</span>
                <span className="muted small">(1~90)</span>
              </label>
            )}
          </div>
        </div>

        <div className="notice-submit">
          {message && <p className={message.ok ? 'ok small' : 'error small'} role="status">{message.text}</p>}
          <button className="primary" type="submit" disabled={!valid || busy}>{busy ? '저장하는 중…' : editing === null ? '공지 올리기' : '수정'}</button>
        </div>
      </form>

      <div className="notice-list-head">
        <h2>올린 공지</h2>
        {list && <span className="muted small">{list.length}개 · 고정 먼저, 최신순</span>}
      </div>
      {list === null ? <p className="muted">불러오는 중…</p> : list.length === 0 ? <p className="muted notice-empty">아직 공지가 없어요. 위에서 첫 공지를 써 보세요.</p> : (
        <ul className="notice-list">
          {list.map((n) => {
            const popup = popupState(n);
            return (
              <li key={n.id} className={editing === n.id ? 'notice-row editing' : 'notice-row'}>
                <div className="notice-row-main">
                  <div className="notice-row-badges">
                    {n.pinned && <span className="notice-badge pin">📌 고정</span>}
                    {popup && <span className={popup.on ? 'notice-badge popup' : 'notice-badge off'}>🔔 {popup.text}</span>}
                    {editing === n.id && <span className="notice-badge editing">수정 중</span>}
                  </div>
                  <strong className="notice-row-title">{n.title}</strong>
                  <span className="muted small">{fmt(n.createdAt)}{n.edited ? ` · 수정 ${fmt(n.updatedAt)}` : ''}</span>
                  <details className="notice-row-body"><summary>본문 보기</summary><RichText text={n.body} /></details>
                </div>
                <div className="notice-row-actions">
                  {confirmDelete === n.id ? (<>
                    <span className="small">삭제할까요?</span>
                    <button className="danger" onClick={() => remove(n.id)} disabled={busy}>삭제</button>
                    <button onClick={() => setConfirmDelete(null)} disabled={busy}>취소</button>
                  </>) : (<>
                    <button onClick={() => startEdit(n)} disabled={busy || editing === n.id}>수정</button>
                    <button className="danger" onClick={() => setConfirmDelete(n.id)} disabled={busy}>삭제</button>
                  </>)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
