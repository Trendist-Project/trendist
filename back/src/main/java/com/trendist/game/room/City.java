package com.trendist.game.room;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 트렌드 시티: 아레나를 3×3 구역 도시로 보고 시민·경찰 직업, 수배(★1~5), 체포·감옥을 더한다. 규칙은 모두 여기에 있고 Room은 훅만 건다(Combos·StatusEffects와 같은 방식).
 * 설정(Room.cityTuning)이 꺼져 있으면 모든 메서드가 곧바로 돌아가서 메시지·명단·스폰·충돌이 예전과 같다. 상태는 방 메모리에만 있다(DB 저장 없음, 서버를 다시 켜면 사라진다).
 * <ul>
 *   <li>직업은 리스폰할 때만 추첨한다(첫 입장·출소·레벨 미달은 시민). 방의 경찰 비율이 목표에 가깝도록 확률을 보정한다.</li>
 *   <li>수배는 사람 시민만 받는다. 시민을 때리면 경찰(목격자) 화면 안일 때만 ★+1, 경찰을 때리면 바로 최소 ★2, 처치는 더 크게 오른다.</li>
 *   <li>모든 경찰 화면 밖에 있으면 별이 깜빡이며 ★×설정 초가 지나면 풀린다(뒷골목은 비율만큼 빠르다). 들키면 시간이 처음으로 돌아간다.</li>
 *   <li>경찰이 수배자에게 정해진 시간 붙어 있으면 체포: 감옥 칸에 별 수에 따라 갇히고(★1 jailMinSeconds ~ ★5 jailSeconds, 재접속해도 이어진다), 가진 키워드 일부를 잃는다.</li>
 *   <li>구역 이벤트: 은행가 구슬 수송차(털면 ! 구슬과 ★3), 시장 세일(구슬 ×3), 방송국 생방송(송신탑 전광판에 활성 키워드, 화면이 그린다)이 번갈아 열린다.</li>
 *   <li>★3 이상 수배자에게는 순찰 봇(NPC 경찰)이 화면 밖에서 나타나 쫓는다(★3·★4는 patrolAt3대, ★5는 patrolAt5대, 방 전체 patrolMax 이하).
 *       순찰 봇은 키워드·구슬·성장이 없고 죽지 않으며 스킬 대상도 아니다. 수배가 풀리면 모자란 다른 수배자에게 옮겨 가거나 사라진다.</li>
 *   <li>봇 직업(botPolice): 일반 봇도 만들어질 때·다시 나올 때 같은 식으로 직업을 정한다(순찰 봇은 비율에 세지 않는다). 경찰 봇은 시야(botPoliceViewPx) 안의
 *       수배자를 순찰 봇과 같은 방식으로 쫓아 체포하고, 수배자가 없으면 구슬 줍기·돌아다니기만 한다(사냥·도망 없음). 봇은 수배되지 않는다.</li>
 *   <li>근무 교대: 경찰(사람·봇)은 policeShiftSeconds가 지나면 그 자리에서 시민이 된다(체포 진행 중이면 끝날 때까지 미룬다).
 *       경찰 호출: 1초마다 경찰 수가 round(N×목표)보다 적고 마지막 호출에서 policeCallInterval이 지났으면, 근무를 가장 오래 안 한 시민 한 명을 그 자리에서 경찰로 만든다.</li>
 *   <li>경찰은 몸싸움이 없다: 경찰이 낀 충돌은 통과한다(튕김·체력·키워드·콤보 변화 없음). 경찰을 때리는 것은 공격 스킬 명중뿐이다.
 *       경찰로 죽으면 리스폰은 추첨 없이 시민(병원)이고, 근무가 끝난 것으로 보고 재호출 대기를 시작한다.</li>
 * </ul>
 * 목격자·체포자 목록은 watchers() 하나로 모은다(사람 경찰·경찰 봇·순찰 봇).
 */
final class City {
    /** 구역 코드: 행은 북→남, 열은 서→동(클라이언트와 같은 표) */
    static final List<List<String>> GRID = List.of(
            List.of("residential", "bank", "broadcast"),
            List.of("police", "plaza", "downtown"),
            List.of("hospital", "market", "alley"));
    /** 감옥 칸(정사각형): 중심과 한 변의 절반을 활동 영역 절반(half)에 대한 비율로. 경찰서 칸 가운데다 */
    static final double JAIL_CX = -2.0 / 3, JAIL_CY = 0, JAIL_H = 0.10;
    static final int MAX_STARS = 5;
    /** 근무 교대·호출 연출 길이(ms) */
    static final long SHORT_REEL_MS = 1500;

    /** 체포 진행: 붙어 있는 경찰과 붙기 시작한 시각(방 시계 초) */
    private record Arrest(Room.Member police, double since) {}

    private final Room room;
    /** 감옥: 플레이어 → 출소 시각(방 시계 초). 원이 방을 떠났다 다시 들어와도 남은 시간이 이어진다 */
    private final Map<Long, Double> jailUntil = new HashMap<>();
    /** 수배자 → 체포 진행. 붙은 순서를 지키려고 순서 있는 맵을 쓴다 */
    private final Map<Room.Member, Arrest> arrests = new LinkedHashMap<>();
    /** 직전에 비어 있지 않은 cityWanted를 받은 사람(목록이 비면 한 번만 빈 목록을 보낸다) */
    private Set<Room.Member> wantedSent = new HashSet<>();
    /** 지난 틱의 켜짐 여부(설정이 뒤집힌 것을 알아채 방 전체에 알린다) */
    private boolean wasOn;
    /** 명단(role·wanted·jailed)이 바뀌었다: 틱 끝에 바뀐 사람만 보낸다 */
    private boolean rosterDirty;
    /** cityPatrol(쫓는 순찰 봇 수)을 0이 아닌 값으로 받은 사람(0이 되면 한 번 알리고 뺀다. 죽어서 방을 나간 사람도 포함) */
    private final Set<Room.Member> patrolNotified = new HashSet<>();
    /** 사람: 마지막으로 경찰 근무가 끝난 시각(방 시계 초). 죽거나 방을 나가도 남는다(재호출 대기) */
    private final Map<Long, Double> policeEnded = new HashMap<>();
    /** 경찰로 죽은 사람: 다음 리스폰은 추첨 없이 시민이다(onJoin에서 꺼낸다) */
    private final Set<Long> copDown = new HashSet<>();
    /** 마지막 경찰 호출 시각(방 시계 초) */
    private double lastCallAt = Double.NEGATIVE_INFINITY;
    /** 교대를 체포 마무리 때문에 미루고 있는 경찰(미루기 시작할 때 한 번 알린다) */
    private final Set<Room.Member> shiftHeld = new HashSet<>();

    City(Room room) { this.room = room; }

    private Room.CityTuning t() { return room.cityTuning(); }

    private Room.CityRules rules() { return room.cityRules(); }

    /** 지도 규칙이 바뀌어 레이아웃을 다시 보내야 한다(다음 틱) */
    private boolean layoutDirty;

    void rulesChanged() { layoutDirty = true; }

    boolean on() { return room.cityTuning().enabled(); }

    // ------------------------------------------------------------ 구역 기하(클라이언트와 같은 식)

    /** 지금 구역 배치(섞기 전에는 CityMap.DEFAULT). 정해진 시간마다 광장을 뺀 구역이 섞인다(shuffle) */
    private CityMap.Layout layout = CityMap.DEFAULT;

    CityMap.Layout layout0() { return layout; }

    /** 지금 배치에서 (x, y)가 속한 구역 코드 */
    String at(double x, double y, double half) { return layout.at(x, y, half); }

    double jailCx() { return layout.jailCx(); }
    double jailCy() { return layout.jailCy(); }

    /** 처음 배치(City.GRID)에서 (x, y)가 속한 구역 코드. 칸 = 활동 영역 한 변의 1/3, 영역 밖은 가장자리 칸으로 */
    static String district(double x, double y, double half) {
        double cell = 2 * half / 3;
        int col = (int) Room.clamp(Math.floor((x + half) / cell), 0, 2), row = (int) Room.clamp(Math.floor((y + half) / cell), 0, 2);
        return GRID.get(row).get(col);
    }

