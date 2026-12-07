import { paintInvincible } from './arena/invincible';
import { t as tr } from '../i18n';
import type { CityDistrict, EntityState, MinimapEntry, RosterEntry, SkillFx, Snapshot, Tuning } from './protocol';
import { SkillFxLayer } from './skillFx';
import { SelfStatus } from './selfStatus';
import type { DmgKind } from './damageText';
import { MonsterLayer, type MonsterFxMsg, type MonsterHitMsg, type MonsterHud, type MonsterState } from './monsterFx';
import { BOT_BASE, borderLineWidth, drawTurtle, TURTLE_BASE } from './turtle';
import { artImage, artPose, drawArt, turnArt } from './pixelArt';
import { drawBorderEffect, drawComboFlames, drawLevelAura, drawNameTag, EMOTE_CHAR, type OrbLook } from './skin';

/** 대시가 끝난 뒤 속도 배수가 1로 내려오는 시간(초, 서버 Room.DASH_TAIL과 같다) */
const DASH_TAIL = 0.5;
const EMOTE_MS = 2500;
import { Trails } from './trails';
import { drawLevelUp, FX_MAX, LEVELUP_MS, type LevelFx } from './fx';
import { OrbLayer } from './arena/orbs';
import { SafeZones } from './arena/zones';
import { CityLayer, POLICE_TEXT, type CityEventKind, type WantedEntry } from './arena/city';
import { HpLayer } from './arena/hp';
import { roundRectPath } from './arena/draw';
import { ThemeLayer, type ThemeConfig } from './theme/ThemeLayer';
import { HitFx } from './hitFx';
import { ensureLevelBadges, isDefaultBg, levelBadge, paintBase } from './levelBadges';

/** 다른 엔티티의 최근 스냅샷들(서버 시각 ms 순). 조금 늦은 시각을 두 스냅샷 사이로 보간해 그린다. */
interface Interp { buf: { t: number; s: EntityState }[]; cur: EntityState }

const TICK_MS = 50;            // 서버 틱(스냅샷 번호 1 = 50ms)
// 다른 원은 서버 시각으로 이만큼 늦게 그린다. 스냅샷 간격(100ms)보다 조금 길어서, 모바일처럼 도착이 들쭉날쭉해도
// 늘 앞뒤 스냅샷 사이를 보간할 수 있다(멈췄다 튀는 끊김 방지)
const INTERP_DELAY = 140;
const BUFFER_MS = 1000;        // 엔티티마다 이만큼의 스냅샷만 남긴다
// 목표 속도로 다가가는 빠르기: 50ms마다 차이가 절반이 된다(서버 Room.ACCEL_RATE와 같은 값)
const ACCEL_RATE = Math.LN2 / 0.05;

/**
 * 내 아이콘 보정(떨림 방지). 서버 위치는 항상 조금 늦은 과거 위치라서, 매 스냅샷마다 당기면 움직이는 동안 계속 뒤로 끌려 떨린다.
 * 그래서 예측과 서버가 실제로 어긋났을 때만 맞추고, 화면 위치는 순간 이동 없이 부드럽게 따라가게 한다.
 */
const CORRECT_WHEN_STOPPED = 3;   // 둘 다 멈춰 있을 때 허용 오차(px). 네트워크 지연이 들쭉날쭉해 생기는 1~2px 차이로 멈춘 원이 다시 미끄러지지 않게
// 움직이는 중에는 최대 속도로 (이 시간 + 왕복 시간)만큼 간 거리까지는 지연으로 보고 그대로 둔다.
// 서버 위치는 왕복 시간만큼 늦게 도착하므로, 왕복 시간을 넣지 않으면 먼 곳에서 접속할수록 보정이 잦아진다.
// 너무 크면 화면 위치와 서버 위치가 벌어진 채로 구슬을 지나쳐 못 먹는다(먹는 판정은 서버 위치). 그래서 작게 둔다.
const MOVING_TOLERANCE_SEC = 0.1;
// 이보다 멀면(입장·순간 이동) 바로 맞춘다. 튕김·지연으로 수백 px 어긋나도 화면이 순간 이동하지 않고 부드럽게 따라가게 넉넉히 둔다
const SNAP_DISTANCE = 1500;
const PREDICT_STEP = 0.05;        // 예측은 서버 틱(50ms) 단위로 나눠 진행한다. 프레임이 밀려도 시간을 버리지 않는다
const PREDICT_MAX = 1;            // 탭이 멈췄다 돌아온 경우 등 이보다 긴 공백은 이만큼만 예측한다(나머지는 서버 보정)
const MAX_DPR = 2;                // 고해상도 휴대폰(DPR 3)은 2로 그린다. 그리는 양이 절반 이하로 줄어 끊김이 준다
const SMOOTH_TAU = 0.12;          // 화면 위치가 보정된 위치로 따라가는 시간 상수(초)
// 멈춰 있을 때 생긴 작은 보정은 화면에 바로 보여 주지 않고 다음에 움직일 때 섞어서 따라간다(멈춘 원이 혼자 움직여 보이지 않게).
// 이보다 크게 어긋나면 멈춰 있어도 따라간다
const HIDDEN_OFFSET_LIMIT = 12;
const GRID_SMALL = 50;
const GRID_BIG = 250;

/** 이동 목표 파동: 두 개의 띠가 바깥에서 안쪽으로 모여들며 사라진다. */
const RIPPLE_DURATION = 700;   // 띠 하나가 모여드는 시간(ms)
const RIPPLE_STAGGER = 180;    // 두 번째 띠가 늦게 출발하는 시간(ms)
const RIPPLE_RINGS = 2;
const RIPPLE_START_RADIUS = 46; // 화면 기준 시작 반지름(px). 줌과 관계없이 같은 크기로 보인다
const RIPPLE_BAND = 7;          // 띠 두께(px)

interface Ripple { x: number; y: number; at: number }

/** 미니맵: 오른쪽 아래, 화면 짧은 변의 24%(110~180px). */
const BUBBLE_MS = 3000;
/** 대시 꼬리(4.27): 최근 WAKE_MS 동안 지나온 경로를 꼬리로 쓰고, 길이는 기본 길이의 WAKE_MAX배까지만 늘린다 */
const WAKE_MS = 240;
const WAKE_MAX = 2.2;
// 화면 크기 보정(모바일): 짧은 변이 이보다 작으면 더 넓게 보여 준다. 배율은 (짧은 변 ÷ 기준)의 VIEW_SHRINK_POW제곱이라 작은 화면일수록 비례보다 더 크게 줌아웃한다
// (폰은 전에 최소 0.6배에서 멈췄는데, 이제 짧은 변 390px에서 약 0.43배로 훨씬 넓은 영역을 본다). 최소 배율 아래로는 줄이지 않는다
const VIEW_REF_SHORT = 720;
const VIEW_SHRINK_POW = 1.35;
const VIEW_MIN_SCALE = 0.38;
// 전체 시야 배율: 서버 설정 view_range_multiplier(관리자 페이지, 기본 2)의 역수를 줌에 곱해 가로·세로로 그만큼 넓게 본다. 서버 값이 오기 전에는 이 기본값을 쓴다
const VIEW_RANGE_DEFAULT = 2;
// 내 원의 지름이 화면 짧은 변에서 차지하는 비율 상한. 원이 커져도 주변이 보이고 움직이기 편하게 한다
const ME_MAX_SHARE = 0.25;
const MINIMAP_MIN = 110;
const MINIMAP_MIN_PHONE = 84;
const MINIMAP_INTERVAL = 1000; // 서버 미니맵 주기(1초)
const MINIMAP_MAX = 180;
const MINIMAP_MARGIN = 12;
const MINIMAP_TOP_PHONE = 44; // 모바일 미니맵은 왼쪽 위, 접속 인원·유행도 줄 아래
// 아이콘이 가는 쪽을 바라본다(4.2). 이보다 느리면 방향을 바꾸지 않고(멈추면 마지막 방향 그대로), 초당 이 비율로 돌아간다
const HEADING_MIN_SPEED = 25;
const HEADING_TURN_RATE = 12;

/**
 * 캔버스 아레나 렌더러(8절). 스냅샷은 React state가 아니라 이 객체에 둔다.
 * 내 아이콘은 입력으로 미리 움직이고(클라이언트 예측) 서버 위치로 부드럽게 보정한다. 다른 아이콘은 스냅샷 사이를 보간한다.
 */
