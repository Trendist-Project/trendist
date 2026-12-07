package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 구역 이벤트(구슬 수송차·시장 세일·생방송), 별 수에 따른 감옥 시간, 수배 중 구슬 보너스 */
class CityEventTest {
    private static Room room(CityTest.Out out) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(Room.CityTuning.on());
        r.setCityRules(Room.CityRules.DEFAULT);
        return r;
    }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    private static void ticks(Room r, int n) { for (int i = 0; i < n; i++) r.tick(); }

    @Test
    void jailTimeGrowsWithStars() {
        Room r = room(new CityTest.Out());
        City c = r.city();
        assertThat(c.jailSeconds(1)).isEqualTo(60);
        assertThat(c.jailSeconds(3)).isEqualTo(120);
        assertThat(c.jailSeconds(5)).isEqualTo(180);
        r.setCityRules(new Room.CityRules(true, 3, 1, 2, 1.5, 1.5, 1.25, 30000, 0, 1)); // 최소가 0이면 언제나 최대
        assertThat(c.jailSeconds(1)).isEqualTo(180);
    }

    @Test
    void wantedCitizensGetAnOrbBonus() {
        Room r = room(new CityTest.Out());
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        City c = r.city();
        assertThat(c.orbExtra(a)).isZero();
        a.wanted = 2;
        assertThat(c.orbExtra(a)).isEqualTo(1);
        a.jailed = true;
        assertThat(c.orbExtra(a)).isZero();
    }

    @Test
    void eventsOpenAfterTheIntervalAndCloseAfterTheirLength() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out);
        r.setCityEvents(new Room.CityEvents(1, 2, 12, 3, 3));
        r.join(1, "s1", "a", 20, 0, List.of());
        ticks(r, 10);
        assertThat(r.city().event()).isNull();
        ticks(r, 15); // 1초 지나 열린다
        assertThat(r.city().event()).isIn(City.EVENTS);
        assertThat(out.texts).anyMatch(m -> "cityEvent".equals(m.get("type")) && m.get("kind") != null);
        ticks(r, 45); // 2초 뒤 닫힌다
        assertThat(out.texts).anyMatch(m -> "cityEvent".equals(m.get("type")) && m.get("kind") == null && m.get("ended") != null);
    }

    @Test
    void robbingTheTruckSpillsPrizeOrbsAndGivesThreeStars() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out);
        r.setCityEvents(new Room.CityEvents(0, 60, 12, 3, 3));
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        ready(a);
        r.city().startEvent("truck", r.clock(), r.cityEvents());
        double[] p = City.truckAt(0);
        a.x = p[0] * r.half(); a.y = p[1] * r.half();
        int before = r.prizeOrbCount();
        r.tick();
        assertThat(a.wanted).isEqualTo(3);
        assertThat(r.prizeOrbCount()).isGreaterThan(before);
        assertThat(r.city().event()).isNull();
        Map<String, Object> end = out.texts.stream().filter(m -> "cityEvent".equals(m.get("type")) && "truck".equals(m.get("ended"))).findFirst().orElseThrow();
        assertThat(end.get("by")).isEqualTo("a");
    }

    @Test
    void policeCannotRobTheTruck() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out);
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        p.police = true;
        ready(p);
        r.city().startEvent("truck", r.clock(), r.cityEvents());
        double[] at = City.truckAt(0);
        p.x = at[0] * r.half(); p.y = at[1] * r.half();
        r.tick();
        assertThat(r.city().event()).isEqualTo("truck");
        assertThat(p.wanted).isZero();
    }

    @Test
    void theTruckPathStaysOutOfBuildingsAndInsideTheBank() {
        double half = 15000;
        for (int i = 0; i <= 200; i++) {
            double[] p = City.truckAt(i / 200.0);
            assertThat(CityMap.inside(p[0] * half, p[1] * half, half, 0)).isFalse();
            assertThat(City.district(p[0] * half, p[1] * half, half)).isEqualTo("bank");
        }
    }

    @Test
    void saleFillsTheMarketWithOrbs() {
        Room r = room(new CityTest.Out());
        Room.Tuning t = RoomTest.T;
        r.setTuning(new Room.Tuning(t.worldSize(), t.minRadius(), t.maxRadius(), t.scoreCap(), t.maxSpeed(), t.zoomFactor(), t.bigRatio(), t.knockbackCap(),
                t.knockbackSeconds(), t.knockbackDistance(), t.loseProtectSeconds(), 2000, 3600, t.orbDensity(), t.orbSpawnPercent(), t.orbActivePercent(),
                t.botPlayers(), t.botMinPlayers(), t.botCapRatio(), t.expScoreCap(), t.minEatReach(), t.viewRangeMultiplier())); // 구슬을 켜되 평소 생성은 사실상 멈춘다
        r.join(1, "s1", "a", 20, 0, List.of());
        double h = r.half(), c = 2 * h / 3;
        int before = r.orbCountIn(-h + c, -h + 2 * c, -h + 2 * c, h);
        r.city().startEvent("sale", r.clock(), r.cityEvents());
        ticks(r, 20 * 12); // 약 10초면 찬다
        int after = r.orbCountIn(-h + c, -h + 2 * c, -h + 2 * c, h);
        assertThat(after).isGreaterThan(before);
        int want = Math.min(City.SALE_ORB_MAX, (int) Math.round(r.orbTargetNow() / 9.0 * 3));
        assertThat(after).isGreaterThanOrEqualTo((int) (want * 0.8)).isLessThanOrEqualTo(Math.max(before, want) + 8); // 자리를 못 찾는 몇 개는 빠질 수 있다, 상한을 넘지 않는다
    }

    @Test
    void liveTellsTheTimeOnlyAndNoLongerRevealsPlayers() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        ready(a);
        double h = r.half();
        a.x = h - 200; a.y = -h + 200; // 방송국(북동) 구석
        r.city().startEvent("live", r.clock(), r.cityEvents());
        ticks(r, 40);
        assertThat(out.texts).anyMatch(m -> "cityEvent".equals(m.get("type")) && "live".equals(m.get("kind")));
        assertThat(out.texts).noneMatch(m -> "cityLive".equals(m.get("type"))); // 전광판 키워드는 화면이 그린다
    }
}