    boolean inAlley(Room.Member m) { return "alley".equals(at(m.x, m.y, room.half())); }

    /** 시민 시작 지점: 병원 칸 가운데 근처 무작위 */
    double[] hospitalSpawn(double half, Room.Member m) {
        var rnd = room.random();
        int[] c = layout.cellOf("hospital");
        double x = (-1 + (c[0] + 0.5) * 2 / 3) * half + (rnd.nextDouble() * 2 - 1) * 0.22 * half;
        double y = (-1 + (c[1] + 0.5) * 2 / 3) * half + (rnd.nextDouble() * 2 - 1) * 0.22 * half;
        return inside(x, y, half, m);
    }

    /** 경찰서 앞(경찰 시작 지점·출소 지점): 감옥 칸 오른쪽 */
    double[] policeFront(double half, Room.Member m) { return policeFront(half, m.displayRadius); }

    private double[] policeFront(double half, double radius) {
        var rnd = room.random();
        double x = jailCx() * half + JAIL_H * half + 0.04 * half + rnd.nextDouble() * 0.12 * half;
        double y = jailCy() * half + (rnd.nextDouble() * 2 - 1) * 0.22 * half;
        return inside(x, y, half, radius);
    }

    private double[] inside(double x, double y, double half, Room.Member m) { return inside(x, y, half, m.displayRadius); }

    private double[] inside(double x, double y, double half, double radius) {
        double r = Math.min(radius, half);
        double[] p = {Room.clamp(x, -half + r, half - r), Room.clamp(y, -half + r, half - r)};
        return walled() ? CityMap.free(layout, p[0], p[1], CityMap.wallRadius(r, half), half) : p;
    }

    /** 건물 벽을 쓰는지(켜져 있고 규칙이 벽을 쓴다) */
    private boolean walled() { return on() && rules().walls(); }

    /** 반지름 r인 원이 (x, y)에 있을 때 감옥 칸에 걸치는지 */
    private boolean inJailCell(double x, double y, double half, double r) {
        double jh = JAIL_H * half;
        return Math.abs(x - jailCx() * half) <= jh + r && Math.abs(y - jailCy() * half) <= jh + r;
    }

    /** 감옥에 있으면 원의 중심을 감옥 칸 안으로 자른다(원이 감옥보다 크면 가운데에 고정) */
    void confine(Room.Member m, double half) {
        if (!m.jailed) return;
        double jcx = jailCx() * half, jcy = jailCy() * half, jh = JAIL_H * half;
        double lim = jh - Math.min(m.displayRadius, jh);
        m.x = Room.clamp(m.x, jcx - lim, jcx + lim);
        m.y = Room.clamp(m.y, jcy - lim, jcy + lim);
    }

    // ------------------------------------------------------------ 입장·이어받기·관전

    /**
     * 새 원이 들어왔다(Room.join, 명단을 보내기 전). respawn이면 죽었다가 다시 들어온 것이라 직업을 추첨한다. 첫 입장은 시민이다.
     * 감옥 시간이 남아 있으면 보호·연출 없이 바로 감옥으로 간다.
     */
    void onJoin(Room.Member m, boolean respawn) {
        if (!on() || m.bot) return;
        Room.CityTuning tu = t();
        double half = room.half(), now = room.clock();
        m.police = false; m.wanted = 0; m.jailed = false;
        m.cityPoliceUntil = 0;
        m.cityPoliceEndedAt = policeEnded.getOrDefault(m.playerId, Double.NEGATIVE_INFINITY);
        boolean down = copDown.remove(m.playerId); // 경찰로 죽었다(첫 입장·감옥 복귀에서도 지운다)
        Double until = jailUntil.get(m.playerId);
        if (until != null && until > now) {
            putInJail(m, half);
            sendLayout(m);
            sendMe(m, now, true);
            return;
        }
        long reelMs = Math.round(tu.spawnProtectSeconds() * 1000);
        if (respawn && down) {
            room.tell(m, RoomMessages.cityRole("citizen", false, reelMs, "respawn", true)); // 경찰로 쓰러졌다: 추첨 없이 시민
        } else if (respawn) {
            boolean forced = m.level < tu.policeMinLevel();
            if (!forced && drawPolice(m, tu)) startShift(m, now); // 내 상태는 아래에서 시작 위치와 함께 보낸다
            room.tell(m, RoomMessages.cityRole(role(m), forced, reelMs, "respawn", false));
        }
        double[] at = m.police ? policeFront(half, m) : hospitalSpawn(half, m);
        m.x = at[0]; m.y = at[1];
        protect(m, tu);
        sendLayout(m);
        sendMe(m, now, true);
    }

    /**
     * 경찰 확률 = clamp(2 × 목표 비율 − 지금 경찰 비율, 0, 1). N은 m을 포함한 방의 대상 수, P는 m을 뺀 그중 경찰 수.
     * 대상은 botPolice면 사람 + 일반 봇(순찰 봇 제외), 아니면 사람만이다. 끊김·감옥도 센다
     */
    private boolean drawPolice(Room.Member m, Room.CityTuning tu) {
        int n = 1, p = 0; // m은 아직 방에 없을 수 있어(봇) 따로 센다
        for (Room.Member o : room.members()) {
            if (o == m || !counted(o, tu)) continue;
            n++;
            if (o.police) p++;
        }
        double prob = Room.clamp(2 * tu.policeRatio() - (double) p / n, 0, 1);
        return room.random().nextDouble() < prob;
    }

    /** 경찰 비율에 세는 원: 사람, 그리고 botPolice면 일반 봇(순찰 봇은 세지 않는다) */
    private static boolean counted(Room.Member o, Room.CityTuning tu) {
        return !o.cityPatrol && (!o.bot || tu.botPolice());
    }

    /** 일반 봇이 만들어졌다·다시 나왔다(Room.addBot, 방에 넣기 전): botPolice면 직업을 추첨한다(레벨 하한 없음). 경찰로 죽었던 봇은 시민이다 */
    void onBotJoin(Room.Member b, boolean wasCopDown) {
        if (!on()) return;
        Room.CityTuning tu = t();
        double now = room.clock();
        b.police = false; b.cityPoliceUntil = 0;
        if (wasCopDown) { b.cityPoliceEndedAt = now; return; }
        if (!tu.botPolice()) return;
        if (drawPolice(b, tu)) becomePolice(b, now, null);
    }

    /** 경찰이 된다(리스폰 추첨·봇 추첨·호출). reason이 있으면 사람에게 cityRole 연출을 보낸다 */
    private void becomePolice(Room.Member m, double now, String reason) {
        startShift(m, now);
        if (m.bot) return;
        if (reason != null) room.tell(m, RoomMessages.cityRole("police", false, SHORT_REEL_MS, reason, false));
        sendMe(m, now, true);
    }

    /** 경찰 근무를 시작한다: 끝나는 시각을 정하고(교대가 꺼져 있으면 0) 명단에 알린다 */
    private void startShift(Room.Member m, double now) {
        double shift = t().policeShiftSeconds();
        m.police = true;
        m.cityPoliceUntil = shift > 0 ? now + shift : 0;
        rosterDirty = true;
    }

    /** 근무가 끝나 시민이 된다(교대·봇 경찰 끄기). 자리·보호는 그대로다. reason이 있으면 사람에게 cityRole 연출을 보낸다 */
    private void endShift(Room.Member m, double now, String reason) {
        m.police = false;
        m.cityPoliceUntil = 0;
        m.cityPoliceEndedAt = now;
        shiftHeld.remove(m);
        if (!m.bot) policeEnded.put(m.playerId, now);
        rosterDirty = true;
        if (m.bot || reason == null) return;
        room.tell(m, RoomMessages.cityRole("citizen", false, SHORT_REEL_MS, reason, false));
        sendMe(m, now, true);
    }

    /** 새로고침으로 이어받았다: 직업·별·감옥은 그대로, 레이아웃과 내 상태만 다시 보낸다 */
    void onTakeOver(Room.Member m) {
        if (!on()) return;
        sendLayout(m);
        sendMe(m, room.clock(), true);
        if (m.cityPatrolSent > 0) room.tell(m, RoomMessages.cityPatrol(m.cityPatrolSent)); // 쫓는 순찰 봇 배지를 다시 그린다
    }

