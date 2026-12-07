package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 순찰 봇: ★3·★5 수배자를 쫓는 NPC 경찰(생성·재배정·소멸·체포·목격·현상금). 꺼져 있으면 생기지 않는다. */
class CityPatrolTest {
    /** 켜짐 + 순찰 봇 설정(속도 배수만 바꾼다: 아주 느리게 두면 쫓아와 체포하지 않아 수만 볼 수 있다) */
    private static Room.CityTuning patrol(double speedMult, int max) {
        return new Room.CityTuning(true, 0.2, 10, 2.4, 1.5, 30, 10, 0.5, 180, 20, 1, 2, 4, max, speedMult, 1.5, 4, 700);
    }

    private static final Room.CityTuning SLOW = patrol(0.001, 12);

    private static Room cityRoom(CityTest.Out out, Room.Tuning tu, Room.CityTuning city) {
        Room r = new Room(1, tu, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(city);
        return r;
    }

    private static Room cityRoom(CityTest.Out out, Room.CityTuning city) { return cityRoom(out, RoomTest.T, city); }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    private static List<Room.Member> patrols(Room r) { return r.members().stream().filter(m -> m.cityPatrol).toList(); }

    private static void ticks(Room r, int n) { for (int i = 0; i < n; i++) r.tick(); }

    /** 화면이 좁은(300px) 수배자: 순찰 봇이 화면 밖에서 나온다 */
    private static Room.Member wanted(Room r, long id, int stars, double x, double y) {
        Room.Member w = r.join(id, "s" + id, "w" + id, 20, 0, List.of());
        r.setView(w, 300, 300);
        ready(w);
        w.x = x; w.y = y;
        w.wanted = stars;
        return w;
    }

    private static List<Integer> patrolNs(CityTest.Out out, long playerId) {
        return out.of(playerId, "cityPatrol").stream().map(m -> (Integer) m.get("n")).toList();
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> upserts(CityTest.Out out) {
        return out.texts.stream().filter(m -> "rosterDelta".equals(m.get("type")))
                .flatMap(m -> ((List<Map<String, Object>>) m.get("upsert")).stream()).toList();
    }

    @Test
    void threeStarsBringTwoPatrolsOffScreenAndFiveStarsFour() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 3, 800, 0);
        ticks(r, 20); // 1초 안에
        List<Room.Member> ps = patrols(r);
        assertThat(ps).hasSize(2).allMatch(p -> p.bot && p.police && p.cityTarget == w && p.playerId < 0 && p.score == 0);
        for (Room.Member p : ps) // 대상 화면(300px) 밖에서 나왔다(아주 느려 거의 움직이지 않았다)
            assertThat(Math.abs(p.x - w.x) > 300 || Math.abs(p.y - w.y) > 300).isTrue();
        assertThat(upserts(out)).filteredOn(e -> Boolean.TRUE.equals(e.get("patrol"))).hasSizeGreaterThanOrEqualTo(2)
                .allMatch(e -> "police".equals(e.get("role")) && Boolean.TRUE.equals(e.get("bot")) && "POLICE".equals(e.get("nickname"))
                        && Integer.valueOf(1).equals(e.get("level")) && Integer.valueOf(0).equals(e.get("wanted")) && Boolean.FALSE.equals(e.get("jailed")));
        assertThat(upserts(out)).filteredOn(e -> !Boolean.TRUE.equals(e.get("bot"))).allMatch(e -> !e.containsKey("patrol"));
        w.wanted = 5;
        ticks(r, 20);
        assertThat(r.city().patrolsOn(w)).isEqualTo(4);
        assertThat(patrolNs(out, 1)).containsExactly(2, 4);
        // 순찰 봇은 랭킹(liveView)·점수·구슬과 관계없다
        assertThat(patrols(r)).allMatch(p -> p.score == 0 && p.botKeywords.isEmpty());
    }

