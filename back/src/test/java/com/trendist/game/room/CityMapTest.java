package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 지도: 건물 벽·통로, 건물이 가리는 경찰 시야, 구역 효과(구슬·회복), 막힌 순찰 봇이 돌아가기 */
class CityMapTest {
    /** 같은 맵 크기에서 벽만 끈 규칙(NONE은 맵 크기도 평소대로 돌린다) */
    private static final Room.CityRules WALLS_OFF = new Room.CityRules(false, 0, 0, 1, 1, 1, 1, Room.CityRules.DEFAULT.mapSize(), 0, 0);

    private static Room room(CityTest.Out out, Room.CityRules rules) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(Room.CityTuning.on());
        r.setCityRules(rules);
        return r;
    }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    /** 그 종류의 첫 건물을 활동 영역 좌표로 {x0, y0, x1, y1} */
    private static double[] block(Room r, String kind) {
        CityMap.Block b = CityMap.BLOCKS.stream().filter(x -> x.kind().equals(kind)).findFirst().orElseThrow();
        double h = r.half();
        return new double[]{b.x0() * h, b.y0() * h, b.x1() * h, b.y1() * h};
    }

    private static boolean insideAny(double x, double y, double half) { return CityMap.inside(x, y, half, 0); }

    @Test
    void everyPassageIsAtLeastTheMinimumGapAndBuildingsStayInsideTheArena() {
        double cell = 2.0 / 3, gap = CityMap.MIN_GAP_CELL * cell - 1e-9;
        List<CityMap.Block> bs = CityMap.BLOCKS;
        for (CityMap.Block b : bs) {
            assertThat(b.x0()).isGreaterThanOrEqualTo(-1 + 0.08 * cell); // 바깥 벽과도 통로가 있다
            assertThat(b.x1()).isLessThanOrEqualTo(1 - 0.08 * cell);
            assertThat(b.y0()).isGreaterThanOrEqualTo(-1 + 0.08 * cell);
            assertThat(b.y1()).isLessThanOrEqualTo(1 - 0.08 * cell);
        }
        for (int i = 0; i < bs.size(); i++) for (int j = i + 1; j < bs.size(); j++) {
            CityMap.Block a = bs.get(i), b = bs.get(j);
            double dx = Math.max(0, Math.max(a.x0() - b.x1(), b.x0() - a.x1())), dy = Math.max(0, Math.max(a.y0() - b.y1(), b.y0() - a.y1()));
            boolean joined = a.kind().equals(b.kind()) && Math.hypot(dx, dy) == 0; // 붙은 같은 종류는 한 건물(은행 ㄷ자, 병원 ㄱ자)
            if (!joined) assertThat(Math.hypot(dx, dy)).as("%s ↔ %s", a, b).isGreaterThanOrEqualTo(gap);
        }
        // 감옥 칸과 경찰서 건물 사이도 통로
        double jh = City.JAIL_H, jy0 = City.JAIL_CY - jh;
        for (CityMap.Block b : bs) if (b.kind().equals("station")) assertThat(jy0 - b.y1()).isGreaterThanOrEqualTo(gap);
    }

    @Test
    void circlesCannotWalkThroughBuildingsButCanWhenWallsAreOff() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        ready(a);
        double[] b = block(r, "tower");
        double cy = (b[1] + b[3]) / 2;
        a.x = b[0] - 100; a.y = cy;
        r.setInput(a, 1, 0);
        for (int i = 0; i < 200; i++) {
            r.tick();
            assertThat(insideAny(a.x, a.y, r.half())).isFalse();
        }
        assertThat(a.x).isLessThan(b[0]); // 건물 왼쪽 면에 멈췄다
        // 벽을 끄면 지나간다
        r.setCityRules(WALLS_OFF);
        for (int i = 0; i < 200; i++) r.tick();
        assertThat(a.x).isGreaterThan(b[0]);
    }

    @Test
    void bigCirclesUseACappedWallRadiusSoTheyFitThroughPassages() {
        double half = 1500, cap = CityMap.wallRadius(10_000, half);
        assertThat(cap).isLessThan(CityMap.MIN_GAP_CELL * (2 * half / 3) / 2);
        assertThat(CityMap.wallRadius(20, half)).isEqualTo(20);
    }

    @Test
    void buildingsBlockThePoliceView() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        Room.Member a = r.join(1, "s1", "a", 20, 50, List.of(100L));
        Room.Member b = r.join(2, "s2", "b", 20, 0, List.of(200L));
        Room.Member p = r.join(3, "s3", "p", 20, 0, List.of());
        p.police = true;
        r.setView(p, 8000, 8000); // 화면은 충분히 넓다: 가리는 것은 건물뿐
        ready(a, b, p);
        double[] t = block(r, "tower");
        double cy = (t[1] + t[3]) / 2;
        p.x = t[0] - 120; p.y = cy;                        // 번화가 건물 왼쪽
        a.x = t[2] + 120; a.y = cy; b.x = a.x + 10; b.y = cy; // 건물 오른쪽에서 싸운다
        r.tick();
        assertThat(b.protectUntil).isGreaterThan(r.clock()); // 몸싸움은 있었다
        assertThat(a.wanted).isZero();                        // 건물에 가려 들키지 않았다
        // 같은 자리에서 벽을 끄면 보인다
        r.setCityRules(WALLS_OFF);
        ready(a, b);
        p.x = t[0] - 120; p.y = cy;
        a.x = t[2] + 120; a.y = cy; b.x = a.x + 10; b.y = cy;
        r.tick();
        assertThat(a.wanted).isEqualTo(1);
    }

    @Test
    void theCityMapHasAFixedSizeWhateverTheHeadcount() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        double size = Room.CityRules.DEFAULT.mapSize();
        assertThat(r.activeArea(1)).isEqualTo(size);
        assertThat(r.activeArea(60)).isEqualTo(size);
        assertThat(r.activeArea(100)).isEqualTo(size);
        r.setCityTuning(Room.CityTuning.DEFAULT); // 꺼지면 평소처럼 인원에 따라
        assertThat(r.activeArea(1)).isLessThan(r.activeArea(100));
    }

    @Test
    void segmentTestMatchesTheRectangle() {
        assertThat(CityMap.segHits(-10, 0, 10, 0, -1, -1, 1, 1)).isTrue();
        assertThat(CityMap.segHits(-10, 5, 10, 5, -1, -1, 1, 1)).isFalse();
        assertThat(CityMap.segHits(-10, -10, -5, -5, -1, -1, 1, 1)).isFalse(); // 닿기 전에 끝난다
        assertThat(CityMap.segHits(0, 0, 0, 0, -1, -1, 1, 1)).isTrue();       // 안의 점
    }

    @Test
    void orbsNeverSpawnInsideBuildingsAndBankGetsMore() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        r.join(1, "s1", "a", 20, 0, List.of());
        City c = r.city();
        int bank = 0, other = 0;
        double half = r.half();
        for (int i = 0; i < 20000; i++) {
            double x = (Math.random() * 2 - 1) * half, y = (Math.random() * 2 - 1) * half;
            boolean ok = c.acceptOrb(x, y, half);
            if (ok) assertThat(CityMap.inside(x, y, half, Room.ORB_RADIUS)).isFalse();
            if (!ok || CityMap.inside(x, y, half, 0)) continue;
            if (City.district(x, y, half).equals("bank")) bank++; else if (City.district(x, y, half).equals("residential")) other++;
        }
        assertThat(bank).isGreaterThan((int) (other * 1.3)); // 은행가 ×2(건물 면적 차이를 감안해 넉넉히)
    }

    @Test
    void noOrbsInsideTheJailCell() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.NONE); // 벽이 없어도 감옥 칸은 막는다
        r.join(1, "s1", "a", 20, 0, List.of());
        City c = r.city();
        double h = r.half(), jx = c.jailCx() * h, jy = c.jailCy() * h;
        for (int i = 0; i < 200; i++) {
            double x = jx + (Math.random() * 2 - 1) * City.JAIL_H * h, y = jy + (Math.random() * 2 - 1) * City.JAIL_H * h;
            assertThat(c.acceptOrb(x, y, h)).isFalse();
            assertThat(c.inBuilding(x, y, h)).isTrue(); // 이미 있던 구슬도 1초 안에 지운다
        }
        assertThat(c.acceptOrb(0, 0, h) || !c.inBuilding(0, 0, h)).isTrue(); // 가운데(광장)는 감옥이 아니다
        assertThat(c.inBuilding(0, 0, h)).isFalse();
    }

    @Test
    void hospitalAndResidentialHeal() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        City c = r.city();
        double h = r.half();
        a.x = -2.0 / 3 * h; a.y = 2.0 / 3 * h;
        assertThat(c.healPercent(a)).isEqualTo(3);
        a.x = -2.0 / 3 * h; a.y = -2.0 / 3 * h;
        assertThat(c.healPercent(a)).isEqualTo(1);
        a.x = 0; a.y = 0;
        assertThat(c.healPercent(a)).isZero();
    }

    @Test
    void layoutCarriesWallsAndRules() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        r.join(1, "s1", "a", 20, 0, List.of());
        r.tick();
        var layout = out.of(1, "city").getLast();
        assertThat((List<?>) layout.get("walls")).hasSize(CityMap.BLOCKS.size());
        assertThat(layout.get("rules")).isInstanceOf(java.util.Map.class);
        // 규칙이 바뀌면 다시 보낸다(벽을 끄면 빈 목록)
        r.setCityRules(Room.CityRules.NONE);
        r.tick();
        assertThat((List<?>) out.of(1, "city").getLast().get("walls")).isEmpty();
    }

    @Test
    void aPatrolBlockedByABuildingGoesAroundAndArrests() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityRules.DEFAULT);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        r.setView(w, 300, 300);
        ready(w);
        double[] t = block(r, "tower");
        w.x = (t[0] + t[2]) / 2; w.y = t[1] - 80; // 번화가 건물 바로 위(북쪽) 통로
        w.wanted = 3;
        boolean jailed = false;
        for (int i = 0; i < 20 * 60 && !jailed; i++) {
            w.x = (t[0] + t[2]) / 2; w.y = t[1] - 80; w.vx = 0; w.vy = 0; // 제자리에 있게
            r.tick();
            jailed = w.jailed;
            for (Room.Member m : r.members()) if (m.cityPatrol) assertThat(insideAny(m.x, m.y, r.half())).isFalse();
        }
        assertThat(jailed).isTrue();
    }
}