export class Arena {
  private ctx: CanvasRenderingContext2D;
  private entities = new Map<number, Interp>();
  private names = new Map<number, {
    nickname: string; level: number; bot: boolean; title: string | null; bg: string; borderColor: string | null; borderWidth: number | null;
    trail: string | null; art: string | null; borderEffect: string | null; nameColor: string | null; nameStyle: string | null; combo: number;
    /** 트렌드 시티 순찰 봇(경찰 NPC). 이름은 서버의 고정 문자열 대신 현지화한 이름으로 바꿔 둔다 */
    patrol: boolean;
  }>();
  /** 이 콤보부터 원 둘레에 불꽃을 그린다(4.25, 서버 설정 combo_flame_at) */
  private flameAt = 5;
  private meScore = 0; // 마지막으로 그린 내 유행도(암흑 가림막에서 전투력 표시를 다시 그릴 때 쓴다)
  /** 미니맵 한 변(px). 바뀌면 부모에 CSS 변수 --minimap-size로 알려 이모트·도구 창이 피해 간다 */
  private minimapSize = 0;
  /** 좁은 세로 화면에서 보스 체력 띠의 아래 끝(px, 없으면 0). MonsterHud가 띠 크기를 재서 알려 주고, 미니맵은 그 아래로 내려간다 */
  private bossBottom = 0;
  /** 이모트(4.26): 원 위에 2.5초 뜨는 이모지 */
  private emotes = new Map<number, { code: string; at: number }>();
  /** 엔티티마다 머리 방향(라디안, 0 = 위)과 지난 프레임 위치 */
  private headings = new Map<number, { a: number; x: number; y: number; t: number; face: 1 | -1 }>();
  private trails = new Trails();
  private half = 1500;
  private halfTarget = 1500; // 서버가 알린 활동 영역(스냅샷은 초당 10번이라 계단처럼 변한다). 화면의 벽은 이쪽으로 부드럽게 다가간다
  private halfInit = false;
  private tuning: Tuning | null = null;
  private me = { e: -1, x: 0, y: 0, vx: 0, vy: 0, r: 16, initialized: false };
  /** 보정 때 생긴 화면 오프셋. 화면에는 me + offset을 그리고, offset은 0으로 줄어든다. */
  private offset = { x: 0, y: 0 };
  /** 카메라 중심 = 화면에 그리는 내 위치. */
  private view = { x: 0, y: 0 };
  private lastServerMe: { x: number; y: number } | null = null;
  /** 서버 쪽 내 원이 움직이는 중인지(튕김처럼 내가 조작하지 않아도 움직일 수 있다). */
  private serverMoving = false;
  /** 서버와의 왕복 시간(초). ping으로 재고 부드럽게 갱신한다. */
  private rtt = 0.1;
  private input = { dx: 0, dy: 0 };
  private target: { x: number; y: number } | null = null;
  private zoom = 1;
  /**
   * 관전 모드(13.13, 관리자 모니터링): 내 원이 없고 카메라를 직접 움직인다. x·y는 카메라 중심, zoom은 확대 배율,
   * follow는 따라가는 원의 번호, fit이 true면 아레나 전체가 한눈에 들어오게 맞춘다.
   */
  private dead = false;
  private spec: { x: number; y: number; zoom: number; follow: number | null; fit: boolean } | null = null;
  /** 마지막으로 그린 미니맵 자리(클릭하면 카메라가 그리로 간다) */
  private minimapRect: { x0: number; y0: number; size: number } | null = null;
  private raf = 0;
  private last = performance.now();
  /** 내 위치 예측이 계산된 시각(ms). 조작이 바뀌는 순간까지 먼저 움직여 두고 바꿔서, 프레임 경계로 반올림되지 않게 한다. */
  private predictedAt = performance.now();
  private floatTexts: { text: string; at: number; color: string }[] = [];
  /** 체력바와 피해·회복 표시(4.36) */
  private hp = new HpLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  /** 키워드를 잃은 원의 무적 끝 시각(4.3). 둘레에 보호막과 남은 초를 그린다 */
  private invincibles = new Map<number, number>();
  private levelFxs: LevelFx[] = []; // 레벨업 빛기둥(4.30)
  /** 아레나 배경 테마와 날씨(4.38). 설정이 꺼져 있으면 원래 배경 그대로 */
  private theme = new ThemeLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  setTheme(cfg: ThemeConfig | null) { this.theme.setConfig(cfg); }
  /** 내 원의 지금 위치(첫 입장 튜토리얼이 "움직였는지"를 볼 때 쓴다) */
  myPosition(): { x: number; y: number } | null { return this.me.initialized ? { x: this.me.x, y: this.me.y } : null; }
  /** 타격감 연출(4.39): 흔들림·번쩍임·파편·확대 튕김·큰 글자 배너 */
  private hitFx = new HitFx(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  /** 닉네임으로 원을 찾는다(서버가 상대를 이름으로만 알려 준다). 못 찾으면 null */
  private posOfNick(nick: string | undefined): { x: number; y: number; r: number } | null {
    if (!nick) return null;
    for (const [e, info] of this.names) if (info.nickname === nick && e !== this.me.e) return this.entityPos(e, performance.now());
    return null;
  }
  /** 내 콤보 단계에 따른 색: 일반 노랑 → 불꽃 주황 → 불꽃 두 배 보라 */
  private comboColor() { const c = this.names.get(this.me.e)?.combo ?? 0; return c >= this.flameAt * 2 ? '#c77dff' : c >= this.flameAt ? '#ff8a3d' : '#ffe27a'; }
  /**
   * 싸움의 순간에 맞는 연출을 낸다(4.39). taken: 내가 키워드를 잃음 · hurt: 내 체력이 깎임 · dealt: 내가 상대를 이김(nick은 진 쪽) ·
   * kill: 내가 처치함(nick은 죽은 쪽) · death: 내가 죽음
   */
  hitReact(kind: 'taken' | 'hurt' | 'dealt' | 'kill' | 'death', nick?: string) {
    const me = { x: this.me.x, y: this.me.y, r: this.me.r };
    switch (kind) {
      case 'taken': this.hitFx.shake(6, 240); this.hitFx.flash('255,60,60', 380, 0.32); this.hitFx.burst(me.x, me.y, me.r, '#ff6b6b', 12); break;
      case 'hurt': this.hitFx.shake(3.5, 160); this.hitFx.flash('255,60,60', 260, 0.2); break;
      case 'dealt': { const p = this.posOfNick(nick) ?? me; this.hitFx.shake(3, 130); this.hitFx.burst(p.x, p.y, p.r, this.comboColor(), 16); break; }
      case 'kill': { const p = this.posOfNick(nick) ?? me; this.hitFx.shake(11, 380); this.hitFx.punch(0.05, 260); this.hitFx.flash('255,255,255', 240, 0.4); this.hitFx.burst(p.x, p.y, p.r, '#ffffff', 22); this.hitFx.burst(p.x, p.y, p.r, this.comboColor(), 22); break; }
      case 'death': this.hitFx.shake(13, 480); this.hitFx.flash('255,40,40', 800, 0.5); this.hitFx.burst(me.x, me.y, me.r, '#ff5a5a', 30); break;
    }
  }
  /** 화면 위쪽에 크게 뜨는 글자(멀티킬 등) */
  announce(text: string, color: string, sub?: string) { this.hitFx.announce(text, color, sub); }
  private dashFx = new Map<number, { at: number; ms: number }>(); // 대시 중인 원 번호 → 시작 시각, 지속 ms(4.27)
  /** 대시 중인 원이 지나온 경로(오래된 것 → 최근 것). 꼬리 빛이 이 경로를 따라 휘어지게 한다(4.27). at은 마지막으로 기록한 시각 */
  private dashPaths = new Map<number, { pts: { x: number; y: number; t: number }[]; at: number }>();
  /** 채팅 말풍선(4.13): 보낸 사람 아이콘 위에 3초 */
  private bubbles = new Map<number, { text: string; at: number }>();
  /** 길게 누르는 중인 다른 원(정보 팝업, 4.11): 그 원 둘레에 링이 ms 동안 차오른다 */
  /** 서버가 알려 준 내 튕김(4.3): 전체 밀려날 거리와 남은 시간. 서버 Room.move와 같은 식으로 예측에 더한다 */
  private dashLeft = -DASH_TAIL; // 대시가 남은 시간(초)과 속도 배수(4.27). 서버가 대시를 시작했다고 알리면 예측도 같은 속도로 간다. 끝난 뒤에는 -DASH_TAIL까지 음수로 내려가며 배수가 부드럽게 1로 돌아온다
  private dashMult = 1;
  private knock: { dx: number; dy: number; total: number; left: number } | null = null;
  /** 몬스터(보스, 4.35): 몸·패턴 예고·충격고리·피해 숫자 */
  private monsters = new MonsterLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  setMonster(m: MonsterState) { this.monsters.set(m); }
  clearMonster() { this.monsters.clear(); }
  /** 보스를 처치했다: 그 자리에서 흐려지며 증발한다 */
  vanishMonster() { this.monsters.vanish(); }
  monsterFx(m: MonsterFxMsg) { this.monsters.fx(m); }
  monsterHit(m: MonsterHitMsg) { this.monsters.hit(m); }
  setBossBottom(px: number) { this.bossBottom = px; }
  monsterHud(): MonsterHud | null { return this.monsters.hud(); }
  /** 스킬 연출(4.33): 충격파·갈고리·먹물·은신 */
  private fx = new SkillFxLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  /** 내 원에 걸린 상태(4.33): 갈고리에 끌려옴·암흑·슬로우·스턴. 예측과 화면 가림에 쓴다 */
  private self = new SelfStatus();
  /** 은신 중인 원을 그릴 임시 캔버스(투명하게 겹쳐 그리려고) */
  private stealthCanvas: HTMLCanvasElement | null = null;
  private followTarget: number | null = null;
  private ripples: Ripple[] = [];
  /** ? 구슬·! 구슬(4.20) */
  private orbs = new OrbLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  private minimap: MinimapEntry[] = [];
  /** 직전 미니맵 위치와 받은 시각. 스냅샷에 없는 원은 두 미니맵 사이(1초)를 이어 그린다 */
  private minimapPrev = new Map<number, MinimapEntry>();
  private minimapAt = 0;
  private minimapVisible = true;
  /** 크게 보기(M·미니맵 누르기): 아레나 전체를 화면 가운데에 크게 그린다. 게임은 멈추지 않는다 */
  private minimapBig = false;
  private bubblesVisible = true;
  /** 세이프존(4.22) */
  private zones = new SafeZones(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  /** 트렌드 시티: 서버가 켜졌다고 알려 준 동안만 구역·감옥·수배 표시를 그린다 */
  private city = new CityLayer(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  /** 트렌드 시티 켜짐/꺼짐과 구역 배치(city 메시지). 꺼지면 수배·체포·감옥 상태도 모두 지운다 */
  setCity(on: boolean, grid?: CityDistrict[][], jail?: [number, number, number], walls?: [string, number, number, number, number][], rules?: Record<string, number>) {
    this.city.set(on, grid, jail, walls, rules);
    this.myDistrict = null;
  }
  /** 내 원이 다른 구역으로 들어갔다(트렌드 시티, 들어간 구역과 구역 효과 수치). 화면이 구역 이름 띠를 띄운다 */
  onCityDistrict: ((d: CityDistrict, rules: Record<string, number>) => void) | null = null;
  private myDistrict: CityDistrict | null = null;
  /** 연결이 끊겼다: 서버가 다시 들어올 때 city를 새로 알려 주므로 지금 것은 지운다 */
  resetCity() { this.city.reset(); this.myDistrict = null; }
  setCityWanted(list: WantedEntry[]) { this.city.setWanted(list); }
  /** 구역 이벤트 시작·지금 상태(kind가 null이면 끝) */
  setCityEvent(kind: CityEventKind | null, total: number, left: number, path?: [number, number][], r?: number) { this.city.setEvent(kind, total, left, path, r); }
  /** 생방송 전광판에 돌려 보일 활성 키워드 */
  setCityLiveKeywords(list: string[]) { this.city.setLiveKeywords(list); }
  cityArrest(m: { e: number; by: number; state: 'start' | 'cancel' | 'done'; ms: number }) { this.city.arrest(m.e, m.by, m.state, m.ms); }
  /** 내 원이 감옥에 있다: 예측 이동을 감옥 칸 안으로 자른다(서버와 같은 식) */
  setMyJailed(v: boolean) { this.city.myJailed = v; }
  /** 트렌드 시티 순찰 봇인가(체포 피드의 이름 현지화용). 명단에서 빠진 뒤 화면에 남은 원도 마지막 모습으로 안다 */
  isPatrol(e: number): boolean { return !!(this.roster.get(e)?.patrol || this.names.get(e)?.patrol); }
  /** e가 붙잡히는 중이면 체포 진행(시작 시각 performance.now 기준, 길이 ms). HUD 진행 표시용 */
  arrestOn(e: number): { start: number; ms: number } | null { const a = this.city.arrestOf(e); return a ? { start: a.start, ms: a.ms } : null; }
  /** 서버 시각(틱 × 50ms)과 이 브라우저 시각의 차이. 가장 빨리 도착한 스냅샷 기준으로 잡는다 */
  private clockOffset: number | null = null;
  private readonly reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d not supported');
    this.ctx = ctx;
  }

  start() {
    void ensureLevelBadges(); // 레벨별 바탕색(DB)을 받아 둔다
    const loop = (t: number) => {
      // 그리다 오류가 나도 다음 프레임은 계속 돈다(한 번의 오류로 화면이 멈추지 않게)
      try { this.frame(t); } catch (e) { if (import.meta.env.DEV) console.error(e); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() { cancelAnimationFrame(this.raf); }

  setTuning(t: Tuning) { this.tuning = t; }
  /** 방에 (다시) 들어왔다. 서버의 새 멤버는 입력·목표가 없으므로 예측도 비우고 시작한다. */
  setMe(entityNo: number, x: number, y: number) {
    this.monsters.setMe(entityNo);
    this.resetMe(entityNo, x, y);
    this.clearControl();
  }
  /** 입력·목표를 비운다. 연결이 끊기면 서버도 더 이상 움직이지 않으므로 예측도 멈춘다. */
  clearControl() { this.input = { dx: 0, dy: 0 }; this.target = null; }
  /** 지금 이름표 목록(바뀐 것만 오는 rosterDelta를 합치는 데 쓴다) */
  private roster = new Map<number, RosterEntry>();
  /** 이름표 변경분: 새로 들어왔거나 바뀐 사람(upsert)과 나간 사람(remove)만 합친다. 합친 전체 목록을 돌려준다 */
  patchRoster(upsert: RosterEntry[], remove: number[], flameAt?: number): RosterEntry[] {
    for (const e of remove) this.roster.delete(e);
    for (const p of upsert) this.roster.set(p.e, p);
    const all = [...this.roster.values()];
    this.setRoster(all, flameAt);
    return all;
  }
  /** 이름표에서는 빠졌지만 아직 화면에 그려지는 원(죽은 봇·나간 사람)의 마지막 모습: 스냅샷에서 사라질 때까지 그 모습으로 그린다(기본 거북이로 깜빡이지 않게) */
  private lingering = new Set<number>();
  setRoster(players: RosterEntry[], flameAt?: number) {
    this.roster = new Map(players.map((p) => [p.e, p]));
    if (flameAt) this.flameAt = flameAt;
    const prevNames = this.names;
    this.names = new Map(players.map((p) => [p.e, {
      nickname: p.patrol ? tr('city.patrolName') : p.nickname, level: p.level, bot: !!p.bot, title: p.title ?? null,
      bg: p.bg ?? TURTLE_BASE, borderColor: p.borderColor ?? null, borderWidth: p.borderWidth ?? null, trail: p.trail ?? null,
      art: p.art ?? null, borderEffect: p.borderEffect ?? null, nameColor: p.nameColor ?? null, nameStyle: p.nameStyle ?? null,
      combo: p.combo ?? 0, patrol: !!p.patrol,
    }]));
    for (const p of players) if (p.art) artImage(p.art); // 그림을 미리 받아 둔다
    this.lingering.clear();
    for (const [e, info] of prevNames) if (!this.names.has(e) && this.entities.has(e)) { this.names.set(e, info); this.lingering.add(e); }
  }
  /**
   * 예측에 쓰는 입력. 서버로 보내는 순간에 같이 불러야 예측과 서버가 같은 입력으로 움직인다(서버 Room.setInput과 같게).
   */
  setInput(dx: number, dy: number) {
    this.predictUntil(performance.now());
    this.input = { dx, dy };
    if (dx || dy) this.target = null;
  }
  /** 누군가 스킬을 썼다(4.33): 그 연출을 그린다. */
  showSkillFx(fx: SkillFx) {
    if (fx.id === 'heal') { if (fx.e !== this.me.e) this.healPop(fx.e); return; } // 남의 회복은 그 원에 + 표시(내 것은 hp 메시지가 띄운다)
    if (fx.id === 'barrier' || fx.id === 'barrierHit') this.hp.setBarrier(fx.e, fx.pct); // 쉴드는 체력바에 롤처럼 흰 조각으로 붙는다
    else if (fx.id === 'barrierEnd') this.hp.setBarrier(fx.e, 0);
    this.fx.show(fx, performance.now());
  }
  /** 내가 갈고리에 맞았다(4.33): ms 동안 byE에게 끌려온다. 서버처럼 목표와 튕김을 지우고 예측도 같이 끌려간다. */
  startPull(ms: number, byE: number) {
    this.predictUntil(performance.now());
    this.self.pull = { left: ms / 1000, byE };
    this.target = null; this.knock = null;
  }
  /** 슬로우에 맞았다: ms 동안 내 최대 속도가 mult배가 된다(서버 Room.advance와 같게 예측도 느려진다) */
  startSlow(ms: number, mult: number) { this.predictUntil(performance.now()); this.self.start('slow', ms, mult); }
  endSlow() { this.self.end('slow'); }
  /** 스턴에 맞았다: ms 동안 입력으로 움직이지 않는다. 목표와 속도를 지운다 */
  startStun(ms: number) { this.predictUntil(performance.now()); this.self.start('stun', ms); this.target = null; this.me.vx = 0; this.me.vy = 0; }
  endStun() { this.self.end('stun'); }
  startConfuse(ms: number) { this.self.start('confuse', ms); }
  endConfuse() { this.self.end('confuse'); }
  /** 새 원이다(리스폰): 스킬 상태와 연출을 비운다 */
  resetSkills() { this.self.reset(); this.fx.clear(); }
  /** 정화로 갈고리에서 풀렸다(4.33): 끌려오는 예측을 멈춘다 */
  endPull() { this.self.pull = null; }
  /** 암흑에 맞았다(4.33): ms 동안 내 원 둘레(반지름 1.5배)와 닉네임만 보이고 미니맵도 가린다 */
  setDark(ms: number) { this.self.start('darkness', ms); }
  clearDark() { this.self.end('darkness'); }
  private isDark(_now: number) { return !this.spec && this.self.has('darkness'); }

  /** 암흑 가림막: 화면 전체를 검게 덮고 내 원 중심에서 반지름 1.5배만 구멍을 낸다. 가장자리에서 연기가 일렁이고 닉네임은 그 위에 다시 그린다. */
  private drawDarkness(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
    const cx = w / 2, cy = h / 2, hole = this.me.r * this.zoom * 1.5;
    const fade = Math.min(1, (this.self.left('darkness') * 1000) / 250, 1); // 끝날 때 부드럽게 걷힌다
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    const g = ctx.createRadialGradient(cx, cy, hole * 0.88, cx, cy, hole);
    g.addColorStop(0, 'rgba(8,6,12,0)'); g.addColorStop(1, 'rgba(8,6,12,1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (!this.reducedMotionUi) {
      for (let i = 0; i < 9; i++) { // 가장자리에서 일렁이는 검은 연기
        const ang = i * 0.7 + now / 2600 * (i % 2 ? 1 : -1), rr = hole * (1.02 + 0.12 * Math.sin(now / 700 + i));
        const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr, sz = hole * (0.3 + 0.08 * Math.sin(now / 900 + i * 2));
        const sg = ctx.createRadialGradient(px, py, 0, px, py, sz);
        sg.addColorStop(0, 'rgba(20,16,28,0.85)'); sg.addColorStop(1, 'rgba(20,16,28,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(px, py, sz, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    const info = this.names.get(this.me.e);
    if (info) {
      const fs = Math.max(12, Math.min(this.me.r * this.zoom * 0.45, 40));
      this.drawPlate(ctx, cx, cy + this.me.r * this.zoom + 5, fs, info, this.meScore, 1);
    }
  }
  private reducedMotionUi = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 좌클릭으로 고른 따라갈 원(PC). 그 원 둘레에 표시를 그린다. null이면 해제 */
  setFollowTarget(e: number | null) { this.followTarget = e; }
  /** 따라갈 원의 지금 위치. 사라졌거나 은신(유령) 중이어서 안 보이면 null */
  followPosition(e: number): { x: number; y: number } | null {
    const now = performance.now();
    if (e === this.me.e || this.camouflaged(e, now)) return null;
    const p = this.entityPos(e, now);
    return p ? { x: p.x, y: p.y } : null;
  }
  /** 내 원의 지금 위치(월드 좌표). 스킬 겨누기에 쓴다 */
  mePosition() { return { x: this.view.x, y: this.view.y }; }

  /** 대시가 시작됐다(서버 Room.dash가 알림, 4.27). */
  startDash(ms: number, mult: number) {
    this.predictUntil(performance.now());
    this.dashLeft = ms / 1000; this.dashMult = mult;
  }
  /** 새 목표가 이전 목표와 방향키 입력을 모두 대신한다(서버 Room.setTarget과 같게). 서버로 보낼 때 부른다. */
  setTarget(x: number, y: number) {
    this.predictUntil(performance.now());
    this.target = { x, y };
    this.input = { dx: 0, dy: 0 };
  }
  /** 클릭한 지점의 물결 효과. 서버 전송과 관계없이 클릭하는 즉시 보여 준다. */
  showRipple(x: number, y: number) {
    this.ripples.push({ x, y, at: performance.now() });
    if (this.ripples.length > 6) this.ripples.shift(); // 연타해도 쌓이지 않게
  }
  /** 세이프존 목록(4.22). 남은 시간은 받은 순간부터 센다. */
  setSafeZones(center: number, list: [number, number, number, number, number][]) { this.zones.set(center, list); }
  /** 입장할 때 받은 구슬 전체 목록. */
  setOrbs(list: [number, number, number, number?][]) { this.orbs.setAll(list); }
  addOrb(id: number, x: number, y: number, prize = false) { this.orbs.add(id, x, y, prize); }
  /** 누가(e) 구슬을 먹었다. e가 0이면 영역 밖으로 사라진 것이라 그냥 지운다. */
  eatOrb(id: number, e: number) { this.orbs.eat(id, e); }
  setHp(e: number, pct: number) { this.hp.set(e, pct); }
  /** 체력바 공개(4.36): 모두의 체력 목록으로 맞춘다. 목록에 없는 원(내 것 제외)은 100%라 지운다 */
  setHps(list: [number, number][]) { this.hp.setAll(list, this.me.e); }
  clearHp() { this.hp.clear(); }
  /** 그 원 위로 피해 숫자를 띄운다(내가 입은 피해는 보라 'taken', 다른 사람이 입은 피해는 주황 'other') */
  hpPop(e: number, text: string, kind: DmgKind) { this.hp.pop(e, text, kind); }
  /** 회복: 원 안 여기저기에서 작은 초록 + 가 떠오른다 */
  healPop(e: number) { this.hp.healPop(e); }
  /** 그 원이 지금 불꽃(콤보 불꽃 단계)인가 */
  isFlaming(e: number) { return (this.names.get(e)?.combo ?? 0) >= this.flameAt; }
  /**
   * 원 아래 이름표(글자만 세 줄, 상자 없음): ① 닉네임(꾸미기 색·모양 그대로) ② `⚔ 유행도` ③ 칭호(작은 금색).
   * (x, top)은 첫 줄 윗가운데, fs는 닉네임 글자 크기, u는 이 좌표계에서 화면 1px의 길이.
   */
  private drawPlate(ctx: CanvasRenderingContext2D, x: number, top: number, fs: number,
                    info: { nickname: string; bot: boolean; patrol?: boolean; nameColor?: string | null; nameStyle?: string | null; borderColor?: string | null; combo: number; title?: string | null },
                    score: number, u: number) {
    // 순찰 봇(트렌드 시티)은 경찰 파랑 이름(어두운 바닥에서도 읽히는 밝은 파랑)
    const nameColor = info.patrol && this.city.on ? POLICE_TEXT : info.bot ? null : info.nameColor;
    drawNameTag(ctx, info.nickname, x, top, fs, nameColor, info.bot ? null : info.nameStyle, info.borderColor ?? '#11372a');
    if (info.patrol && this.city.on) return; // 순찰 봇은 유행도가 없다(이름 한 줄만)
    const ps = Math.max(fs * 0.72, 10 * u), color = '#5fe0ff'; // 바닥(#1f2a37)과의 명암비 약 9:1인 밝은 청록 하늘색. 체력의 빨강·칭호의 금색과 겹치지 않는다
    const num = fmtPower(score), y2 = top + fs * 1.22;
    ctx.save();
    ctx.font = `800 ${ps}px "Noto Sans KR", system-ui, sans-serif`;
    ctx.textBaseline = 'top'; ctx.lineJoin = 'round'; ctx.textAlign = 'left';
    // 전투력 아이콘: 이모지(기기마다 흐리고 윤곽이 없다) 대신 직접 그린 교차 검(크기는 숫자 글자 크기와 같다). 은색 칼날·금색 손잡이에 진한 남색 윤곽이라 어떤 바탕에서도 또렷하다
    const iw = ps, gap = ps * 0.2, nw = ctx.measureText(num).width;
    const left = x - (iw + gap + nw) / 2;
    this.drawSwords(ctx, left + iw / 2, y2 + ps * 0.52, iw, u);
    ctx.lineWidth = ps / 3; ctx.strokeStyle = 'rgba(3,12,32,0.92)'; ctx.fillStyle = color; // 진한 남색 윤곽(명암비 약 12:1)이 다른 원·꾸미기 위에서도 숫자를 또렷하게 한다
    ctx.strokeText(num, left + iw + gap, y2); ctx.fillText(num, left + iw + gap, y2);
    ctx.textAlign = 'center';
    // 칭호: 아래 줄, 작은 금색 글씨(너무 길면 줄임)
    const title = !info.bot && info.title ? (info.title.length > 14 ? `${info.title.slice(0, 13)}…` : info.title) : null;
    if (title) {
      const ts = Math.max(fs * 0.58, 9 * u), ty = y2 + ps * 1.25;
      ctx.font = `600 ${ts}px "Noto Sans KR", system-ui, sans-serif`;
      ctx.lineWidth = ts / 4.5; ctx.fillStyle = 'rgba(255,214,120,0.95)';
      ctx.strokeText(title, x, ty); ctx.fillText(title, x, ty);
    }
    ctx.restore();
  }

  /** 교차 검 아이콘(전투력): 중심 (cx, cy), 크기 size. 칼날 은색·손잡이 금색·진한 남색 두꺼운 윤곽 */
  private drawSwords(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, u: number) {
    const k = size, ol = Math.max(k * 0.13, 1.2 * u), OUT = 'rgba(3,12,32,0.95)';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = ol; ctx.strokeStyle = OUT;
    const part = (fill: string, draw: () => void) => { ctx.beginPath(); draw(); ctx.stroke(); ctx.fillStyle = fill; ctx.fill(); };
    for (const a of [-Math.PI / 4, Math.PI / 4]) {
      ctx.save();
      ctx.rotate(a);
      part('#eef3fa', () => { ctx.moveTo(0, -0.54 * k); ctx.lineTo(0.12 * k, -0.4 * k); ctx.lineTo(0.12 * k, 0.1 * k); ctx.lineTo(-0.12 * k, 0.1 * k); ctx.lineTo(-0.12 * k, -0.4 * k); ctx.closePath(); }); // 칼날
      part('#ffcf4a', () => ctx.rect(-0.26 * k, 0.1 * k, 0.52 * k, 0.1 * k));                                                                                                       // 날밑
      part('#b4662a', () => ctx.rect(-0.065 * k, 0.2 * k, 0.13 * k, 0.2 * k));                                                                                                      // 손잡이
      part('#ffcf4a', () => ctx.arc(0, 0.45 * k, 0.085 * k, 0, Math.PI * 2));                                                                                                       // 꼭지
      ctx.restore();
    }
    ctx.restore();
  }

  floatText(text: string, color = '#ffd166') { this.floatTexts.push({ text, at: performance.now(), color }); }

  /** e 원에 ms 동안 무적 표시(보호막 + 카운트다운)를 띄운다. */
  /** 누군가(e) 대시를 시작했다. 그 원에 충격파·속도선·하늘색 빛을 ms 동안 그린다(4.27). */
  showDashFx(e: number, ms: number) { this.dashFx.set(e, { at: performance.now(), ms }); }
  /** 레벨업 이펙트(4.30): 레벨이 오른 원(e)에서 빛기둥이 솟는다(모두에게 같은 고정 연출). 모션 줄이기 설정이면 그리지 않는다. */
  showLevelFx(e: number, level: number) {
    if (this.reducedMotion) return;
    const now = performance.now(), pos = this.entityPos(e, now);
    if (!pos) return;
    if (this.levelFxs.length >= FX_MAX) this.levelFxs.shift();
    this.levelFxs.push({ e, at: now, level, x: pos.x, y: pos.y, r: pos.r });
  }
  private drawLevelFxs(ctx: CanvasRenderingContext2D, now: number) {
    if (this.levelFxs.length === 0) return;
    this.levelFxs = this.levelFxs.filter((f) => now - f.at < LEVELUP_MS);
    for (const f of this.levelFxs) {
      const pos = this.entityPos(f.e, now); // 원이 움직이면 따라간다. 나가 버렸으면 마지막 자리에서 끝까지
      if (pos) { f.x = pos.x; f.y = pos.y; f.r = pos.r; }
      if (this.camouflaged(f.e, now)) continue;
      drawLevelUp(ctx, f, (now - f.at) / LEVELUP_MS, this.zoom);
    }
  }
  showInvincible(e: number, ms: number) { this.invincibles.set(e, performance.now() + ms); }

  /** 내 원이 부딪혀 튕겼다. 서버처럼 목표를 지우고, 같은 거리를 같은 감속으로 예측에도 밀어 준다(크게 밀려도 화면이 순간 이동하지 않게). */
  applyKnock(dx: number, dy: number, ms: number) {
    this.target = null;
    this.knock = { dx, dy, total: ms / 1000, left: ms / 1000 };
  }

  /** 채팅 말풍선을 그 엔티티 위에 띄운다. 같은 사람이 또 말하면 새 말로 바꾼다. */
  showBubble(e: number, text: string) { if (this.bubblesVisible) this.bubbles.set(e, { text, at: performance.now() }); }
  setMinimap(entries: MinimapEntry[]) {
    // 지금 그려지고 있던 위치를 직전 값으로 남겨 두어, 새 값으로 1초에 걸쳐 옮겨 가게 한다(순간 이동하지 않게)
    const now = performance.now();
    this.minimapPrev = new Map(this.minimap.map((m) => [m.e, this.minimapLerp(m, now)]));
    this.minimap = entries;
    this.minimapAt = now;
  }
  private minimapLerp(m: MinimapEntry, now: number): MinimapEntry {
    const p = this.minimapPrev.get(m.e);
    if (!p) return m;
    const t = Math.min(1, (now - this.minimapAt) / MINIMAP_INTERVAL);
    return { ...m, x: p.x + (m.x - p.x) * t, y: p.y + (m.y - p.y) * t, r: p.r + (m.r - p.r) * t };
  }
  setMinimapVisible(visible: boolean) { this.minimapVisible = visible; }
  setMinimapEnlarged(v: boolean) { this.minimapBig = v && (this.me.initialized || this.spec !== null); }
  isMinimapEnlarged() { return this.minimapBig; }
  /** 화면 좌표(clientX·clientY)가 작은 미니맵 위인지(켜져 있고 크게 보기 중이 아닐 때). 누르면 크게 본다 */
  minimapHit(clientX: number, clientY: number): boolean {
    const r = this.minimapRect;
    if (!r || !this.minimapVisible || this.minimapBig || this.spec) return false;
    const rect = this.canvas.getBoundingClientRect(), x = clientX - rect.left, y = clientY - rect.top;
    return x >= r.x0 && y >= r.y0 && x <= r.x0 + r.size && y <= r.y0 + r.size;
  }
  /** 채팅을 끄면 말풍선도 그리지 않는다. */
  /** 연속 빼앗기 콤보가 바뀌었다(4.25). */
  setCombo(e: number, combo: number, flameAt: number) {
    this.flameAt = flameAt;
    const n = this.names.get(e);
    if (n) n.combo = combo;
  }
  showEmote(e: number, code: string) { this.emotes.set(e, { code, at: performance.now() }); }
  setBubblesVisible(visible: boolean) { this.bubblesVisible = visible; if (!visible) this.bubbles.clear(); }
  /** ping 왕복 시간(ms)을 반영한다. 튀는 값에 흔들리지 않게 조금씩 따라간다. */
  // ------------------------------------------------------------ 관전(13.13)

  enableSpectator() { this.spec = { x: 0, y: 0, zoom: 0.05, follow: null, fit: true }; }

  /** 아레나 전체가 화면에 들어오는 배율 */
  private fitZoom() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    return (Math.min(w, h) / (this.half * 2)) * 0.96;
  }

  private specZoomLimits() { const f = this.fitZoom(); return { min: f * 0.7, max: 3 }; }

  /** 아레나 전체 보기 */
  /** 죽어서 구경 중(4.31): 내 원이 없으므로 미니맵의 내 점을 그리지 않는다. 카메라는 죽은 자리에 둔다 */
  /** 화면에 보이는 세계 범위(가로·세로 절반, px)가 바뀌면 서버에 알린다(관심 영역 전송). 줌이 바뀌는 중이면 더 넓은 쪽(목표와 지금 중 작은 줌)으로 알려 가장자리에서 원이 늦게 나타나지 않게 한다 */
  onView?: (halfW: number, halfH: number) => void;
  private viewSent = { hw: 0, hh: 0, at: 0 };
  /** 리스폰·다시 들어온 뒤: 대시 상태(남은 시간·배수)를 지운다(서버는 새 원이라 쿨타임도 없다) */
  resetDash() { this.dashLeft = -DASH_TAIL; this.dashMult = 1; }
  resendView() { this.viewSent.hw = 0; }
  private reportView(w: number, h: number, targetZoom: number, now: number) {
    if (this.spec || !this.onView || w <= 0 || h <= 0) return;
    const z = Math.min(this.zoom, targetZoom);
    if (!(z > 0)) return;
    const hw = w / 2 / z, hh = h / 2 / z, s = this.viewSent;
    const changed = s.hw === 0 || Math.abs(hw - s.hw) > s.hw * 0.1 || Math.abs(hh - s.hh) > s.hh * 0.1;
    if (!changed || (s.hw !== 0 && now - s.at < 300)) return;
    s.hw = hw; s.hh = hh; s.at = now;
    this.onView(Math.round(hw), Math.round(hh));
  }

  setDead(v: boolean) { this.dead = v; if (v) this.clearControl(); }
  spectatorFit() { if (this.spec) { this.spec.fit = true; this.spec.follow = null; } }

  /** 한 원을 따라간다(null이면 해제). 따라가면 확대는 그대로 두고 중심만 그 원으로 옮긴다 */
  spectatorFollow(e: number | null) { if (this.spec) { this.spec.follow = e; if (e !== null) this.spec.fit = false; } }

  /** 화면에서 손가락·마우스로 끈 만큼(px) 카메라를 옮긴다 */
  spectatorPan(dxPx: number, dyPx: number) {
    const sp = this.spec;
    if (!sp) return;
    sp.fit = false; sp.follow = null;
    sp.x = Math.max(-this.half, Math.min(this.half, sp.x - dxPx / this.zoom));
    sp.y = Math.max(-this.half, Math.min(this.half, sp.y - dyPx / this.zoom));
  }

  /** 배율을 factor배로 바꾼다. 화면 좌표(clientX, clientY) 아래의 월드 점이 그대로 그 자리에 있게 한다(없으면 화면 가운데) */
  spectatorZoomBy(factor: number, clientX?: number, clientY?: number) {
    const sp = this.spec;
    if (!sp) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX ?? rect.left + rect.width / 2, py = clientY ?? rect.top + rect.height / 2;
    const anchor = this.screenToWorld(px, py);
    const { min, max } = this.specZoomLimits();
    const z = Math.max(min, Math.min(max, this.zoom * factor));
    sp.fit = false;
    sp.zoom = z; this.zoom = z;
    if (sp.follow !== null) return; // 따라가는 중에는 그 원이 중심이다
    sp.x = anchor.x - (px - rect.left - rect.width / 2) / z;
    sp.y = anchor.y - (py - rect.top - rect.height / 2) / z;
    this.view = { x: sp.x, y: sp.y };
  }

  /** 정확한 배율로 바꾼다(1 = 실제 크기). 화면 가운데 기준 */
  spectatorSetZoom(z: number) { this.spectatorZoomBy(z / this.zoom); }

  /** 미니맵 위를 눌렀으면 카메라를 그 자리로 옮기고 true */
  spectatorJumpFromMinimap(clientX: number, clientY: number): boolean {
    const sp = this.spec, r = this.minimapRect;
    if (!sp || !r) return false;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left, y = clientY - rect.top;
    if (x < r.x0 || y < r.y0 || x > r.x0 + r.size || y > r.y0 + r.size) return false;
    sp.fit = false; sp.follow = null;
    sp.x = ((x - r.x0) / r.size) * this.half * 2 - this.half;
    sp.y = ((y - r.y0) / r.size) * this.half * 2 - this.half;
    return true;
  }

  spectatorState() { return { zoom: this.zoom, follow: this.spec?.follow ?? null, fit: this.spec?.fit ?? false, half: this.half }; }

  /** 방에 있는 모든 원(점수 높은 순). 관전 화면의 목록에 쓴다 */
  spectatorList() {
    const out: { e: number; nickname: string; level: number; bot: boolean; score: number; r: number; combo: number; title: string | null }[] = [];
    for (const [e, i] of this.entities) {
      const n = this.names.get(e);
      out.push({ e, nickname: n?.nickname ?? `#${e}`, level: n?.level ?? i.cur.level, bot: !!n?.bot, score: Math.round(i.cur.score),
        r: Math.round(i.cur.r), combo: n?.combo ?? 0, title: n?.title ?? null });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  /** 한 원의 지금 위치(카메라를 옮길 때) */
  spectatorPosition(e: number) {
    const i = this.entities.get(e);
    if (!i) return null;
    const c = this.current(i, performance.now());
    return { x: c.x, y: c.y };
  }

  /** 부드럽게 다듬은 서버 왕복 시간(ms). 서버가 구슬 판정의 지연 보상에 쓰도록 ping에 실어 보낸다. */
  rttMs() { return Math.round(this.rtt * 1000); }

  updateRtt(ms: number) {
    if (!Number.isFinite(ms) || ms < 0 || ms > 5000) return;
    this.rtt += (ms / 1000 - this.rtt) * 0.2;
  }

  applySnapshot(s: Snapshot) {
    this.halfTarget = s.half;
    if (!this.halfInit) { this.half = s.half; this.halfInit = true; }
    const serverMs = s.tick * TICK_MS;
    const sample = s.receivedAt - serverMs;
    // 가장 빨리 도착한 스냅샷을 기준으로 삼고(늦게 온 것에 끌려가지 않게), 시계가 조금씩 어긋나는 것만 천천히 따라간다.
    // 서버를 다시 켜서 틱 번호가 처음부터 시작하면 기준을 새로 잡는다
    if (this.clockOffset === null || Math.abs(sample - this.clockOffset) > 2000) {
      this.clockOffset = sample;
      this.entities.clear();
    } else if (sample < this.clockOffset) this.clockOffset = sample;
    else this.clockOffset += (sample - this.clockOffset) * 0.002;
    const seen = new Set<number>();
    for (const e of s.entities) {
      e.me = !this.spec && e.e === this.me.e; // 내 원은 서버가 표시하지 않는다: welcome으로 받은 내 번호로 찾는다
      seen.add(e.e);
      const i = this.entities.get(e.e) ?? { buf: [], cur: e };
      i.buf.push({ t: serverMs, s: e });
      while (i.buf.length > 2 && i.buf[0].t < serverMs - BUFFER_MS) i.buf.shift();
      i.cur = e;
      this.entities.set(e.e, i);
      if (e.me) this.reconcileMe(e);
    }
    for (const id of [...this.entities.keys()]) if (!seen.has(id)) this.entities.delete(id);
    for (const id of this.lingering) if (!seen.has(id)) { this.names.delete(id); this.lingering.delete(id); } // 화면에서 사라졌다: 남겨 둔 모습도 치운다
  }

  /**
   * 화면 좌표에 그려진 다른 플레이어의 엔티티 번호(정보 팝업, 4.11). 겹치면 위에 그려지는 작은 원을 고른다.
   * 손가락으로도 누르기 쉽게 화면에서 tolPx(마우스 14, 손가락 24)만큼은 맞은 것으로 본다. 내 원은 고르지 않는다.
   */
  entityAt(px: number, py: number, tolPx = 14): number | null {
    const p = this.screenToWorld(px, py), now = performance.now();
    const minR = tolPx / this.zoom; // 화면에서 이만큼(px)은 맞은 것으로 본다(마우스 14, 손가락 24)
    let best: { e: number; r: number } | null = null;
    for (const i of this.entities.values()) {
      const s = this.current(i, now);
      if (s.e === this.me.e || this.camouflaged(s.e, now)) continue; // 은신 중인 원은 누를 수 없다
      if (Math.hypot(s.x - p.x, s.y - p.y) <= Math.max(s.r, minR) && (!best || s.r < best.r)) best = { e: s.e, r: s.r };
    }
    return best?.e ?? null;
  }

  /** 봇이면 정보 팝업에 보일 값(이름·레벨·지금 점수, 트렌드 시티 순찰 봇·경찰 봇 여부). 사람이면 null. */
  botInfo(e: number): { nickname: string; level: number; score: number; patrol: boolean; cop: boolean } | null {
    const n = this.names.get(e), i = this.entities.get(e);
    if (!n?.bot || !i) return null;
    const patrol = n.patrol && this.city.on;
    return { nickname: n.nickname, level: n.level, score: Math.round(i.cur.score), patrol, cop: !patrol && this.city.on && this.roster.get(e)?.role === 'police' };
  }

  /** 한 플레이어·봇의 지금 정보(이름·레벨·점수·봇 여부). 방에 없거나 은신(유령)이어서 안 보이면 null. 클릭한 원의 정보 카드에 쓴다. */
  entityInfo(e: number): { nickname: string; level: number; score: number; bot: boolean; patrol: boolean; look: OrbLook } | null {
    const n = this.names.get(e), i = this.entities.get(e);
    if (!n || !i || this.camouflaged(e, performance.now())) return null;
    return { nickname: n.nickname, level: n.level, score: Math.round(i.cur.score), bot: n.bot, patrol: n.patrol,
      look: { bg: n.bg, borderColor: n.borderColor, borderWidth: n.borderWidth, art: n.art, borderEffect: n.borderEffect, bot: n.bot } };
  }

  /** 내 원의 모양(바탕색·테두리·그림·효과). 하단 정보 줄의 초상화에 쓴다. 아직 명단을 못 받았으면 null */
  meLook(): OrbLook | null {
    const n = this.names.get(this.me.e);
    return n ? { bg: n.bg, borderColor: n.borderColor, borderWidth: n.borderWidth, art: n.art, borderEffect: n.borderEffect, bot: false } : null;
  }

  /** 화면 좌표 → 월드 좌표(클릭 이동). 화면에 보이는 위치 기준이다. */
  screenToWorld(px: number, py: number) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: this.view.x + (px - rect.left - rect.width / 2) / this.zoom,
      y: this.view.y + (py - rect.top - rect.height / 2) / this.zoom,
    };
  }

  private resetMe(entityNo: number, x: number, y: number) {
    this.me = { ...this.me, e: entityNo, x, y, vx: 0, vy: 0, initialized: true };
    this.offset = { x: 0, y: 0 };
    this.view = { x, y };
    this.lastServerMe = null;
  }

  /** 서버가 보낸 내 위치와 예측을 맞춘다. 실제로 어긋났을 때만, 화면은 튀지 않게 고친다. */
  private reconcileMe(e: EntityState) {
    if (this.me.e !== e.e || !this.me.initialized) this.resetMe(e.e, e.x, e.y);
    this.me.r = e.r;
    const ex = e.x - this.me.x, ey = e.y - this.me.y, err = Math.hypot(ex, ey);
    const prev = this.lastServerMe;
    this.lastServerMe = { x: e.x, y: e.y };
    const serverMoving = prev !== null && Math.hypot(e.x - prev.x, e.y - prev.y) > 0.5;
    this.serverMoving = serverMoving;
    const meMoving = this.isMeMoving();
    const speed = (this.tuning?.maxSpeed ?? 240) * this.dashFactor() * this.self.speedMult();
    const tolerance = serverMoving || meMoving ? speed * (MOVING_TOLERANCE_SEC + this.rtt) : CORRECT_WHEN_STOPPED;
    if (err > SNAP_DISTANCE) {
      this.resetMe(e.e, e.x, e.y);
    } else if (err > tolerance) {
      // 예측 위치는 서버 위치로 옮기고, 화면에 그리는 위치는 그대로 둔 채 오프셋으로 천천히 따라간다
      this.me.x = e.x; this.me.y = e.y;
      this.offset.x -= ex; this.offset.y -= ey;
      if (import.meta.env.DEV) console.debug('[보정]', { err: +err.toFixed(2), serverMoving, meMoving });
    }
  }

  private isMeMoving() {
    return this.target !== null || this.input.dx !== 0 || this.input.dy !== 0 || Math.hypot(this.me.vx, this.me.vy) > 1;
  }

  /** 서버 시각으로 INTERP_DELAY만큼 늦은 때의 위치. 그 앞뒤 스냅샷 사이를 보간한다. */
  private current(i: Interp, now: number): EntityState {
    const buf = i.buf;
    if (buf.length === 0 || this.clockOffset === null) return i.cur;
    const rt = now - this.clockOffset - INTERP_DELAY;
    if (rt <= buf[0].t) return buf[0].s;
    const last = buf[buf.length - 1];
    if (rt >= last.t) return last.s;
    let k = buf.length - 1;
    while (k > 0 && buf[k - 1].t > rt) k--;
    const a = buf[k - 1], b = buf[k];
    const t = (rt - a.t) / Math.max(1, b.t - a.t);
    return { ...b.s, x: a.s.x + (b.s.x - a.s.x) * t, y: a.s.y + (b.s.y - a.s.y) * t, r: a.s.r + (b.s.r - a.s.r) * t };
  }

  /** 서버 Room.move와 같은 규칙으로 내 위치를 미리 움직인다(속도·감속·가속이 같아야 보정이 생기지 않는다). */
  /** 대시 배수(서버 Room.dashFactor와 같은 식): 대시 중이면 배수, 끝난 뒤 DASH_TAIL초 동안 (1 - k)²으로 1까지 */
  private dashFactor(): number {
    if (this.dashLeft > 0) return this.dashMult;
    const k = -this.dashLeft / DASH_TAIL;
    return k >= 1 ? 1 : 1 + (this.dashMult - 1) * (1 - k) * (1 - k);
  }

  private predictMe(dt: number) {
    if (this.self.pull) { this.self.tick(dt); this.pullStep(dt); return; } // 갈고리에 끌려오는 중: 입력으로 움직이지 않는다(4.33). 걸린 효과의 시간은 흐른다
    if (this.self.stunned) { // 스턴: 입력으로 움직이지 않는다(서버도 조작만 받아 두고 멈춰 있다)
      this.self.tick(dt);
      this.dashLeft = Math.max(-DASH_TAIL, this.dashLeft - dt);
      this.me.vx = 0; this.me.vy = 0; this.target = null;
      return;
    }
    const speed = (this.tuning?.maxSpeed ?? 240) * this.dashFactor() * this.self.speedMult(); // 크기와 관계없이 같다. 대시 중이면 배수(끝난 뒤 0.5초에 걸쳐 1로), 슬로우 중이면 느려진다
    this.dashLeft = Math.max(-DASH_TAIL, this.dashLeft - dt);
    this.self.tick(dt);
    let wantX = 0, wantY = 0;
    if (this.input.dx || this.input.dy) {
      const len = Math.hypot(this.input.dx, this.input.dy);
      const k = len > 1 ? 1 / len : 1;
      wantX = this.input.dx * k * speed; wantY = this.input.dy * k * speed;
    } else if (this.target) {
      const dx = this.target.x - this.me.x, dy = this.target.y - this.me.y, d = Math.hypot(dx, dy);
      if (d < 4) this.target = null;
      else { const s = speed * Math.min(1, d / 120); wantX = (dx / d) * s; wantY = (dy / d) * s; }
    }
    if (this.self.has('confuse')) { wantX = -wantX; wantY = -wantY; } // 혼란: 조작 방향이 반대다(서버 Room.advance와 같다)
    // 속도 차이가 지수로 줄어드는 식을 정확히 푼다. 서버와 같은 식이라 프레임 간격·틱 간격과 관계없이 같은 곳에 간다
    const e = Math.exp(-ACCEL_RATE * dt), moved = (1 - e) / ACCEL_RATE;
    this.me.x += wantX * dt + (this.me.vx - wantX) * moved; this.me.y += wantY * dt + (this.me.vy - wantY) * moved;
    this.me.vx = wantX + (this.me.vx - wantX) * e; this.me.vy = wantY + (this.me.vy - wantY) * e;
    if (this.knock) {
      // 서버와 같은 식: 남은 거리 비율 (남은 시간/T)³, 처음에 빠르고 점점 느려진다
      const k = this.knock, before = k.left / k.total, after = Math.max(0, k.left - dt) / k.total;
      const share = before ** 3 - after ** 3;
      this.me.x += k.dx * share; this.me.y += k.dy * share;
      k.left -= dt;
      if (k.left <= 0) this.knock = null;
    }
    const lim = this.half - this.me.r;
    this.me.x = Math.max(-lim, Math.min(lim, this.me.x));
    this.me.y = Math.max(-lim, Math.min(lim, this.me.y));
    this.city.pushWalls(this.me, this.halfTarget); // 트렌드 시티 건물(서버 CityMap.push와 같은 식)
    this.confineJail();
    if (this.city.on) {
      const d = this.city.district(this.me.x, this.me.y, this.halfTarget);
      if (d !== this.myDistrict) { const first = this.myDistrict === null; this.myDistrict = d; if (!first) this.onCityDistrict?.(d, this.city.rules); }
    }
  }

  /** 감옥에 있으면 내 예측 위치를 감옥 칸 안으로 자른다(서버 City와 같은 식, 서버가 아는 활동 영역 기준) */
  private confineJail() {
    if (!this.city.on || !this.city.myJailed) return;
    const p = this.city.confine(this.me.x, this.me.y, this.me.r, this.halfTarget);
    this.me.x = p.x; this.me.y = p.y;
  }

  /** 서버 Room.pullHooked와 같은 식: 남은 시간에 맞춰 쓴 원과 닿는 자리까지 당겨진다. */
  private pullStep(dt: number) {
    const p = this.self.pull;
    if (!p) return;
    const o = this.entityPos(p.byE, performance.now());
    if (o) {
      const dx = o.x - this.me.x, dy = o.y - this.me.y, d = Math.hypot(dx, dy), gap = d - (this.me.r + o.r) * 0.98;
      if (gap > 0 && d > 1e-6) {
        const k = p.left <= dt ? 1 : dt / p.left;
        this.me.x += (dx / d) * gap * k; this.me.y += (dy / d) * gap * k;
      }
    }
    p.left -= dt;
    this.me.vx = 0; this.me.vy = 0;
    if (p.left <= 0) this.self.pull = null;
    const lim = this.half - this.me.r;
    this.me.x = Math.max(-lim, Math.min(lim, this.me.x));
    this.me.y = Math.max(-lim, Math.min(lim, this.me.y));
    this.city.pushWalls(this.me, this.halfTarget); // 트렌드 시티 건물(서버 CityMap.push와 같은 식)
    this.confineJail();
    if (this.city.on) {
      const d = this.city.district(this.me.x, this.me.y, this.halfTarget);
      if (d !== this.myDistrict) { const first = this.myDistrict === null; this.myDistrict = d; if (!first) this.onCityDistrict?.(d, this.city.rules); }
    }
  }

  /**
   * 예측을 now(ms)까지 진행한다. 서버 틱처럼 50ms씩 나눠 계산해서, 모바일에서 프레임이 늦게 와도 그 시간만큼 빠짐없이 움직인다
   * (시간을 버리면 내 원이 서버보다 뒤처지고, 그 차이를 보정하느라 화면이 튄다).
   */
  private predictUntil(now: number) {
    let dt = Math.min(PREDICT_MAX, (now - this.predictedAt) / 1000);
    if (dt <= 0) return;
    this.predictedAt = now;
    if (!this.me.initialized) return;
    while (dt > 0) {
      const step = Math.min(PREDICT_STEP, dt);
      this.predictMe(step);
      dt -= step;
    }
  }

  private frame(rafTime: number) {
    const dt = Math.min(0.1, (rafTime - this.last) / 1000);
    this.last = rafTime;
    const now = rafTime;
    // 활동 영역의 벽을 서버 값으로 부드럽게 이동한다(커지거나 줄 때 계단처럼 튀지 않게)
    if (this.half !== this.halfTarget) {
      this.half += (this.halfTarget - this.half) * Math.min(1, dt * 5);
      if (Math.abs(this.halfTarget - this.half) < 0.5) this.half = this.halfTarget;
    }
    if (!this.spec) this.predictUntil(performance.now()); // 조작 시각과 같은 시계로 잰다
    // 보정 오프셋은 움직이는 동안(또는 크게 어긋났을 때)만 줄인다. 멈춘 상태에서 작은 보정이 눈에 보이지 않게 하려는 것이다
    if (!this.spec && this.isMeMoving() || this.serverMoving || Math.hypot(this.offset.x, this.offset.y) > HIDDEN_OFFSET_LIMIT) {
      const decay = Math.exp(-dt / SMOOTH_TAU);
      this.offset.x *= decay; this.offset.y *= decay;
    }
    this.view = { x: this.me.x + this.offset.x, y: this.me.y + this.offset.y };

    // 캔버스 크기는 정수로 맞춘다. DPR이 2.625처럼 소수인 휴대폰에서 w × dpr이 소수라 매 프레임 크기를 다시 정하며
    // 캔버스를 통째로 새로 만들던 문제(모바일 끊김·깜빡임)를 막는다
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw; this.canvas.height = ph;
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 줌: 1 / (1 + (r − 16) / 계수), 0.5초에 걸쳐 부드럽게(4.2).
    // 작은 화면(모바일)은 짧은 변 비율만큼 더 줌아웃하고, 내 원이 짧은 변의 25%를 넘지 않게 한다
    const minR = this.tuning?.minRadius ?? 16;
    const short = Math.min(w, h);
    if (this.spec) this.updateSpectatorCamera(dt);
    const viewScale = Math.max(VIEW_MIN_SCALE, Math.min(1, (short / VIEW_REF_SHORT) ** VIEW_SHRINK_POW));
    const radiusZoom = 1 / (1 + Math.max(0, this.me.r - minR) / (this.tuning?.zoomFactor ?? 280));
    const widen = 1 / Math.max(0.25, this.tuning?.viewRange ?? VIEW_RANGE_DEFAULT);
    const targetZoom = Math.min(radiusZoom * viewScale * widen, (short * ME_MAX_SHARE) / (2 * Math.max(this.me.r, 1)));
    if (!this.spec) this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 6);
    this.reportView(w, h, targetZoom, now);

    // 아레나 바깥은 어둡게
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    const shake = this.hitFx.shakeOffset(now), punch = this.zoom * this.hitFx.zoomMul(now); // 화면 흔들림·확대 튕김은 그림에만 적용한다(조작 좌표는 그대로)
    ctx.translate(w / 2 + shake.x, h / 2 + shake.y);
    ctx.scale(punch, punch);
    ctx.translate(-this.view.x, -this.view.y);

    const half = this.half;
    if (!this.theme.drawFloor(ctx, half, this.view, this.zoom, w, h, now)) {
      ctx.fillStyle = '#1f2a37'; // 짙은 회청색 바닥
      ctx.fillRect(-half, -half, half * 2, half * 2);
    }
    if (this.city.on) this.city.drawFloor(ctx, half, this.view, this.zoom, w, h, this.theme.night, (x0, y0, x1, y1) => this.theme.gradeArea(ctx, x0, y0, x1, y1)); // 트렌드 시티 구역(켜진 방만)
    this.zones.draw(ctx, now, this.view, this.zoom, w, h);
    this.drawGrid(ctx, w, h);
    ctx.strokeStyle = this.theme.wallColor ?? 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 4 / this.zoom;
    ctx.strokeRect(-half, -half, half * 2, half * 2);

    this.drawRipples(ctx, now);
    this.orbs.draw(ctx, now, this.view, this.zoom, w, h);
    this.monsters.update(dt);
    this.monsters.drawBody(ctx, now, this.zoom); // 보스 몸과 패턴 예고는 모든 원 아래(4.35)
    this.city.drawTruck(ctx, half, this.zoom, now); // 트렌드 시티 구슬 수송차(원 아래)

    // 작은 아이콘을 위에 그리려고 큰 것부터
    const list = [...this.entities.values()].map((i) => {
      const s = this.current(i, now);
      const r = s.r * this.orbs.gulpScale(s.e, now);
      if (this.spec) return { ...s, r: Math.max(r, 3 / this.zoom) }; // 멀리서 봐도 점이 보이게
      return s.me ? { ...s, x: this.view.x, y: this.view.y, r } : { ...s, r };
    }).sort((a, b) => b.r - a.r);
    const viewHalfW = w / 2 / this.zoom, viewHalfH = h / 2 / this.zoom;
    this.updateHeadings(list, dt);
    // 이동 효과(4.23)는 모든 원 아래에 그린다. 화면 근처의 원만 새 입자를 만든다
    for (const e of list) {
      const info = this.names.get(e.e);
      if (!info?.trail || info.bot || this.camouflaged(e.e, performance.now())) continue; // 은신 중에는 이동 효과도 남기지 않는다
      if (Math.abs(e.x - this.view.x) > viewHalfW + e.r * 4 || Math.abs(e.y - this.view.y) > viewHalfH + e.r * 4) continue;
      this.trails.update(e.e, info.trail, e.x, e.y, e.r, now, info.bg);
    }
    this.trails.draw(ctx, now, dt);
    for (const e of list) {
      if (Math.abs(e.x - this.view.x) > viewHalfW + e.r || Math.abs(e.y - this.view.y) > viewHalfH + e.r) continue; // 화면 밖은 그리지 않는다
      this.drawEntity(ctx, e);
    }
    this.orbs.drawEaten(ctx, now, this.zoom, (e, t) => this.entityPos(e, t));
    this.drawBubbles(ctx, now);
    this.drawEmotes(ctx, now);
    this.hp.drawPops(ctx, now, this.zoom, (e, t) => (this.camouflaged(e, t) ? null : this.entityPos(e, t)));
    this.drawInvincibles(ctx, now);
    this.city.drawLiveBoard(ctx, half, this.zoom, now); // 생방송: 송신탑 전광판(원 위)
    this.city.drawArrests(ctx, now, this.zoom, (e) => (this.camouflaged(e, now) ? null : this.entityPos(e, now))); // 체포 진행 고리
    this.drawBotHint(ctx, now);
    this.drawStealthTimer(ctx, now);
    this.drawHiddenWarning(ctx, now);
    this.drawFollowMark(ctx, now);
    this.fx.drawActive(ctx, now, this.zoom, (e, t) => this.entityPos(e, t)); // 충격파·갈고리(4.33)
    this.drawLevelFxs(ctx, now);
    this.hitFx.drawWorld(ctx, now, this.zoom);
    this.monsters.drawOver(ctx, now, this.zoom); // 퍼지는 충격고리·피해 숫자(4.35)
    ctx.restore();
    this.theme.drawOverlay(ctx, w, h, now); // 시간대 빛깔·입자·날씨는 월드 그림 위, 화면 가림막·미니맵 아래
    this.hitFx.drawScreen(ctx, w, h, now); // 번쩍임·큰 글자 배너는 그 위
    const dark = this.isDark(now);
    if (dark) this.drawDarkness(ctx, w, h, now);
    if (!this.spec) this.drawFloatTexts(ctx, w, h, now);
    if (!dark && (this.minimapVisible || this.minimapBig) && (this.me.initialized || this.spec)) this.drawMinimap(ctx, w, h);
  }

  /** 관전 카메라: 전체 보기면 아레나 전체, 따라가기면 그 원, 아니면 사용자가 둔 자리. 배율은 바로 적용한다(손에 붙는 확대) */
  private updateSpectatorCamera(dt: number) {
    const sp = this.spec;
    if (!sp) return;
    const { min, max } = this.specZoomLimits();
    if (sp.fit) { sp.x = 0; sp.y = 0; sp.zoom = this.fitZoom(); }
    if (sp.follow !== null) {
      const p = this.spectatorPosition(sp.follow);
      if (p) { const k = Math.min(1, dt * 8); sp.x += (p.x - sp.x) * k; sp.y += (p.y - sp.y) * k; } else sp.follow = null; // 나갔으면 해제
    }
    sp.zoom = Math.max(min, Math.min(max, sp.zoom));
    this.zoom = sp.zoom;
    this.view = { x: sp.x, y: sp.y };
  }

  /** 미니맵(4.2): 활동 영역 전체에 큰 아이콘 상위 20명, 내 위치, 지금 화면에 보이는 범위를 그린다. */
  private drawMinimap(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const big = this.minimapBig;
    // 세로 폰은 화면이 좁아 왼쪽 위를 덜 가리게 더 작게(터치로 크게 볼 수 있다)
    const portraitPhone = window.matchMedia?.('(max-width: 760px) and (orientation: portrait)').matches ?? false;
    const small = Math.round(Math.max(portraitPhone ? MINIMAP_MIN_PHONE : MINIMAP_MIN, Math.min(MINIMAP_MAX, Math.min(w, h) * (portraitPhone ? 0.21 : 0.24))));
    if (small !== this.minimapSize) {
      this.minimapSize = small;
      this.canvas.parentElement?.style.setProperty('--minimap-size', `${small}px`);
    }
    // 크게 보기: 화면 짧은 쪽의 82%(최대 760px)를 가운데에. 평소 미니맵은 PC는 오른쪽 아래, 모바일(세로·가로)은 왼쪽 위(접속 인원 줄 아래)
    const size = big ? Math.round(Math.min(760, Math.min(w, h) * 0.82)) : small;
    const phone = window.matchMedia?.('(max-width: 760px) and (orientation: portrait), (orientation: landscape) and (max-height: 520px) and (pointer: coarse)').matches ?? false; // 모바일(세로·가로)은 왼쪽 위
    const x0 = big ? Math.round((w - size) / 2) : phone ? 8 : w - size - MINIMAP_MARGIN;
    const portraitNarrow = window.matchMedia?.('(max-width: 760px) and (orientation: portrait)').matches ?? false; // 세로 좁은 화면에서만 보스 띠 아래로(가로는 띠가 작고 가운데라 겹치지 않는다)
    const y0 = big ? Math.round((h - size) / 2) : phone ? Math.max(MINIMAP_TOP_PHONE, portraitNarrow && this.bossBottom > 0 ? Math.round(this.bossBottom) + 8 : 0) : h - size - MINIMAP_MARGIN;
    if (!big) this.minimapRect = { x0, y0, size };
    if (big) { ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.fillRect(0, 0, w, h); } // 뒤를 어둡게
    const s = size / (this.half * 2);
    const toX = (wx: number) => x0 + (wx + this.half) * s;
    const toY = (wy: number) => y0 + (wy + this.half) * s;

    ctx.save();
    ctx.fillStyle = 'rgba(11,15,23,0.72)';
    ctx.fillRect(x0, y0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, size - 1, size - 1);
    ctx.beginPath(); ctx.rect(x0, y0, size, size); ctx.clip();

    // 지금 화면에 보이는 범위
    const vw = (w / this.zoom) * s, vh = (h / this.zoom) * s;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(toX(this.view.x) - vw / 2, toY(this.view.y) - vh / 2, vw, vh);

    this.city.drawMinimapFloor(ctx, toX, toY, this.half); // 트렌드 시티 구역 색(켜진 방만)
    this.zones.drawMinimap(ctx, toX, toY, s); // 세이프존
    this.monsters.drawMinimap(ctx, toX, toY, s, big); // 보스 몸(4.35)
    // ? 구슬은 작은 금색 점, ! 구슬은 붉은 점으로
    for (const o of this.orbs.all()) {
      ctx.fillStyle = o.prize ? 'rgba(255,90,90,0.95)' : 'rgba(255,200,74,0.9)';
      ctx.beginPath(); ctx.arc(toX(o.x), toY(o.y), (o.prize ? 2.2 : 1.6) * (big ? 1.7 : 1), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(200,215,235,0.75)';
    const now = performance.now();
    for (const m of this.minimap) {
      if (m.e === this.me.e) continue; // 나는 예측 위치로 따로 그린다
      // 큰 화면과 같은 스냅샷(초당 10번, 보간)으로 그려서 부드럽게 움직인다. 스냅샷에 없는 원만 미니맵 값을 이어 그린다
      const i = this.entities.get(m.e);
      const p = i ? this.current(i, now) : this.minimapLerp(m, now);
      const mn = this.names.get(m.e), patrol = this.city.on && !!mn?.patrol;
      const botCop = this.city.on && !patrol && !!mn?.bot && this.roster.get(m.e)?.role === 'police'; // 경찰 봇(일반 봇이 경찰 근무 중)
      ctx.fillStyle = patrol || botCop ? '#2a6bff' : mn?.bot ? 'rgba(217,83,79,0.85)' : 'rgba(200,215,235,0.75)'; // 봇은 빨간 점, 경찰 봇은 파란 점, 순찰 봇은 흰 테두리의 파란 점
      const dotR = Math.max(big ? 3.5 : 2, p.r * s);
      ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), dotR, 0, Math.PI * 2); ctx.fill();
      if (patrol) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke(); }
      if (big) { // 크게 볼 때는 점마다 이름을 보여 준다(작은 원·봇도)
        const nm = this.names.get(m.e)?.nickname;
        if (nm) { ctx.font = '600 11px "Noto Sans KR", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(nm, toX(p.x), toY(p.y) - dotR - 2); ctx.fillStyle = '#eaf0f8'; ctx.fillText(nm, toX(p.x), toY(p.y) - dotR - 2); }
      }
    }
    if (!this.spec && !this.dead) {
      ctx.fillStyle = '#3fb68b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(toX(this.view.x), toY(this.view.y), Math.max(big ? 5 : 3, this.me.r * s), 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    this.city.drawMinimapEvents(ctx, toX, toY, this.half, big); // 수송차·세일·생방송
    this.city.drawMinimapWanted(ctx, toX, toY, big); // 수배자 점과 별 수(서버가 받는 사람에 맞게 거른 목록)
    this.city.drawMinimapNames(ctx, toX, toY, this.half, this.dead ? null : this.view, { x0, y0, size }, big); // 지금 있는 구역 이름(관전 중이면 보고 있는 곳)
    // 안내: 작은 미니맵은 오른쪽 위 모서리에 ⤢(누르면 크게), 크게 볼 때는 아래에 닫는 법
    ctx.font = big ? '600 13px "Noto Sans KR", system-ui, sans-serif' : '700 12px system-ui, sans-serif';
    ctx.textAlign = big ? 'center' : 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
    if (big) ctx.fillText(tr('gamescreen.minimapBigHint'), x0 + size / 2, y0 + size - 8);
    else ctx.fillText('⤢', x0 + size - 5, y0 + 15);
    ctx.restore();
    if (big) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(x0 - 1, y0 - 1, size + 2, size + 2); ctx.restore(); }
  }

  /** 세이프존(4.22): 반투명 칸과 테두리. 무작위 존은 남은 시간을 보여 주고 끝나기 30초 전부터 깜빡인다. */
  private drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const half = this.half;
    const vw = w / 2 / this.zoom, vh = h / 2 / this.zoom;
    const x0 = Math.max(-half, this.view.x - vw), x1 = Math.min(half, this.view.x + vw);
    const y0 = Math.max(-half, this.view.y - vh), y1 = Math.min(half, this.view.y + vh);
    // 줌아웃해도 화면 간격이 40px 아래로 촘촘해지지 않게 격자 간격을 2배씩 키운다(바닥이 지나가는 속도감 유지, 4.2).
    let mul = 1;
    while (GRID_SMALL * mul * this.zoom < 40 && mul < 1024) mul *= 2;
    for (const [step, width] of [[GRID_SMALL * mul, 1], [GRID_BIG * mul, 2]] as const) {
      ctx.strokeStyle = this.theme.gridColor ?? 'rgba(220,230,255,0.15)';
      ctx.lineWidth = width / this.zoom;
      ctx.beginPath();
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
      ctx.stroke();
    }
  }

  /**
   * 대시 꼬리 빛(4.27): 원이 실제로 지나온 경로를 따라 휘어지는 하늘색 꼬리. 방향을 꺾으면 꼬리도 부드러운 곡선으로 따라온다.
   * 경로는 대시 중 프레임마다 기록하고(너무 가까운 점은 건너뜀), 꼬리 길이만큼만 남긴다. 아직 경로가 짧은 대시 시작 직후에는
   * 진행 방향의 반대쪽으로 곧게 이어 붙여 처음부터 같은 길이로 보이게 한다.
   * 한 번 칠하면 끝이 둥글고 가장자리가 층진 띠가 되므로, 같은 경로를 "짧을수록 넓은" 여러 겹으로 겹쳐 그린다. 머리 쪽은 겹이 쌓여 진하고
   * 꼬리 끝은 한 겹이라 옅고 좁아져 이음새 없이 사라진다.
   */
  private drawWake(ctx: CanvasRenderingContext2D, e: EntityState, now: number, k: number, px: number) {
    const baseLen = e.r * 2.8 + 56 * px; // 가만히 서 있어도 보이는 최소 길이(큰 원에서는 이 길이가 그대로 쓰인다)
    // 1) 경로 기록: 오래 끊겼거나 갑자기 멀리 이동(재접속·순간 이동)했으면 처음부터 다시
    let rec = this.dashPaths.get(e.e);
    if (!rec || now - rec.at > 150) { rec = { pts: [], at: now }; this.dashPaths.set(e.e, rec); }
    rec.at = now;
    const newest = rec.pts[rec.pts.length - 1];
    if (newest && Math.hypot(e.x - newest.x, e.y - newest.y) > 400 * px + e.r * 4) rec.pts.length = 0;
    const last = rec.pts[rec.pts.length - 1];
    if (!last || Math.hypot(e.x - last.x, e.y - last.y) >= Math.max(e.r * 0.15, 3 * px)) rec.pts.push({ x: e.x, y: e.y, t: now });

    // 꼬리 길이: 최근 WAKE_MS 동안 지나온 거리(빠를수록 길다). 꺾는 구간이 곡선으로 충분히 보이게 하되, 처음 길이의 WAKE_MAX배까지만 늘린다
    let travelled = 0, from = { x: e.x, y: e.y };
    for (let i = rec.pts.length - 1; i >= 0 && now - rec.pts[i].t <= WAKE_MS; i--) {
      travelled += Math.hypot(rec.pts[i].x - from.x, rec.pts[i].y - from.y); from = rec.pts[i];
    }
    const wakeLen = Math.min(baseLen * WAKE_MAX, Math.max(baseLen, travelled));
    // 2) 머리(지금 위치)에서 거꾸로 따라가며 꼬리 길이만큼 모은다
    const path: { x: number; y: number }[] = [{ x: e.x, y: e.y }];
    let len = 0;
    let keepFrom = 0;
    for (let i = rec.pts.length - 1; i >= 0 && len < wakeLen; i--) {
      const q = rec.pts[i], prev = path[path.length - 1];
      const d = Math.hypot(q.x - prev.x, q.y - prev.y);
      if (d < 0.01) continue;
      if (len + d >= wakeLen) {
        const f = (wakeLen - len) / d; // 길이를 넘는 마지막 구간은 딱 맞게 자른다
        path.push({ x: prev.x + (q.x - prev.x) * f, y: prev.y + (q.y - prev.y) * f });
        len = wakeLen; keepFrom = Math.max(0, i - 1);
        break;
      }
      path.push(q); len += d;
    }
    if (keepFrom > 0) rec.pts.splice(0, keepFrom); // 꼬리보다 오래된 점은 버린다
    if (len < wakeLen) {
      // 경로가 아직 짧다: 마지막 구간의 방향(없으면 거북이 머리 방향)으로 곧게 이어 붙인다
      let bx: number, by: number;
      if (path.length >= 2) {
        const a = path[path.length - 2], c = path[path.length - 1], d = Math.hypot(c.x - a.x, c.y - a.y) || 1;
        bx = (c.x - a.x) / d; by = (c.y - a.y) / d;
      } else {
        const ang = (this.headings.get(e.e)?.a ?? 0) - Math.PI / 2;
        bx = -Math.cos(ang); by = -Math.sin(ang);
      }
      const c = path[path.length - 1];
      path.push({ x: c.x + bx * (wakeLen - len), y: c.y + by * (wakeLen - len) });
      len = wakeLen;
    }

    // 3) 경로 위의 누적 길이로, 머리에서 frac만큼까지의 점들을 돌려준다
    const cum: number[] = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    const total = cum[cum.length - 1] || 1;
    const upTo = (frac: number) => {
      const target = total * frac, out = [path[0]];
      for (let i = 1; i < path.length; i++) {
        if (cum[i] >= target) {
          const f = (target - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
          out.push({ x: path[i - 1].x + (path[i].x - path[i - 1].x) * f, y: path[i - 1].y + (path[i].y - path[i - 1].y) * f });
          return out;
        }
        out.push(path[i]);
      }
      return out;
    };
    // 점들을 지나는 부드러운 곡선(이웃한 점의 중간점을 끝으로 하는 2차 곡선)
    const trace = (pts: { x: number; y: number }[]) => {
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      if (pts.length > 1) ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    };

    // 4) 겹쳐 그리기: j번째 겹은 머리에서 (j+1)/L 길이까지, 길수록 좁다. 머리 쪽 누적 진하기가 처음 꼬리(0.62)와 같도록 겹당 진하기를 정한다
    const L = 14, full = Math.max(e.r * 1.9, 14 * px), layerAlpha = (1 - Math.pow(1 - 0.62, 1 / L)) * k;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(127,219,255,${layerAlpha})`;
    for (let j = 0; j < L; j++) {
      const frac = (j + 1) / L;
      ctx.lineWidth = full * (0.1 + 0.9 * (1 - frac + 1 / L) ** 1.15);
      trace(upTo(frac)); ctx.stroke();
    }
    // 가운데 밝고 가는 심: 속도감을 주는 흰 줄기(꼬리 앞쪽 절반만)
    ctx.strokeStyle = `rgba(214,245,255,${0.42 * k})`;
    ctx.lineWidth = Math.max(2 * px, e.r * 0.16);
    trace(upTo(0.5)); ctx.stroke();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }

  /**
   * 대시 강조(4.27): 누구 화면에서나 보이게 하늘색·흰색으로(콤보 불꽃의 주황과 구분). 둘레 빛, 뒤로 늘어나는 속도선, 시작할 때 퍼지는
   * 충격파 고리는 원 뒤에(front=false), 시작할 때 튀어 오르는 ⚡는 원 위에(front=true) 그린다. 멀리서도 보이게 최소 두께를 화면 픽셀로 잡는다.
   * 모션 줄이기 설정과 관계없이 그리되(알아볼 수 있어야 하므로), 깜빡임 없이 부드럽게 나타나고 사라진다.
   */
  private drawDashFx(ctx: CanvasRenderingContext2D, e: EntityState, front: boolean) {
    const fx = this.dashFx.get(e.e);
    if (!fx) return;
    const now = performance.now(), t = now - fx.at;
    if (t >= fx.ms) { if (front) { this.dashFx.delete(e.e); this.dashPaths.delete(e.e); } return; }
    const px = 1 / this.zoom;
    if (front) {
      if (t < 700) {
        const s = t / 700;
        ctx.globalAlpha = 1 - s * s;
        ctx.font = `${Math.max(18 * px, e.r * 0.8)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('⚡', e.x, e.y - e.r - (8 + 34 * (1 - (1 - s) ** 2)) * px);
        ctx.globalAlpha = 1;
      }
      return;
    }
    const k = Math.min(1, t / 150) * Math.min(1, (fx.ms - t) / 350); // 나타나고 사라질 때 부드럽게
    const wob = this.reducedMotion ? 0 : Math.sin(now / 140);
    // 둘레 빛: 넓고 옅은 띠 + 좁고 진한 띠
    for (const [w, a] of [[Math.max(16 * px, e.r * 0.5), 0.16], [Math.max(6 * px, e.r * 0.18), 0.42]] as const) {
      ctx.strokeStyle = `rgba(127,219,255,${a * k * (0.88 + 0.12 * wob)})`;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + w / 2, 0, Math.PI * 2); ctx.stroke();
    }
    this.drawWake(ctx, e, now, k, px);
    // 시작 충격파: 0.5초 동안 퍼지며 옅어지는 고리
    if (t < 500) {
      const s = t / 500, ease = 1 - (1 - s) ** 3;
      ctx.strokeStyle = `rgba(190,238,255,${0.9 * (1 - s)})`;
      ctx.lineWidth = Math.max(2 * px, e.r * 0.09) * (1 - s * 0.6);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (10 * px + e.r * 0.9) * ease, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /** 남에게 안 보이거나 사라지는·나타나는 중인 원인가(4.33): 은신(유령)이고 내 원이 아니다. 관전은 모두 본다 */
  private camouflaged(e: number, now: number) { return !this.spec && e !== this.me.e && this.fx.stealthProgress(e, now) > 0; }

  /**
   * 은신(유령, 4.33): 들어갈 때와 풀릴 때 부드럽게 사라지고 나타난다(끊긴 것과 구분되게). 은신 중에는 남에게는 아무것도 그리지 않고
   * (원·테두리·이름·칭호·효과가 모두 배경색과 같게 보인다), 나(와 관전)에게는 반투명하게 그리며 내 원에는 둘레에 점선 고리를 더한다.
   */
  private drawEntity(ctx: CanvasRenderingContext2D, e: EntityState) {
    const now = performance.now(), prog = this.fx.stealthProgress(e.e, now);
    if (prog <= 0) { this.drawEntityBody(ctx, e); return; }
    const target = e.me ? 0.5 : this.spec ? 0.3 : 0; // 완전히 은신했을 때 보이는 정도
    const wob = e.me && prog >= 1 && !this.reducedMotion ? Math.sin(now / 90) * 0.04 : 0;
    const alpha = 1 + (target - 1) * prog + wob;
    if (alpha <= 0.01) return;
    // 그림 일부가 globalAlpha를 직접 바꾸므로(거북이 부위) 임시 캔버스에 그린 뒤 한꺼번에 투명하게 올린다
    const z = this.zoom, dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1), scale = z * dpr;
    const margin = e.r * 0.8 + 70 / z, size = Math.ceil((e.r + margin) * 2 * scale);
    if (size > 2048 || size < 2) { this.drawEntityBody(ctx, e); return; }
    const c = this.stealthCanvas ?? (this.stealthCanvas = document.createElement('canvas'));
    if (c.width !== size || c.height !== size) { c.width = size; c.height = size; }
    const oc = c.getContext('2d');
    if (!oc) { this.drawEntityBody(ctx, e); return; }
    oc.setTransform(1, 0, 0, 1, 0, 0);
    oc.clearRect(0, 0, size, size);
    oc.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    this.drawEntityBody(oc, { ...e, x: 0, y: 0 });
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(c, e.x - size / 2 / scale, e.y - size / 2 / scale, size / scale, size / scale);
    ctx.restore();
    if (e.me && prog >= 1) this.fx.drawStealthRing(ctx, e.x, e.y, e.r, now, z);
  }

  private drawEntityBody(ctx: CanvasRenderingContext2D, e: EntityState) {
    const lvl = Math.min(e.level, 10);
    if (e.me) this.meScore = e.score;
    // 옅은 그림자는 shadowBlur 대신 살짝 큰 반투명 원으로 그린다(shadowBlur는 휴대폰에서 매우 느리다)
    const sh = this.theme.shadow(); // 조명이 켜져 있으면 해(달)의 반대쪽으로 그림자가 드리운다(4.38)
    ctx.fillStyle = `rgba(0,0,0,${sh ? sh.a : 0.28})`;
    ctx.beginPath(); ctx.arc(e.x + (sh ? sh.dx * e.r : 0), e.y + (sh ? sh.dy * e.r : e.r * 0.05 + 1 / this.zoom), e.r + 3 / this.zoom, 0, Math.PI * 2); ctx.fill();
    const look = this.names.get(e.e);
    const t = performance.now() / 1000;
    // 콤보 불꽃(4.25): 원보다 먼저 그려 둘레 바깥으로만 타오르게 한다
    if (look && look.combo >= this.flameAt) drawComboFlames(ctx, e.x, e.y, e.r, t, 1 / this.zoom);
    if (this.city.on && look?.patrol) {
      // 트렌드 시티 순찰 봇: 파란 경찰 몸과 방패 배지만 그린다(레벨 오라·그림·거북이 없음). 경광등·이름표는 아래에서 그대로
      this.drawDashFx(ctx, e, false);
      this.city.drawPatrolBody(ctx, e.x, e.y, e.r, performance.now(), this.zoom);
      this.drawEntityTop(ctx, e);
      return;
    }
    if (look && !look.bot) drawLevelAura(ctx, e.x, e.y, e.r, e.level, t, 1 / this.zoom); // 레벨 등급 오라(4.40)
    this.drawDashFx(ctx, e, false); // 대시: 빛·속도선·충격파는 원 뒤(4.27)
    // 바탕색: 봇은 빨간색(4.21), 사람은 꾸민 색(10레벨부터, 4.9). 꾸미지 않았으면 성장 캐릭터의 정해진 색
    // 꾸미지 않은 성장 캐릭터는 레벨에 따라 바탕색이 바뀐다(레벨 구간별 색, 100레벨은 무지개, 4.9). 색을 고르거나 픽셀 그림을 쓰면 그대로 쓴다
    if (!look?.bot && !look?.art && isDefaultBg(look?.bg)) paintBase(ctx, e.x, e.y, e.r, levelBadge(e.level));
    else {
      ctx.fillStyle = look?.bot ? BOT_BASE : look?.bg ?? TURTLE_BASE;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    }
    // 픽셀 그림(4.9)이 있으면 성장 캐릭터 대신 그린다. 아직 못 받았으면 받는 동안 거북이를 그린다
    const art = look?.art && !look.bot ? artImage(look.art) : null;
    if (art) {
      const h = this.headings.get(e.e);
      const pose = h ? artPose(h.t, h.face) : { scaleX: 1 as const, rotation: 0 }; // 가는 방향을 바라보고, 세로축을 넘으면 바로 좌우 반전
      drawArt(ctx, art, e.x, e.y, e.r, pose.scaleX, pose.rotation);
    }
    // 레벨이 오를수록 거북이 부위가 하나씩 생기고 선명해진다(4.9). 테두리를 그 위에 그려 가장자리를 깔끔하게 덮는다
    else drawTurtle(ctx, e.x, e.y, e.r, lvl, this.headings.get(e.e)?.a ?? 0);
    ctx.strokeStyle = look?.borderColor ?? '#11372a';
    ctx.lineWidth = borderLineWidth(e.r, look?.borderWidth ?? null);
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.stroke();
    if (look && !look.bot) {
      // 테두리 효과(4.9)
      drawBorderEffect(ctx, look.borderEffect, e.x, e.y, e.r, look.bg, look.borderColor ?? '#ffffff', ctx.lineWidth as number, t, 1 / this.zoom);
    }
    if (e.me || (this.spec && this.spec.follow === e.e)) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, 3 / this.zoom);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4 / this.zoom, 0, Math.PI * 2); ctx.stroke();
    }
    this.drawEntityTop(ctx, e);
  }

  /** 원 몸 위에 얹는 것: 시티 표시(경광등·★·철창), 대시 ⚡, 체력바, 이름표 */
  private drawEntityTop(ctx: CanvasRenderingContext2D, e: EntityState) {
    if (this.city.on) this.city.drawEntityMarks(ctx, e.x, e.y, e.r, this.roster.get(e.e), this.zoom, performance.now(), this.hp.hasBar(e.e)); // 경찰 배지·수배 ★·감옥 철창
    this.drawDashFx(ctx, e, true); // 대시 시작할 때 튀어 오르는 ⚡(4.27)
    this.hp.drawBar(ctx, e, this.zoom, performance.now()); // 체력바(4.36): 100%면 없다
    const info = this.names.get(e.e);
    // 관전 중 멀리서는 이름이 겹쳐 지저분하니 화면에서 반지름 7px 이상이거나 따라가는 원만 보인다
    const showName = !this.spec || e.r * this.zoom >= 7 || this.spec.follow === e.e;
    if (info && showName) {
      const fs = Math.max(12 / this.zoom, Math.min(e.r * 0.45, 40));
      this.drawPlate(ctx, e.x, e.y + e.r + 5 / this.zoom, fs, info, e.score, 1 / this.zoom);
    }
  }

  /**
   * 머리 방향(4.2): 내 원은 예측 속도, 다른 원은 지난 프레임에서 움직인 만큼으로 가는 쪽을 구하고 그쪽으로 부드럽게 돈다.
   * 튕겨 날아가는 것(내 원)은 방향에 넣지 않는다. 멈추면 마지막 방향을 그대로 본다.
   */
  private updateHeadings(list: EntityState[], dt: number) {
    const seen = new Set<number>();
    const maxSpeed = this.tuning?.maxSpeed ?? 1000;
    for (const e of list) {
      seen.add(e.e);
      let h = this.headings.get(e.e);
      // 그림은 왼쪽이 앞이라 처음에는 왼쪽을 본다
      if (!h) { h = { a: 0, x: e.x, y: e.y, t: Math.PI, face: -1 }; this.headings.set(e.e, h); }
      let vx: number, vy: number;
      if (e.me) { vx = this.me.vx; vy = this.me.vy; } else { vx = (e.x - h.x) / Math.max(dt, 0.001); vy = (e.y - h.y) / Math.max(dt, 0.001); }
      h.x = e.x; h.y = e.y;
      const speed = Math.hypot(vx, vy);
      if (speed < HEADING_MIN_SPEED || speed > maxSpeed * 4) continue; // 너무 빠르면 순간 이동(입장·보정)
      // 픽셀 그림의 방향(4.9): 0 = 오른쪽. 가는 쪽으로 부드럽게 돌고, 세로축을 넘어가면 좌우 반전 쪽(face)이 바뀐다. 멈추면 마지막 방향을 그대로 둔다
      turnArt(h, Math.atan2(vy, vx), dt);
      let d = Math.atan2(vy, vx) + Math.PI / 2 - h.a;
      d = Math.atan2(Math.sin(d), Math.cos(d)); // 가까운 쪽으로 돈다
      h.a += d * Math.min(1, dt * HEADING_TURN_RATE);
    }
    for (const id of this.headings.keys()) if (!seen.has(id)) this.headings.delete(id);
  }

  /** 클릭한 지점의 파동. 띠 두 개가 시차를 두고 바깥에서 안쪽으로 모이며 옅어진다. */
  private drawRipples(ctx: CanvasRenderingContext2D, now: number) {
    const total = RIPPLE_DURATION + RIPPLE_STAGGER * (RIPPLE_RINGS - 1);
    this.ripples = this.ripples.filter((r) => now - r.at < total);
    const z = this.zoom;
    for (const r of this.ripples) {
      if (this.reducedMotion) {
        // 움직임을 줄이는 설정이면 모여드는 대신 제자리에서 옅어지는 링 하나만 보여 준다
        const t = (now - r.at) / total;
        ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - t)})`;
        ctx.lineWidth = 2 / z;
        ctx.beginPath(); ctx.arc(r.x, r.y, 14 / z, 0, Math.PI * 2); ctx.stroke();
        continue;
      }
      for (let i = 0; i < RIPPLE_RINGS; i++) {
        const t = (now - r.at - i * RIPPLE_STAGGER) / RIPPLE_DURATION;
        if (t < 0 || t >= 1) continue;
        const ease = 1 - (1 - t) ** 3;                 // 처음엔 빠르게, 중심에 가까울수록 천천히
        const radius = (RIPPLE_START_RADIUS * (1 - ease)) / z;
        const band = (RIPPLE_BAND * (1 - t * 0.7)) / z; // 모일수록 띠가 얇아진다
        const alpha = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.85; // 나타났다가 사라진다
        if (radius <= band / 2 || alpha <= 0) continue;
        // 바깥쪽이 진하고 안쪽이 옅은 물결 띠
        const inner = Math.max(0, radius - band), outer = radius + band / 2;
        const g = ctx.createRadialGradient(r.x, r.y, inner, r.x, r.y, outer);
        g.addColorStop(0, 'rgba(180,235,255,0)');
        g.addColorStop(0.65, `rgba(200,240,255,${alpha * 0.55})`);
        g.addColorStop(0.85, `rgba(255,255,255,${alpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r.x, r.y, outer, 0, Math.PI * 2);
        ctx.arc(r.x, r.y, inner, 0, Math.PI * 2, true);
        ctx.fill('evenodd');
      }
      // 마지막에 중심에 작은 점이 맺혔다가 사라진다
      const tc = (now - r.at - (total - 160)) / 160;
      if (tc > 0 && tc < 1) {
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - tc)})`;
        ctx.beginPath(); ctx.arc(r.x, r.y, (3 * (1 - tc * 0.5)) / z, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /** 구슬을 먹은 원은 잠깐 부풀었다 돌아온다(삼키는 느낌). */
  /** 무적인 원: 하늘색 보호막(천천히 도는 점선 고리)과 원 위의 남은 초(3, 2, 1). 모두에게 보인다(4.3). */
  /** 따라가는 원(좌클릭으로 고른 목표) 둘레의 표시: 천천히 도는 점선 고리와 맥동. 그 원이 사라지면 지운다. */
  private drawFollowMark(ctx: CanvasRenderingContext2D, now: number) {
    if (this.followTarget === null || this.spec) return;
    const pos = this.followPosition(this.followTarget);
    if (!pos) return;
    const info = this.entityPos(this.followTarget, now);
    if (!info) return;
    const z = this.zoom, pulse = this.reducedMotion ? 0 : Math.sin(now / 220) * 0.5 + 0.5;
    const r = info.r + (9 + pulse * 5) / z;
    ctx.save();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = Math.max(3 / z, 2.5 / z);
    ctx.setLineDash([14 / z, 9 / z]);
    ctx.lineDashOffset = this.reducedMotion ? 0 : -now / 50 / z;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // 십자 조준 표시 네 개
    const tick = 10 / z;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(pos.x + Math.cos(a) * (r + 2 / z), pos.y + Math.sin(a) * (r + 2 / z));
      ctx.lineTo(pos.x + Math.cos(a) * (r + 2 / z + tick), pos.y + Math.sin(a) * (r + 2 / z + tick));
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 내 화면 안(보이는 범위)에 은신(유령) 중이라 안 보이는 다른 원이 있는지(4.33). 거의 다 사라진 뒤부터 센다. */
  private hiddenEnemyInView(now: number): boolean {
    const hw = this.canvas.clientWidth / 2 / this.zoom, hh = this.canvas.clientHeight / 2 / this.zoom;
    for (const [e, i] of this.entities) {
      if (e === this.me.e || this.fx.stealthProgress(e, now) < 0.6) continue;
      const s = this.current(i, now);
      if (Math.abs(s.x - this.view.x) <= hw + s.r && Math.abs(s.y - this.view.y) <= hh + s.r) return true;
    }
    return false;
  }

  /**
   * 안 보이는(은신한) 적이 내 화면 안에 들어오면 내 원 위(오른쪽 위)에 빨간 ! 경고 표시를 띄운다. 어디 있는지는 알려 주지 않고 "가까이 있다"는 것만 알린다.
   * 모션 줄이기 설정이면 맥박 없이 고정으로 그린다.
   */
  private drawHiddenWarning(ctx: CanvasRenderingContext2D, now: number) {
    if (this.spec || this.dead || !this.me.initialized) return;
    if (this.zones.contains(this.me.x, this.me.y, now)) return; // 세이프존 안에서는 부딪히지 않으니 경고하지 않는다(4.22)
    if (!this.hiddenEnemyInView(now)) return;
    const z = this.zoom, pos = this.entityPos(this.me.e, now);
    if (!pos) return;
    const pulse = this.reducedMotion ? 1 : 1 + Math.sin(now / 130) * 0.12;
    const r = 13 / z * pulse, x = pos.x + pos.r * 0.8 + 16 / z, y = pos.y - pos.r * 0.8 - 16 / z;
    ctx.save();
    ctx.fillStyle = '#e5322d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5 / z;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${r * 1.6}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x, y + r * 0.06);
    ctx.restore();
  }

  /** 내가 은신(유령) 중이면 원 위에 남은 초(👻 3, 2, 1)를 보여 준다. 남에게는 보이지 않는다(4.33). 보호막 숫자와 겹치지 않게 그보다 위에 둔다. */
  private drawStealthTimer(ctx: CanvasRenderingContext2D, now: number) {
    if (this.spec || !this.me.initialized) return;
    const left = this.fx.stealthLeft(this.me.e, now);
    if (left <= 0) return;
    const z = this.zoom, pos = this.entityPos(this.me.e, now);
    if (!pos) return;
    const fs = 20 / z, y = pos.y - pos.r - 36 / z;
    ctx.save();
    ctx.font = `800 ${fs}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = fs / 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    const label = `👻 ${Math.ceil(left / 1000)}`;
    ctx.strokeText(label, pos.x, y);
    ctx.fillStyle = '#d8ccff';
    ctx.fillText(label, pos.x, y);
    ctx.restore();
  }

  private botHint = false;
  /** 첫 입장 튜토리얼 3단계(부딪혀 보기): 가장 가까운 봇을 깜빡이는 고리로 알려 준다 */
  setBotHint(on: boolean) { this.botHint = on; }
  /** 첫 `+`를 했을 때: 내 원에서 터지는 축하 연출 */
  celebrate(title: string, sub: string) {
    const me = { x: this.me.x, y: this.me.y, r: this.me.r };
    this.hitFx.flash('255,209,102', 500, 0.3); this.hitFx.punch(0.06, 320);
    this.hitFx.burst(me.x, me.y, me.r, '#ffd166', 28); this.hitFx.burst(me.x, me.y, me.r, '#ffffff', 16);
    this.hitFx.announce(title, '#ffd166', sub);
  }
  private drawBotHint(ctx: CanvasRenderingContext2D, now: number) {
    if (!this.botHint || !this.me.initialized) return;
    let best: { x: number; y: number; r: number } | null = null, bd = Infinity;
    for (const [e, n] of this.names) {
      if (!n.bot || n.patrol || e === this.me.e) continue; // 순찰 봇은 싸울 상대가 아니다
      const pos = this.entityPos(e, now); if (!pos) continue;
      const d = Math.hypot(pos.x - this.me.x, pos.y - this.me.y);
      if (d < bd) { bd = d; best = pos; }
    }
    if (!best) return;
    const z = this.zoom, pulse = this.reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(now / 220);
    ctx.save();
    ctx.strokeStyle = `rgba(255,209,102,${0.55 + 0.4 * pulse})`; ctx.lineWidth = 4 / z; ctx.setLineDash([10 / z, 8 / z]);
    ctx.beginPath(); ctx.arc(best.x, best.y, best.r + (10 + 6 * pulse) / z, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const fs = 16 / z; ctx.font = `800 ${fs}px "Noto Sans KR", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = fs / 5; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.fillStyle = '#ffd166';
    const label = tr('arena.hintBot'), y = best.y + best.r + (18 + 6 * pulse) / z;
    ctx.strokeText(label, best.x, y); ctx.fillText(label, best.x, y);
    ctx.restore();
  }

  private drawInvincibles(ctx: CanvasRenderingContext2D, now: number) {
    const z = this.zoom;
    for (const [e, until] of this.invincibles) {
      const left = until - now;
      if (left <= 0) { this.invincibles.delete(e); continue; }
      const pos = this.entityPos(e, now);
      if (!pos || this.camouflaged(e, now)) continue;
      const r = pos.r + 6 / z;
      ctx.save();
      ctx.globalAlpha = Math.min(1, left / 300) * 0.9; // 끝날 때 살짝 옅어진다
      paintInvincible(ctx, pos.x, pos.y, r, now, z, this.reducedMotion); // 무적: 금색(아이콘과 같은 색)
      // 남은 초: 원 바로 위, 화면 기준 일정한 크기
      const fs = 20 / z;
      ctx.globalAlpha = 1;
      ctx.font = `800 ${fs}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = fs / 5;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      const label = `🛡 ${Math.ceil(left / 1000)}`;
      ctx.strokeText(label, pos.x, pos.y - r - 4 / z);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, pos.x, pos.y - r - 4 / z);
      ctx.restore();
    }
  }

  /** 채팅 말풍선: 아이콘 바로 위, 화면 기준 일정한 글자 크기. 3초 뒤 사라지고 마지막 0.4초에 옅어진다. */
  private drawBubbles(ctx: CanvasRenderingContext2D, now: number) {
    const z = this.zoom;
    for (const [e, b] of this.bubbles) {
      const age = now - b.at;
      if (age > BUBBLE_MS) { this.bubbles.delete(e); continue; }
      const pos = this.entityPos(e, now);
      if (!pos || this.camouflaged(e, now)) continue;
      const lines = wrapText(b.text, 18, 3);
      const fs = 13 / z, lh = fs * 1.35, padX = 9 / z, padY = 6 / z;
      ctx.font = `500 ${fs}px "Noto Sans KR", system-ui, sans-serif`;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const bw = tw + padX * 2, bh = lines.length * lh + padY * 2;
      const bx = pos.x - bw / 2, by = pos.y - pos.r - 10 / z - bh;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (BUBBLE_MS - age) / 400, age / 120);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      roundRectPath(ctx, bx, by, bw, bh, 8 / z); // 오래된 모바일 브라우저에는 ctx.roundRect가 없다
      ctx.moveTo(pos.x - 6 / z, by + bh); ctx.lineTo(pos.x, by + bh + 7 / z); ctx.lineTo(pos.x + 6 / z, by + bh);
      ctx.fill();
      ctx.fillStyle = '#0b0f17';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lines.forEach((l, i) => ctx.fillText(l, pos.x, by + padY + i * lh)); // 채팅은 항상 텍스트로만 그린다
      ctx.restore();
    }
  }

  /** 이모트(4.26): 원 위(채팅 말풍선보다 위)에 커다란 이모지가 튀어 오르듯 나타났다가 2.5초 뒤 사라진다. */
  private drawEmotes(ctx: CanvasRenderingContext2D, now: number) {
    const z = this.zoom;
    for (const [e, em] of this.emotes) {
      const age = now - em.at;
      if (age > EMOTE_MS) { this.emotes.delete(e); continue; }
      const pos = this.entityPos(e, now);
      const ch = EMOTE_CHAR[em.code];
      if (!pos || !ch || this.camouflaged(e, now)) continue;
      const pop = age < 180 ? 0.6 + 0.6 * (age / 180) : age < 300 ? 1.2 - 0.2 * ((age - 180) / 120) : 1;
      const fs = (34 / z) * pop;
      const lift = this.bubbles.has(e) ? 64 / z : 0;
      const y = pos.y - pos.r - 14 / z - lift - Math.min(age, 600) / 600 * (8 / z);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (EMOTE_MS - age) / 400);
      ctx.font = `${fs}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(ch, pos.x, y);
      ctx.restore();
    }
  }

  /** 지금 화면에 그려지는 엔티티 위치(나는 예측 위치). */
  private entityPos(e: number, now: number) {
    if (e === this.me.e) return { x: this.view.x, y: this.view.y, r: this.me.r };
    const i = this.entities.get(e);
    return i ? this.current(i, now) : null;
  }

  private drawFloatTexts(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
    this.floatTexts = this.floatTexts.filter((f) => now - f.at < 1200);
    for (const f of this.floatTexts) {
      const t = (now - f.at) / 1200;
      ctx.globalAlpha = 1 - t;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, w / 2, h / 2 - this.me.r * this.zoom - 20 - t * 40);
      ctx.globalAlpha = 1;
    }
  }
}

/** 전투력 표시용 숫자: 1000 이상은 1000으로 나눠 소수점 셋째 자리까지 K를 붙이고 소수 끝의 0은 뺀다(1234 → 1.234K, 15230 → 15.23K, 2000 → 2K) */
function fmtPower(n: number): string {
  const v = Math.max(0, Math.round(n));
  return v >= 1000 ? `${Number((v / 1000).toFixed(3))}K` : String(v);
}

/** 말풍선 줄바꿈: 글자 수 기준으로 자르고 maxLines를 넘으면 말줄임표. */
function wrapText(text: string, perLine: number, maxLines: number) {
  const chars = [...text], lines: string[] = [];
  for (let i = 0; i < chars.length && lines.length < maxLines; i += perLine) lines.push(chars.slice(i, i + perLine).join(''));
  if (chars.length > perLine * maxLines) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  return lines;
}