    @Test
    void patrolsDoNotCountAsFillerBots() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, RoomTest.withBots(5), SLOW);
        Room.Member w = r.join(1, "s1", "w1", 20, 300, List.of()); // 점수가 있어야 봇 상한(사람 평균)에 걸려 빠지지 않는다
        r.setView(w, 300, 300);
        w.x = 800; w.y = 0;
        w.protectUntil = 1e9; // 일반 봇에게 잃거나 죽지 않게
        ticks(r, 20 * 8);
        long fillers = r.members().stream().filter(m -> m.bot && !m.cityPatrol).count();
        assertThat(fillers).isEqualTo(4); // 사람 1 + 봇 4 = 5
        w.wanted = 5;
        ticks(r, 20 * 6); // maintainBots가 여러 번 돈다
        assertThat(patrols(r)).hasSize(4);
        assertThat(r.members().stream().filter(m -> m.bot && !m.cityPatrol).count()).isEqualTo(fillers);
    }

    @Test
    void holdingTheWantedForOnePointFiveSecondsArrestsAndPatrolsLeave() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(1.0, 12));
        Room.Member w = wanted(r, 1, 3, 800, 0);
        int t = 0;
        while (!w.jailed && t < 20 * 15) { r.tick(); t++; }
        assertThat(w.jailed).isTrue();
        assertThat(w.wanted).isZero();
        assertThat(out.arrested).hasSize(1);
        assertThat((Long) out.arrested.get(0)[0]).isNegative(); // 순찰 봇(보상 없음)
        assertThat(out.arrested.get(0)[2]).isEqualTo(3);
        assertThat(out.texts).anyMatch(m -> "feed".equals(m.get("type")) && "arrest".equals(m.get("kind")) && "POLICE".equals(m.get("by")));
        ticks(r, 2);
        assertThat(patrols(r)).isEmpty();
        assertThat(patrolNs(out, 1)).last().isEqualTo(0);
    }

    @Test
    void clearingTheWantedRemovesPatrolsOnTheNextTick() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 3, 800, 0);
        ticks(r, 20);
        List<Room.Member> ps = patrols(r);
        assertThat(ps).hasSize(2);
        w.wanted = 0;
        r.tick();
        assertThat(patrols(r)).isEmpty();
        assertThat(patrolNs(out, 1)).containsExactly(2, 0);
        @SuppressWarnings("unchecked")
        List<Integer> removed = out.texts.stream().filter(m -> "rosterDelta".equals(m.get("type"))).flatMap(m -> ((List<Integer>) m.get("remove")).stream()).toList();
        assertThat(removed).contains(ps.get(0).entityNo, ps.get(1).entityNo);
    }

    @Test
    void patrolViewStopsTheClearCountdown() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 3, 800, 0);
        ticks(r, 20);
        assertThat(patrols(r)).hasSize(2);
        for (Room.Member p : patrols(r)) assertThat(Math.hypot(p.x - w.x, p.y - w.y)).isLessThan(700); // 순찰 봇 화면(700px) 안
        ticks(r, 5);
        assertThat(w.cityBlink).isFalse();
        assertThat(w.cityHidden).isZero();
        // 순찰 봇이 모두 멀리 있으면 깜빡이며 시간이 흐른다
        for (Room.Member p : patrols(r)) { p.x = -1400; p.y = -1400; }
        ticks(r, 5);
        assertThat(w.cityBlink).isTrue();
        assertThat(w.cityHidden).isPositive();
    }

    @Test
    void unwantedCitizenBumpingAPatrolOnlyBounces() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 3, 800, 0);
        Room.Member c = r.join(2, "s2", "c", 20, 50, List.of(200L));
        r.setView(c, 300, 300);
        ready(c);
        c.x = -1200; c.y = 1200;
        ticks(r, 20);
        Room.Member p = patrols(r).get(0);
        ready(c);
        c.x = p.x + 10; c.y = p.y;
        r.tick();
        assertThat(c.wanted).isZero();
        assertThat(out.losses).isEmpty();
        assertThat(r.targetable(c, p)).isFalse(); // 어떤 스킬도 순찰 봇을 맞히지 않는다
        assertThat(w.wanted).isEqualTo(3);
    }

    @Test
    void roomPatrolCountNeverExceedsTheMax() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(0.001, 2));
        wanted(r, 1, 5, 800, 0);
        wanted(r, 2, 5, -800, 800);
        for (int i = 0; i < 40; i++) {
            r.tick();
            assertThat(patrols(r).size()).isLessThanOrEqualTo(2);
        }
        assertThat(patrols(r)).hasSize(2);
    }

    @Test
    void bountyIsAnnouncedAtFourAndAgainAtFive() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 3, 800, 0);
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        r.city().onAssault(w, p); // 경찰을 때림: ★3 → ★4
        assertThat(w.wanted).isEqualTo(4);
        assertThat(out.of(2, "cityBounty")).singleElement().satisfies(m -> {
            assertThat(m.get("e")).isEqualTo(w.entityNo);
            assertThat(m.get("nickname")).isEqualTo("w1");
            assertThat(m.get("stars")).isEqualTo(4);
            assertThat(m.get("bounty")).isEqualTo(4);
        });
        r.city().onAssault(w, p); // ★5
        assertThat(out.of(2, "cityBounty")).hasSize(2).last().satisfies(m -> assertThat(m.get("bounty")).isEqualTo(5));
        assertThat(out.of(1, "cityBounty")).hasSize(2);
        r.city().onAssault(w, p); // ★5에서 더 오르지 않으면 다시 알리지 않는다
        assertThat(out.of(2, "cityBounty")).hasSize(2);
    }

    @Test
    void offRoomHasNoPatrolsAndTurningOffRemovesThem() {
        CityTest.Out out = new CityTest.Out();
        Room off = new Room(1, RoomTest.T, out);
        off.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        Room.Member x = off.join(1, "s1", "x", 20, 0, List.of());
        x.wanted = 5;
        ticks(off, 40);
        assertThat(patrols(off)).isEmpty();
        assertThat(out.texts).noneMatch(m -> String.valueOf(m.get("type")).startsWith("city"));

        CityTest.Out out2 = new CityTest.Out();
        Room r = cityRoom(out2, SLOW);
        wanted(r, 1, 5, 800, 0);
        ticks(r, 20);
        List<Room.Member> ps = patrols(r);
        assertThat(ps).hasSize(4);
        r.setCityTuning(Room.CityTuning.DEFAULT);
        r.tick();
        assertThat(patrols(r)).isEmpty();
        @SuppressWarnings("unchecked")
        List<Integer> removed = out2.texts.stream().filter(m -> "rosterDelta".equals(m.get("type"))).flatMap(m -> ((List<Integer>) m.get("remove")).stream()).toList();
        assertThat(removed).containsAll(ps.stream().map(p -> p.entityNo).toList());
    }

    @Test
    void patrolDashWaitsZeroToOneSecondMoreAfterTheCooldown() {
        // 대시 쿨타임(4초)이 끝난 뒤 0~1초 무작위로 더 기다렸다가 다시 쓴다(늘 같은 간격이면 쫓기는 쪽이 박자를 읽는다)
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, SLOW);
        Room.Member w = wanted(r, 1, 5, 0, 0);
        ticks(r, 20); // ★5: 순찰 봇 4대
        java.util.List<Double> gaps = new java.util.ArrayList<>();
        for (int round = 0; round < 40 && gaps.size() < 12; round++) {
            for (Room.Member p : patrols(r)) { p.x = w.x + 300; p.y = w.y; p.vx = 0; p.vy = 0; p.dashUntil = 0; p.dashReadyAt = 0; p.botThinkAt = 0; }
            w.x = 0; w.y = 0; w.vx = 0; w.vy = 0;
            double t0 = r.clock();
            r.tick();
            for (Room.Member p : patrols(r)) if (p.dashUntil > t0) gaps.add(p.dashReadyAt - (p.dashUntil - 1.5));
        }
        assertThat(gaps).isNotEmpty();
        assertThat(gaps).allSatisfy(g -> assertThat(g).isBetween(4.0 - 1e-6, 5.0 + 1e-6));
        assertThat(gaps.stream().mapToDouble(Double::doubleValue).max().orElse(0) - gaps.stream().mapToDouble(Double::doubleValue).min().orElse(0)).isGreaterThan(0.01); // 늘 같지 않다
    }
}