    void onSpectator(Room.Member sp) {
        if (!on()) return;
        sendLayout(sp);
    }

    private void sendLayout(Room.Member m) {
        room.tell(m, layout());
        if (event != null) room.tell(m, eventMessage(room.clock()));
    }

    /** 구역 표·감옥 칸·건물(벽을 쓸 때만)·구역 효과 수치(화면 안내용) */
    private Map<String, Object> layout() {
        Room.CityRules r = rules();
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("hospitalHeal", r.hospitalHeal()); info.put("residentialHeal", r.residentialHeal());
        info.put("bankOrb", r.bankOrb()); info.put("marketOrb", r.marketOrb());
        info.put("broadcastView", r.broadcastView()); info.put("downtownView", r.downtownView());
        info.put("alleyClear", t().alleyClearFactor());
        return RoomMessages.cityLayout(true, layout.grid(), List.of(round4(jailCx()), round4(jailCy()), JAIL_H), r.walls() ? layout.wire() : List.of(), info);
    }

    private static double round4(double v) { return Math.round(v * 10000) / 10000.0; }

    // ------------------------------------------------------------ 충돌·스킬 훅

    /** 경찰(사람·봇·순찰 봇)이 낀 쌍: 충돌이 없다(통과). 체포는 tick이 접촉 시간으로 따로 본다 */
    boolean policePair(Room.Member a, Room.Member b) { return on() && (a.police || b.police); }

    /** 수배를 받을 수 있는 원: 방에 있는 사람 시민이고 감옥에 있지 않다 */
    private boolean eligible(Room.Member m) {
        return m != null && !m.bot && !m.police && !m.jailed && !m.dead && room.inRoom(m);
    }

    /** attacker가 victim을 때렸다(몸싸움에서 이김·스킬 명중, 죽이지 않음) */
    void onAssault(Room.Member attacker, Room.Member victim) {
        if (!on() || victim == null || attacker == victim || !eligible(attacker)) return;
        if (victim.police && !victim.cityPatrol) raise(attacker, Math.max(attacker.wanted + 1, 2));     // 경찰(사람·경찰 봇)을 때림: 목격과 관계없이 최소 ★2
        else if (attacker.wanted > 0 || seen(attacker)) raise(attacker, attacker.wanted + 1);           // 시민·봇을 때림: 목격됐거나 이미 수배 중일 때만
    }

    /** killer가 victim을 처치했다(Room.die) */
    void onKill(Room.Member killer, Room.Member victim) {
        if (!on() || victim == null || killer == victim || !eligible(killer)) return;
        if (victim.police && !victim.cityPatrol) raise(killer, Math.max(killer.wanted + 2, 3));
        else if (killer.wanted > 0 || seen(killer)) raise(killer, Math.max(killer.wanted + 1, 2));
    }

    private void raise(Room.Member m, int stars) {
        int next = Math.min(MAX_STARS, stars), prev = m.wanted;
        if (next <= prev) return;
        m.wanted = next;
        m.cityHidden = 0; m.cityBlink = false; // 별이 오르면 숨은 시간이 처음으로 돌아간다
        rosterDirty = true;
        // 현상금: ★4에 이르렀을 때와 ★5로 올랐을 때 방 전체에 한 번씩 알린다
        if (next >= 4 && (prev < 4 || next == MAX_STARS)) room.broadcast(RoomMessages.cityBounty(m.entityNo, m.nickname, next, next * t().bountyPerStar()));
    }

    /**
     * 죽었다(Room.die·monsterKill, onKill 다음): 수배와 체포 진행을 지운다. 경찰(순찰 봇 제외)로 죽었으면 근무가 끝난 것으로 기록한다:
     * 사람은 다음 리스폰이 추첨 없이 시민이고, 봇은 Room이 BotRevive로 넘겨 시민으로 다시 나온다
     */
    void onDeath(Room.Member m) {
        if (!on()) return;
        clearWanted(m);
        cancelArrestsOf(m);
        if (!m.police || m.cityPatrol) return;
        double now = room.clock();
        m.cityPoliceEndedAt = now;
        shiftHeld.remove(m);
        if (!m.bot) { policeEnded.put(m.playerId, now); copDown.add(m.playerId); }
    }

    private void clearWanted(Room.Member m) {
        if (m.wanted > 0) rosterDirty = true;
        m.wanted = 0; m.cityHidden = 0; m.cityBlink = false;
    }

    /** 경찰이 수배 없는 원을 스킬로 맞혔다: 키워드는 잃지 않는다(체력 피해는 그대로) */
    boolean blocksSkillLoss(Room.Member attacker, Room.Member victim) {
        return on() && attacker != null && attacker.police && victim.wanted == 0;
    }

    boolean jailed(Room.Member m) { return m.jailed; }

    // ------------------------------------------------------------ 목격

    /** 목격자·체포자: 방에 있는 모든 경찰(사람 경찰·경찰 봇·순찰 봇, 죽거나 끊기거나 감옥에 있지 않은) */
    List<Room.Member> watchers() {
        List<Room.Member> out = new ArrayList<>();
        for (Room.Member p : room.members()) if (p.police && !p.dead && !p.offline && !p.jailed) out.add(p);
        return out;
    }

    /** 경찰의 화면 범위(가로·세로 절반): 사람은 클라이언트가 알린 값, 순찰 봇은 patrolViewPx, 경찰 봇은 botPoliceViewPx */
    private double viewW(Room.Member p) { return p.cityPatrol ? t().patrolViewPx() : p.bot ? t().botPoliceViewPx() : p.viewHalfW; }

    private double viewH(Room.Member p) { return p.cityPatrol ? t().patrolViewPx() : p.bot ? t().botPoliceViewPx() : p.viewHalfH; }

    /** 어떤 경찰의 화면 범위 안에(원 일부라도 걸치면) 있는지 */
    boolean seen(Room.Member m) { return seen(m, watchers()); }

    private boolean seen(Room.Member m, List<Room.Member> watchers) {
        double half = room.half(), k = viewFactor(m, half);
        for (Room.Member p : watchers) {
            if (p == m) continue;
            if (Math.abs(m.x - p.x) <= viewW(p) * k + m.displayRadius && Math.abs(m.y - p.y) <= viewH(p) * k + m.displayRadius && inSight(p, m, half)) return true;
        }
        return false;
    }

    /** 대상이 있는 구역의 경찰 화면 배수: 방송국(CCTV)·번화가(사람이 많다)는 더 잘 보인다 */
    private double viewFactor(Room.Member m, double half) {
        Room.CityRules r = rules();
        return switch (at(m.x, m.y, half)) {
            case "broadcast" -> Math.max(0.1, r.broadcastView());
            case "downtown" -> Math.max(0.1, r.downtownView());
            default -> 1;
        };
    }

    /** 건물이 경찰과 대상 사이를 가리는지: 대상의 가운데와 양옆(반지름 80%) 세 점 중 하나라도 보이면 보인다 */
    private boolean inSight(Room.Member p, Room.Member m, double half) {
        if (!walled()) return true;
        if (CityMap.lineClear(layout, p.x, p.y, m.x, m.y, half)) return true;
        double dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy);
        if (d < 1e-6) return true;
        double ox = -dy / d * m.displayRadius * 0.8, oy = dx / d * m.displayRadius * 0.8;
        return CityMap.lineClear(layout, p.x, p.y, m.x + ox, m.y + oy, half) || CityMap.lineClear(layout, p.x, p.y, m.x - ox, m.y - oy, half);
    }

    // ------------------------------------------------------------ 건물 벽·구역 효과

    /** 이동 뒤(Room.move): 건물·감옥 벽 밖으로 민다. 봇이 막혀 0.35초 넘게 거의 못 움직이면 건물 모서리로 돌아가게 한다 */
    void walls(Room.Member m, double half, double dt) {
        if (!walled() || m.jailed) return;
        int hit = CityMap.push(layout, m, half, true);
        if (!m.bot) return;
        double moved = Math.hypot(m.x - m.prevX, m.y - m.prevY), want = room.tuningNow().maxSpeed() * dt * 0.35;
        if (hit != -1 && moved < want) { m.cityWallT += dt; m.cityWallHit = hit; }
        else m.cityWallT = Math.max(0, m.cityWallT - dt * 0.5);
        double now = room.clock();
        if (m.cityWallT < 0.35 || now < m.cityDetourUntil || m.targetX == null) return;
        double[] c = CityMap.detour(layout, m.cityWallHit, m.x, m.y, m.targetX, m.targetY, CityMap.wallRadius(m.displayRadius, half), half);
        if (c == null) return;
        m.cityDetourX = c[0]; m.cityDetourY = c[1];
        m.cityDetourUntil = now + 1.5;
        m.cityWallT = 0;
    }

    /** 봇이 돌아가는 중이면 그 모서리로 가게 하고 true(Room.thinkBots가 이번 틱 생각을 건너뛴다). 닿거나 시간이 지나면 끝난다 */
    boolean steerAround(Room.Member b) {
        if (b.cityDetourUntil <= 0) return false;
        double now = room.clock();
        if (!walled() || now >= b.cityDetourUntil || Math.hypot(b.cityDetourX - b.x, b.cityDetourY - b.y) < b.displayRadius * 0.5 + 30) {
            b.cityDetourUntil = 0;
            b.botThinkAt = now; // 바로 다시 생각한다
            return false;
        }
        room.setTarget(b, b.cityDetourX, b.cityDetourY);
        return true;
    }

    /** 구슬 자리: 건물 속이면 안 되고(벽을 쓸 때), 은행가·시장은 배수만큼 더 잘 받는다(나머지 구역은 1/최대배수 확률로 받는다) */
    boolean acceptOrb(double x, double y, double half) {
        if (!on()) return true;
        if (walled() && CityMap.inside(layout, x, y, half, Room.ORB_RADIUS)) return false;
        Room.CityRules r = rules();
        double max = Math.max(1, Math.max(r.bankOrb(), r.marketOrb()));
        double w = switch (at(x, y, half)) {
            case "bank" -> Math.max(1, r.bankOrb());
            case "market" -> Math.max(1, r.marketOrb());
            default -> 1;
        };
        return w >= max || room.random().nextDouble() < w / max;
    }

    /** 건물 속인지(구슬 정리용, 벽을 쓸 때만) */
    boolean inBuilding(double x, double y, double half) { return walled() && CityMap.inside(layout, x, y, half, -Room.ORB_RADIUS); }

    /** 1초당 회복 %: 병원·주택가(감옥은 없음) */
    double healPercent(Room.Member m) {
        if (!on() || m.jailed) return 0;
        return switch (at(m.x, m.y, room.half())) {
            case "hospital" -> rules().hospitalHeal();
            case "residential" -> rules().residentialHeal();
            default -> 0;
        };
    }

    // ------------------------------------------------------------ 틱

    /** 한 틱(충돌 다음): 설정 뒤집힘, 출소, 순찰 봇, 수배 해제, 체포, 근무 교대, 경찰 호출(1초마다), 내 상태 알림 */
    void tick(double dt, double half) {
        boolean on = on();
        if (on != wasOn) {
            wasOn = on;
            if (on) { room.broadcast(layout()); rosterDirty = true; }
            else { turnOff(half); return; }
        }
        if (!on) return;
        if (layoutDirty) { layoutDirty = false; room.broadcast(layout()); }
        Room.CityTuning tu = t();
        double now = room.clock();
        List<Room.Member> all = new ArrayList<>(room.members());
        // 출소: 시간이 다 되면 경찰서 앞에서 시민으로 나온다(직업 추첨 없음)
        for (Room.Member m : all) {
            if (!m.jailed) continue;
            Double until = jailUntil.get(m.playerId);
            if (until == null || now >= until) release(m, half, tu);
        }
        tickPatrols(half, now); // 순찰 봇: 정리·재배정·생성(새로 생긴 봇도 이번 틱 목격자·체포자다)
        // 해제: 모든 경찰 화면 밖이면 깜빡이며 시간을 센다(뒷골목은 더 빨리)
        List<Room.Member> watchers = watchers();
        for (Room.Member m : all) {
            if (m.wanted <= 0 || m.jailed) continue;
            if (m.offline) continue; // 끊긴 동안은 시간을 멈춘다(창을 닫아 순찰 봇을 떼고 별을 지우는 것을 막는다)
            if (seen(m, watchers)) { m.cityBlink = false; m.cityHidden = 0; continue; }
            m.cityBlink = true;
            m.cityHidden += dt / (inAlley(m) ? Math.max(0.01, tu.alleyClearFactor()) : 1);
            if (m.cityHidden >= m.wanted * tu.clearSecondsPerStar()) clearWanted(m);
        }
        if (room.tickNo() % 10 == 0) for (Room.Member m : all) if (!m.bot && !m.offline) m.citySeen = !m.police && !m.jailed && m.wanted == 0 && seen(m, watchers); // "보고 있음" 표시(수배자는 깜빡임이 대신한다)
        tickArrests(watchers, now, half, tu);
        tickEvents(now, half);
        tickShuffle(now, half);
        tickShifts(now, tu);
        if (room.tickNo() % 20 == 0) tickCall(now, tu);
        if (room.tickNo() % 20 == 0) jailUntil.entrySet().removeIf(e -> e.getValue() <= now && !jailedNow(e.getKey()));
        for (Room.Member m : all) if (!m.bot && !m.offline && !m.dead) sendMe(m, now, false);
        if (rosterDirty) { rosterDirty = false; room.broadcastRoster(); }
    }

    private boolean jailedNow(long playerId) {
        Room.Member m = room.byPlayer(playerId);
        return m != null && m.jailed;
    }

    /** 체포 진행: 수배자마다 붙어 있는 목격자를 찾고, 같은 경찰과 arrestSeconds 동안 붙어 있으면 체포한다 */
    private void tickArrests(List<Room.Member> watchers, double now, double half, Room.CityTuning tu) {
        // 사라졌거나 수배가 풀렸거나 경찰이 떨어진 진행은 취소한다
        for (Iterator<Map.Entry<Room.Member, Arrest>> it = arrests.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<Room.Member, Arrest> e = it.next();
            Room.Member w = e.getKey(), p = e.getValue().police();
            boolean ok = room.present(w) && w.wanted > 0 && !w.jailed && watchers.contains(p) && touching(w, p, tu);
            if (ok) continue;
            it.remove();
            room.broadcast(RoomMessages.cityArrest(w.entityNo, p.entityNo, "cancel", 0));
        }
        for (Room.Member w : new ArrayList<>(room.members())) {
            if (w.wanted <= 0 || w.jailed || w.dead) continue;
            Arrest a = arrests.get(w);
            if (a == null) {
                for (Room.Member p : watchers) {
                    if (p == w || !touching(w, p, tu)) continue;
                    a = new Arrest(p, now);
                    arrests.put(w, a);
                    room.broadcast(RoomMessages.cityArrest(w.entityNo, p.entityNo, "start", Math.round(tu.arrestSeconds() * 1000)));
                    break;
                }
            }
            if (a != null && now - a.since() >= tu.arrestSeconds() - 1e-6) arrest(w, a.police(), now, half, tu);
        }
    }

    /**
     * 근무 교대: 근무 시간이 지난 경찰(사람·봇, 순찰 봇 제외)은 그 자리에서 시민이 된다. 체포를 진행 중인 경찰은 그 체포가 끝날 때까지 미룬다
     * (사람에게는 미루기 시작할 때 shiftMs 0을 한 번 알린다). botPolice가 꺼지면 경찰 봇은 바로 시민이 된다.
     */
    private void tickShifts(double now, Room.CityTuning tu) {
        double shift = tu.policeShiftSeconds();
        shiftHeld.removeIf(m -> !m.police || !room.present(m));
        for (Room.Member m : new ArrayList<>(room.members())) {
            if (!m.police || m.cityPatrol) continue;
            if (m.bot && !tu.botPolice()) { endShift(m, now, null); continue; }
            if (shift <= 0) { m.cityPoliceUntil = 0; continue; }
            if (m.cityPoliceUntil <= 0) m.cityPoliceUntil = now + shift; // 근무 시작 시각을 모르면(테스트·설정 켜짐) 지금부터 센다
            if (now < m.cityPoliceUntil - 1e-6) continue;
            if (arresting(m)) {
                if (shiftHeld.add(m) && !m.bot) sendMe(m, now, true); // 교대 대기(shiftMs 0)
                continue;
            }
            endShift(m, now, "shift");
        }
    }

    private boolean arresting(Room.Member police) {
        for (Arrest a : arrests.values()) if (a.police() == police) return true;
        return false;
    }

    /**
     * 경찰 호출(1초마다): 경찰 수 P가 round(N × 목표)보다 적고 마지막 호출에서 policeCallInterval이 지났으면, 후보 한 명을 그 자리에서 경찰로 만든다.
     * 후보는 수배·감옥·죽음이 아닌 시민(사람은 끊기지 않고 레벨 하한 이상, 봇은 botPolice일 때)이고 근무가 끝난 지 policeCooldownSeconds가 지났어야 한다.
     * 근무를 가장 오래 안 한 쪽(끝난 시각이 이른 쪽, 한 번도 안 했으면 맨 앞)부터, 같으면 무작위로 고른다.
     */
    private void tickCall(double now, Room.CityTuning tu) {
        if (tu.policeCallInterval() <= 0 || now - lastCallAt < tu.policeCallInterval() - 1e-6) return;
        int n = 0, p = 0;
        for (Room.Member o : room.members()) {
            if (!counted(o, tu)) continue;
            n++;
            if (o.police) p++;
        }
        if (p >= Math.round(n * tu.policeRatio())) return;
        Room.Member pick = null;
        int ties = 0;
        for (Room.Member o : room.members()) {
            if (!callable(o, now, tu)) continue;
            if (pick == null || o.cityPoliceEndedAt < pick.cityPoliceEndedAt) { pick = o; ties = 1; continue; }
            if (o.cityPoliceEndedAt == pick.cityPoliceEndedAt && room.random().nextInt(++ties) == 0) pick = o; // 같으면 고르게 무작위(저수지 뽑기)
        }
        if (pick == null) return;
        lastCallAt = now;
        becomePolice(pick, now, "call");
    }

    private boolean callable(Room.Member o, double now, Room.CityTuning tu) {
        if (o.police || o.cityPatrol || o.dead || o.jailed || o.wanted > 0 || !room.inRoom(o)) return false;
        if (o.bot ? !tu.botPolice() : (o.offline || o.level < tu.policeMinLevel())) return false;
        return now - o.cityPoliceEndedAt >= tu.policeCooldownSeconds() - 1e-6;
    }

    private static boolean touching(Room.Member w, Room.Member p, Room.CityTuning tu) {
        return Math.hypot(w.x - p.x, w.y - p.y) <= w.displayRadius + p.displayRadius + tu.arrestMarginPx();
    }

    /** 체포: 모두에게 알리고 키워드 잃기·보상은 틱 밖(Outbox)에 맡긴 뒤 수배자를 감옥에 넣는다 */
    private void arrest(Room.Member w, Room.Member police, double now, double half, Room.CityTuning tu) {
        arrests.remove(w);
        int stars = w.wanted;
        room.broadcast(RoomMessages.cityArrest(w.entityNo, police.entityNo, "done", 0));
        room.feed("arrest", police, w);
        room.outbox().cityArrested(room, police, w, stars);
        clearWanted(w);
        // 상태 효과·버프·갈고리를 끝낸다(감옥에서 독이 키워드를 깎거나 끌려 나가지 않게)
        room.endBuffs(w);
        room.status().clearAll(w);
        w.hookedBy = null; w.pullLeft = 0;
        for (Room.Member o : room.members()) if (o.hookedBy == w) { o.hookedBy = null; o.pullLeft = 0; }
        putInJail(w, half);
        jailUntil.put(w.playerId, now + jailSeconds(stars));
        rosterDirty = true;
    }

    /** 별 수에 따른 감옥 시간: ★1 jailMinSeconds, ★5 jailSeconds, 사이는 비례(jailMinSeconds가 0이면 언제나 jailSeconds) */
    double jailSeconds(int stars) {
        double max = t().jailSeconds(), min = rules().jailMinSeconds();
        if (min <= 0) return max;
        int s = Math.max(1, Math.min(MAX_STARS, stars));
        return min + (max - min) * (s - 1) / (MAX_STARS - 1);
    }

    /** 수배 중인 사람이 구슬로 🔥 키워드를 얻으면 더 얻는 개수 */
    int orbExtra(Room.Member m) {
        return on() && !m.bot && m.wanted > 0 && !m.jailed ? Math.max(0, rules().wantedOrbExtra()) : 0;
    }

    /** 감옥 칸 가운데로 옮기고 움직임·튕김·조작을 지운다 */
    private void putInJail(Room.Member m, double half) {
        m.jailed = true;
        m.police = false;
        m.x = jailCx() * half; m.y = jailCy() * half;
        m.vx = 0; m.vy = 0; m.kbX = 0; m.kbY = 0; m.kbTime = 0;
        m.dirX = 0; m.dirY = 0; m.targetX = null; m.targetY = null; m.controls.clear();
        m.dashUntil = 0;
        rosterDirty = true;
    }

    /** 출소: 경찰서 앞에서 시민으로, 잠깐 보호한다 */
    private void release(Room.Member m, double half, Room.CityTuning tu) {
        m.jailed = false;
        m.police = false;
        clearWanted(m);
        double[] at = policeFront(half, m);
        m.x = at[0]; m.y = at[1];
        m.vx = 0; m.vy = 0; m.targetX = null; m.targetY = null;
        protect(m, tu);
        jailUntil.remove(m.playerId);
        rosterDirty = true;
    }

    private void protect(Room.Member m, Room.CityTuning tu) {
        if (tu.spawnProtectSeconds() <= 0) return;
        m.protectUntil = Math.max(m.protectUntil, room.clock() + tu.spawnProtectSeconds());
        room.invincibleFor(m, tu.spawnProtectSeconds());
    }

    private void cancelArrestsOf(Room.Member m) {
        for (Iterator<Map.Entry<Room.Member, Arrest>> it = arrests.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<Room.Member, Arrest> e = it.next();
            if (e.getKey() != m && e.getValue().police() != m) continue;
            it.remove();
            room.broadcast(RoomMessages.cityArrest(e.getKey().entityNo, e.getValue().police().entityNo, "cancel", 0));
        }
    }

    // ------------------------------------------------------------ 순찰 봇

    /** 이 수배자에게 붙어야 할 순찰 봇 수. 방에 있는 사람이고 죽거나 끊기거나 감옥에 있지 않아야 쫓는다 */
    private int patrolsNeeded(Room.Member w, Room.CityTuning tu) {
        if (!chaseable(w)) return 0;
        return w.wanted >= 5 ? tu.patrolAt5() : w.wanted >= 3 ? tu.patrolAt3() : 0;
    }

    private boolean chaseable(Room.Member w) {
        return w != null && !w.bot && w.wanted > 0 && !w.jailed && !w.dead && !w.offline && room.inRoom(w);
    }

    /**
     * 순찰 봇 관리(매 틱): 대상이 없어진 봇은 모자란 다른 수배자 중 가장 가까운 사람에게 옮기거나 빼고, 대상에게 너무 많으면 먼 것부터 뺀다.
     * 0.5초마다 모자란 수배자에게 모자란 만큼 화면 밖에서 만든다(방 전체 patrolMax 미만일 때만). 쫓는 수가 바뀐 사람에게는 cityPatrol로 알린다.
     */
    private void tickPatrols(double half, double now) {
        Room.CityTuning tu = t();
        List<Room.Member> patrols = new ArrayList<>(), wanted = new ArrayList<>();
        for (Room.Member m : room.members()) {
            if (m.cityPatrol) patrols.add(m);
            else if (patrolsNeeded(m, tu) > 0) wanted.add(m);
        }
        Map<Room.Member, Integer> count = new HashMap<>();
        for (Room.Member p : patrols) if (patrolsNeeded(p.cityTarget, tu) > 0) count.merge(p.cityTarget, 1, Integer::sum);
        // 대상이 풀렸거나(수배 0·감옥·죽음·나감·끊김) 필요 없어진 봇: 모자란 다른 수배자 중 가장 가까운 사람에게, 없으면 뺀다
        for (Room.Member p : patrols) {
            if (patrolsNeeded(p.cityTarget, tu) > 0) continue;
            Room.Member next = null;
            double best = Double.MAX_VALUE;
            for (Room.Member w : wanted) {
                if (count.getOrDefault(w, 0) >= patrolsNeeded(w, tu)) continue;
                double d = Math.hypot(w.x - p.x, w.y - p.y);
                if (d < best) { best = d; next = w; }
            }
            if (next == null) { room.removePatrol(p); continue; }
            p.cityTarget = next;
            count.merge(next, 1, Integer::sum);
        }
        // 대상에게 필요보다 많으면(설정이 줄었다) 대상에서 가장 먼 것부터 뺀다
        for (Room.Member w : wanted) {
            int extra = count.getOrDefault(w, 0) - patrolsNeeded(w, tu);
            if (extra <= 0) continue;
            List<Room.Member> mine = new ArrayList<>();
            for (Room.Member p : patrols) if (p.cityTarget == w && room.inRoom(p)) mine.add(p);
            mine.sort((x, y) -> Double.compare(Math.hypot(y.x - w.x, y.y - w.y), Math.hypot(x.x - w.x, x.y - w.y)));
            for (int i = 0; i < extra && i < mine.size(); i++) room.removePatrol(mine.get(i));
            count.put(w, patrolsNeeded(w, tu));
        }
        // 0.5초마다 모자란 수배자에게 모자란 만큼 만든다(한꺼번에 나와서 cityPatrol이 0→2, 2→4로 간다). 방 전체 patrolMax를 넘지 않는다
        if (room.tickNo() % 10 == 0) {
            int total = 0;
            for (Room.Member m : room.members()) if (m.cityPatrol) total++;
            double minR = room.tuningNow().minRadius();
            for (Room.Member w : wanted) {
                double r = Math.max(minR, Math.min(w.displayRadius, minR * 2));
                while (total < tu.patrolMax() && count.getOrDefault(w, 0) < patrolsNeeded(w, tu)) {
                    double[] at = patrolSpawn(w, half, r);
                    room.spawnPatrol(at[0], at[1], r, w);
                    count.merge(w, 1, Integer::sum);
                    total++;
                }
            }
        }
        // 쫓는 수가 바뀐 사람에게 알린다(0이 된 것도). 끊긴 사람은 값만 맞춘다(이어받으면 onTakeOver가 다시 보낸다)
        Set<Room.Member> notify = new HashSet<>(patrolNotified);
        notify.addAll(count.keySet());
        for (Room.Member m : notify) {
            int n = count.getOrDefault(m, 0);
            if (n != m.cityPatrolSent) {
                m.cityPatrolSent = n;
                if (!m.offline) room.tell(m, RoomMessages.cityPatrol(n));
            }
            if (n > 0) patrolNotified.add(m); else patrolNotified.remove(m);
        }
    }

    /**
     * 순찰 봇이 나타날 자리: 대상 화면 대각선 바깥(거리 = 화면 반대각선 + 150, 화면은 최대 2000px까지만 본다)에서 무작위 각도 8개를 시도해
     * 활동 영역 안으로 자른 점 중 대상 화면 밖인 첫 점. 없으면 대상에서 가장 먼 점, 그것도 너무 가까우면 경찰서 앞. 감옥 칸은 피한다.
     */
    private double[] patrolSpawn(Room.Member w, double half, double r) {
        double[] p = patrolSpawnRaw(w, half, r);
        return walled() ? CityMap.free(layout, p[0], p[1], CityMap.wallRadius(r, half), half) : p; // 건물 속이면 가까운 길로
    }

    private double[] patrolSpawnRaw(Room.Member w, double half, double r) {
        var rnd = room.random();
        double dist = Math.hypot(Math.min(w.viewHalfW, 2000), Math.min(w.viewHalfH, 2000)) + 150;
        double lim = Math.max(0, half - r);
        double[] far = null;
        double farD = -1;
        for (int i = 0; i < 8; i++) {
            double ang = rnd.nextDouble() * Math.PI * 2;
            double x = Room.clamp(w.x + Math.cos(ang) * dist, -lim, lim), y = Room.clamp(w.y + Math.sin(ang) * dist, -lim, lim);
            if (inJailCell(x, y, half, r)) continue;
            if (Math.abs(x - w.x) > w.viewHalfW + r || Math.abs(y - w.y) > w.viewHalfH + r) return new double[]{x, y};
            double d = Math.hypot(x - w.x, y - w.y);
            if (d > farD) { farD = d; far = new double[]{x, y}; }
        }
        if (far != null && farD > w.displayRadius + r + 200) return far; // 영역이 좁아 화면 밖이 없으면 가능한 한 멀리서
        return policeFront(half, r);
    }

    /**
     * 순찰 봇 한 대의 움직임(Room.thinkBots가 부른다): 0.15~0.25초마다 대상이 갈 곳(0.3초 앞)을 노리고,
     * 가장자리 거리가 450px 이하로 가까워지면 쿨타임마다 대시한다(배수는 사람 대시와 같다). 체포 거리 안이면 매 틱 대상 중심을 따라간다.
     * 대상이 없으면 다음 tickPatrols가 정리한다.
     */
    void thinkPatrol(Room.Member b, double half) {
        Room.Member w = b.cityTarget;
        if (!on() || w == null || !room.present(w)) return;
        chase(b, w, half);
    }

    /**
     * 경찰 봇(일반 봇이 경찰일 때, Room.thinkBots가 부른다): 시야(botPoliceViewPx) 안에 은신하지 않은 수배자가 있으면 가장 가까운 사람을 순찰 봇과 같은 방식으로 쫓고 true.
     * 없으면 false(봇은 평소처럼 구슬 줍기·돌아다니기를 한다).
     */
    boolean thinkBotPolice(Room.Member b, double half) {
        if (!on() || !b.police || b.cityPatrol) return false;
        double now = room.clock(), view = t().botPoliceViewPx();
        Room.Member best = null;
        double bestD = Double.MAX_VALUE;
        for (Room.Member w : room.members()) {
            if (w == b || !chaseable(w) || w.stealthUntil > now) continue;
            if (Math.abs(w.x - b.x) > view + w.displayRadius || Math.abs(w.y - b.y) > view + w.displayRadius) continue;
            double d = Math.hypot(w.x - b.x, w.y - b.y);
            if (d < bestD) { bestD = d; best = w; }
        }
        if (best == null) return false;
        b.botOrb = null;
        chase(b, best, half);
        return true;
    }

    /**
     * 경찰 봇·순찰 봇이 수배자 w를 쫓는다: 0.15~0.25초마다 대상이 갈 곳(0.3초 앞)을 노리고, 가장자리 거리가 450px 이하로 가까워지면 쿨타임마다
     * 대시한다(지속·쿨타임은 순찰 봇 설정, 배수는 사람 대시와 같다). 체포 거리 안이면 매 틱 대상 중심을 따라간다.
     */
    private void chase(Room.Member b, Room.Member w, double half) {
        double now = room.clock();
        Room.CityTuning tu = t();
        double lim = Math.max(0, half - b.displayRadius - 10);
        double edge = Math.hypot(w.x - b.x, w.y - b.y) - w.displayRadius - b.displayRadius;
        if (edge <= tu.arrestMarginPx()) {
            // 붙잡는 중: 매 틱 대상 중심을 따라가고 대시는 끝낸다(앞지름·대시 관성으로 지나쳐 떨어지면 체포가 취소된다)
            b.dashUntil = Math.min(b.dashUntil, now);
            room.setTarget(b, Room.clamp(w.x, -lim, lim), Room.clamp(w.y, -lim, lim));
            return;
        }
        if (now < b.botThinkAt) return;
        b.botThinkAt = now + 0.15 + room.random().nextDouble() * 0.1;
        room.setTarget(b, Room.clamp(w.x + w.vx * 0.3, -lim, lim), Room.clamp(w.y + w.vy * 0.3, -lim, lim));
        Room.DashTuning d = room.dashTuning();
        if (edge <= 450 && now >= b.dashReadyAt && tu.patrolDashSeconds() > 0 && d.multiplier() > 1) {
            b.dashUntil = now + tu.patrolDashSeconds();
            b.dashReadyAt = now + Math.max(tu.patrolDashSeconds(), tu.patrolDashCooldown());
            room.broadcast(RoomMessages.dashFx(b.entityNo, SkillFx.ms(tu.patrolDashSeconds())));
        }
    }

    /** 테스트용: 이 수배자를 쫓는 순찰 봇 수 */
    int patrolsOn(Room.Member w) {
        int n = 0;
        for (Room.Member m : room.members()) if (m.cityPatrol && m.cityTarget == w) n++;
        return n;
    }

    // ------------------------------------------------------------ 내 상태(cityMe)

    private static String role(Room.Member m) { return m.police ? "police" : "citizen"; }

    /** 바뀌었거나(force), 깜빡임·감옥 중이면 1초마다 본인에게 내 상태를 보낸다 */
    private void sendMe(Room.Member m, double now, boolean force) {
        if (m.bot) return;
        Room.CityTuning tu = t();
        boolean alley = inAlley(m);
        Double until = m.jailed ? jailUntil.get(m.playerId) : null;
        long jailMs = until == null ? 0 : Math.max(0, Math.round((until - now) * 1000));
        double factor = alley ? tu.alleyClearFactor() : 1;
        long clearMs = m.cityBlink && m.wanted > 0 ? Math.max(0, Math.round((m.wanted * tu.clearSecondsPerStar() - m.cityHidden) * factor * 1000)) : 0;
        long shiftMs = !m.police ? 0 : tu.policeShiftSeconds() <= 0 ? -1 : m.cityPoliceUntil <= 0 ? Math.round(tu.policeShiftSeconds() * 1000)
                : Math.max(0, Math.round((m.cityPoliceUntil - now) * 1000));
        if (m.police && shiftHeld.contains(m)) shiftMs = 0; // 교대를 체포 마무리 때문에 미루는 중
        String key = role(m) + "|" + m.wanted + "|" + m.cityBlink + "|" + (jailMs > 0) + "|" + alley + "|" + m.citySeen;
        boolean timed = (m.cityBlink || m.jailed) && now - m.citySentAt >= 1 - 1e-6;
        if (!force && key.equals(m.citySentKey) && !timed) return;
        m.citySentKey = key;
        m.citySentAt = now;
        room.tell(m, RoomMessages.cityMe(role(m), m.wanted, m.cityBlink, clearMs, alley, jailMs, shiftMs, m.citySeen));
    }

    // ------------------------------------------------------------ 수배자 위치(cityWanted, 1초마다)

    /** 경찰(사람)·관리자 관전자에게는 모든 수배자, 그 밖의 사람에게는 ★4 이상만 보낸다. 비면 직전이 비어 있지 않았을 때만 한 번 보낸다 */
    void sendWanted() {
        if (!on()) return;
        Room.CityTuning tu = t();
        List<List<Object>> all = new ArrayList<>(), open = new ArrayList<>();
        for (Room.Member m : room.members()) {
            if (m.wanted <= 0 || m.jailed) continue;
            int bounty = m.wanted >= 4 ? m.wanted * tu.bountyPerStar() : 0;
            List<Object> row = List.of(m.entityNo, Math.round(m.x), Math.round(m.y), m.wanted, bounty);
            all.add(row);
            if (m.wanted >= 4) open.add(row);
        }
        Set<Room.Member> sentNow = new HashSet<>();
        for (Room.Member m : room.members()) if (!m.bot && !m.offline) sendWantedTo(m, m.police ? all : open, sentNow);
        for (Room.Member sp : room.spectators()) sendWantedTo(sp, sp.dead ? open : all, sentNow);
        wantedSent = sentNow;
    }

    private void sendWantedTo(Room.Member to, List<List<Object>> list, Set<Room.Member> sentNow) {
        if (list.isEmpty() && !wantedSent.contains(to)) return;
        if (!list.isEmpty()) sentNow.add(to);
        room.tell(to, RoomMessages.cityWanted(list));
    }

    // ------------------------------------------------------------ 구역 이벤트(구슬 수송차·시장 세일·생방송)

    static final List<String> EVENTS = List.of("truck", "sale", "live");
    /** 구슬 수송차 반지름(px, 맵 크기와 상관없이) */
    static final double TRUCK_R = 230;
    /** 수송차 길: 은행가 칸 가장자리 큰길을 한 바퀴(칸 한 변의 4% 안쪽, 건물은 8% 안쪽이라 막히지 않는다). 활동 영역 절반 비율 */
    static double[][] truckPath(CityMap.Layout L) {
        int[] cell = L.cellOf("bank");
        double c = 2.0 / 3, in = 0.04 * c, x0 = -1 + cell[0] * c + in, x1 = -1 + (cell[0] + 1) * c - in, y0 = -1 + cell[1] * c + in, y1 = -1 + (cell[1] + 1) * c - in;
        return new double[][]{{x0, y1}, {x0, y0}, {x1, y0}, {x1, y1}, {x0, y1}};
    }
    static final double[][] TRUCK_PATH = truckPath(CityMap.DEFAULT);

    /** 진행 중인 이벤트(없으면 null), 시작·끝 시각(방 시계 초), 다음 이벤트 시각, 수송차를 털었는지, 지난 이벤트 */
    private String event, lastEvent;
    private double eventStart, eventEnd, nextEventAt = Double.NaN;
    private boolean truckGone;

    String event() { return event; }

    /** 처음 배치에서 수송차 위치(테스트용) */
    static double[] truckAt(double frac) { return truckAt(TRUCK_PATH, frac); }

    /** 수송차 위치(활동 영역 절반 비율, {x, y}): frac 0~1로 길을 한 바퀴 */
    static double[] truckAt(double[][] TRUCK_PATH, double frac) {
        double total = 0;
        for (int i = 1; i < TRUCK_PATH.length; i++) total += Math.hypot(TRUCK_PATH[i][0] - TRUCK_PATH[i - 1][0], TRUCK_PATH[i][1] - TRUCK_PATH[i - 1][1]);
        double d = Math.max(0, Math.min(1, frac)) * total;
        for (int i = 1; i < TRUCK_PATH.length; i++) {
            double[] a = TRUCK_PATH[i - 1], b = TRUCK_PATH[i];
            double len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (d <= len || i == TRUCK_PATH.length - 1) { double k = len <= 0 ? 0 : Math.min(1, d / len); return new double[]{a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k}; }
            d -= len;
        }
        return TRUCK_PATH[0].clone();
    }

    /** 칸(구역 코드)의 사각형 {x0, y0, x1, y1}(px) */
    private double[] cellRect(String kind, double half) {
        double c = 2 * half / 3;
        int[] cell = layout.cellOf(kind);
        return new double[]{-half + cell[0] * c, -half + cell[1] * c, -half + (cell[0] + 1) * c, -half + (cell[1] + 1) * c};
    }

    private void tickEvents(double now, double half) {
        Room.CityEvents ev = room.cityEvents();
        if (event == null) {
            if (ev.intervalSeconds() <= 0 || ev.seconds() <= 0) { nextEventAt = Double.NaN; return; }
            if (Double.isNaN(nextEventAt)) nextEventAt = now + ev.intervalSeconds();
            if (now >= nextEventAt) startEvent(now, ev);
            return;
        }
        if (now >= eventEnd) { endEvent(now, null); return; }
        switch (event) {
            case "truck" -> tickTruck(now, half, ev);
            case "sale" -> { if (room.tickNo() % 10 == 0) tickSale(half, ev); }
            default -> { }
        }
    }

    /** 지난 것과 다른 이벤트 하나를 무작위로 연다 */
    private void startEvent(double now, Room.CityEvents ev) {
        List<String> pick = new ArrayList<>(EVENTS);
        if (lastEvent != null && pick.size() > 1) pick.remove(lastEvent);
        startEvent(pick.get(room.random().nextInt(pick.size())), now, ev);
    }

    /** 테스트용으로도 쓴다: 그 이벤트를 바로 연다 */
    void startEvent(String kind, double now, Room.CityEvents ev) {
        event = kind; lastEvent = kind;
        eventStart = now; eventEnd = now + ev.seconds();
        truckGone = false;
        room.broadcast(eventMessage(now));
    }

    private void endEvent(double now, Room.Member robber) {
        String ended = event;
        event = null;
        nextEventAt = now + room.cityEvents().intervalSeconds();
        room.broadcast(RoomMessages.cityEventEnd(ended, robber == null ? null : robber.nickname, robber == null ? 0 : robber.entityNo, robber == null ? 0 : robber.wanted));
    }

    private Map<String, Object> eventMessage(double now) {
        long leftMs = Math.max(0, Math.round((eventEnd - now) * 1000));
        double seconds = eventEnd - eventStart;
        List<List<Double>> path = null;
        if (event.equals("truck")) { path = new ArrayList<>(); for (double[] p : truckPath(layout)) path.add(List.of(round4(p[0]), round4(p[1]))); }
        return RoomMessages.cityEvent(event, Math.round(seconds * 1000), leftMs, path, TRUCK_R);
    }

    /** 수송차: 사람 시민이 닿으면 턴다(! 구슬이 쏟아지고 턴 사람은 바로 ★robStars) */
    private void tickTruck(double now, double half, Room.CityEvents ev) {
        if (truckGone) return;
        double[] p = truckAt(truckPath(layout), (now - eventStart) / (eventEnd - eventStart));
        double x = p[0] * half, y = p[1] * half;
        for (Room.Member m : room.members()) {
            if (!eligible(m) || m.offline) continue;
            if (Math.hypot(m.x - x, m.y - y) > TRUCK_R + m.displayRadius) continue;
            truckGone = true;
            raise(m, Math.max(m.wanted, ev.robStars()));
            m.cityHidden = 0; m.cityBlink = false;
            room.dropPrizeOrbsAt(x, y, TRUCK_R, ev.truckOrbs());
            endEvent(now, m);
            return;
        }
    }

    /** 시장 세일 때 시장 칸 ? 구슬 수 상한(맵이 넓어 목표가 수백 개가 되면 생성 메시지가 몰리고 끝난 뒤에도 구슬이 너무 많이 남지 않게) */
    static final int SALE_ORB_MAX = 100;

    /** 세일: 시장 칸의 ? 구슬을 평소 한 칸 몫 × 배수(최대 SALE_ORB_MAX)까지 채운다(0.5초마다 목표의 1/20, 최소 8개씩: 약 10초면 찬다) */
    private void tickSale(double half, Room.CityEvents ev) {
        double[] r = cellRect("market", half);
        int want = Math.min(SALE_ORB_MAX, (int) Math.round(room.orbTargetNow() / 9.0 * Math.max(1, ev.saleMultiplier())));
        int have = room.orbCountIn(r[0], r[1], r[2], r[3]);
        int step = Math.max(8, (int) Math.ceil(want / 20.0));
        for (int i = 0; i < Math.min(step, want - have); i++) room.spawnOrbIn(r[0], r[1], r[2], r[3]);
    }

    // ------------------------------------------------------------ 구역 섞기(광장 제외, 정해진 시간마다)

    /** 섞기 1분 전에 미리 알린다 */
    static final double SHUFFLE_WARN_SECONDS = 60;
    private double nextShuffleAt = Double.NaN;
    private boolean shuffleWarned;

    private void tickShuffle(double now, double half) {
        double every = room.cityEvents().shuffleSeconds();
        if (every <= 0) { nextShuffleAt = Double.NaN; shuffleWarned = false; return; }
        if (Double.isNaN(nextShuffleAt)) nextShuffleAt = now + every;
        if (!shuffleWarned && every > SHUFFLE_WARN_SECONDS && now >= nextShuffleAt - SHUFFLE_WARN_SECONDS) {
            shuffleWarned = true;
            room.broadcast(RoomMessages.cityShuffle(Math.round((nextShuffleAt - now) * 1000)));
        }
        if (now < nextShuffleAt || event != null) return; // 구역 이벤트(수송차 길·세일 칸) 중이면 끝난 뒤로 미룬다
        shuffle(half);
        nextShuffleAt = now + every;
        shuffleWarned = false;
    }

    /**
     * 광장(가운데)을 뺀 8개 구역의 자리를 무작위로 바꾼다(지금과 같은 배치는 다시 뽑는다). 건물·감옥 칸이 함께 옮겨 가므로
     * 새 건물 속에 놓인 원은 가까운 길로 밀고, 감옥에 있는 원은 새 감옥 칸으로 옮긴다. 체포 진행과 봇 우회는 처음부터 다시 한다.
     * 모두에게 새 레이아웃과 cityShuffle(0)을 보낸다(건물 속 구슬은 Room.spawnOrbs가 1초 안에 지운다)
     */
    void shuffle(double half) {
        List<String> rest = new ArrayList<>();
        for (List<String> row : layout.grid()) for (String d : row) if (!d.equals("plaza")) rest.add(d);
        List<List<String>> next;
        do {
            java.util.Collections.shuffle(rest, new java.util.Random(room.random().nextLong()));
            next = List.of(List.of(rest.get(0), rest.get(1), rest.get(2)), List.of(rest.get(3), "plaza", rest.get(4)), List.of(rest.get(5), rest.get(6), rest.get(7)));
        } while (next.equals(layout.grid()));
        room.clearAllOrbs(); // 섞기 직전: 떠 있는 구슬(?·!)을 모두 지운다(새 건물 속에 남거나 옛 구역 배율로 몰린 구슬이 없게)
        layout = CityMap.Layout.of(next);
        arrests.clear();
        for (Room.Member m : room.members()) {
            m.cityWallT = 0; m.cityWallHit = -1; m.cityDetourUntil = 0;
            if (m.jailed) { m.x = jailCx() * half; m.y = jailCy() * half; m.vx = 0; m.vy = 0; continue; }
            double r = Math.min(m.displayRadius, half);
            if (walled()) { double[] p = CityMap.free(layout, m.x, m.y, CityMap.wallRadius(r, half), half); m.x = p[0]; m.y = p[1]; }
            else if (inJailCell(m.x, m.y, half, r)) { double[] p = policeFront(half, m); m.x = p[0]; m.y = p[1]; }
        }
        room.broadcast(layout());
        room.broadcast(RoomMessages.cityShuffle(0));
        rosterDirty = true;
    }

    // ------------------------------------------------------------ 끄기

    /** 설정이 꺼졌다: 모두 시민·수배 없음으로, 감옥에 있던 원은 경찰서 앞으로 옮기고 방 전체에 알린다 */
    private void turnOff(double half) {
        for (Room.Member p : new ArrayList<>(room.members())) if (p.cityPatrol) room.removePatrol(p); // 순찰 봇은 모두 뺀다(명단 remove)
        for (Room.Member m : room.members()) m.cityPatrolSent = 0; // 배지는 city 끄기 레이아웃으로 사라진다(메시지는 보내지 않는다)
        for (Room.Member m : patrolNotified) m.cityPatrolSent = 0;
        patrolNotified.clear();
        for (Room.Member m : room.members()) {
            if (m.jailed) {
                double[] at = policeFront(half, m);
                m.x = at[0]; m.y = at[1];
            }
            m.police = false; m.jailed = false; m.cityPoliceUntil = 0; // 경찰 봇도 시민으로
            m.wanted = 0; m.cityHidden = 0; m.cityBlink = false;
            m.citySentKey = null;
        }
        jailUntil.clear();
        policeEnded.clear();
        copDown.clear();
        shiftHeld.clear();
        lastCallAt = Double.NEGATIVE_INFINITY;
        arrests.clear();
        event = null; nextEventAt = Double.NaN; truckGone = false;
        nextShuffleAt = Double.NaN; shuffleWarned = false; layout = CityMap.DEFAULT; // 다시 켜면 처음 배치
        wantedSent = new HashSet<>();
        rosterDirty = false;
        room.broadcast(RoomMessages.cityLayout(false, null, null, null, null));
        room.broadcastRoster();
    }

    /** 테스트용: 그 플레이어의 출소 시각(없으면 null) */
    Double jailUntilOf(long playerId) { return jailUntil.get(playerId); }
}
