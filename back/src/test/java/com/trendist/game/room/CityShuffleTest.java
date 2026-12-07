package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 구역 섞기: 광장은 가운데 그대로, 나머지 8개 구역 자리가 바뀌고 건물·감옥 칸·수송차 길이 함께 옮겨 간다 */
class CityShuffleTest {
    private static Room room(CityTest.Out out, Room.CityEvents ev) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(Room.CityTuning.on());
        r.setCityRules(Room.CityRules.DEFAULT);
        r.setCityEvents(ev);
        return r;
    }

    private static List<String> flat(List<List<String>> g) { List<String> out = new ArrayList<>(); g.forEach(out::addAll); return out; }

    @Test
    void shuffleKeepsThePlazaInTheMiddleAndMovesEverythingWithItsDistrict() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityEvents.NONE);
        r.join(1, "s1", "a", 20, 0, List.of());
        City c = r.city();
        double h = r.half();
        for (int k = 0; k < 20; k++) {
            List<List<String>> before = c.layout0().grid();
            c.shuffle(h);
            CityMap.Layout L = c.layout0();
            assertThat(L.grid()).isNotEqualTo(before);
            assertThat(L.grid().get(1).get(1)).isEqualTo("plaza");
            assertThat(flat(L.grid())).containsExactlyInAnyOrderElementsOf(flat(City.GRID));
            // 감옥은 경찰서 칸 가운데, 수송차 길은 은행가 칸 안의 길
            assertThat(L.at(L.jailCx() * h, L.jailCy() * h, h)).isEqualTo("police");
            for (int i = 0; i <= 40; i++) {
                double[] p = City.truckAt(City.truckPath(L), i / 40.0);
                assertThat(L.at(p[0] * h, p[1] * h, h)).isEqualTo("bank");
                assertThat(CityMap.inside(L, p[0] * h, p[1] * h, h, 0)).isFalse();
            }
            // 건물 수는 그대로, 구역마다 건물은 그 구역 칸 안
            assertThat(L.blocks()).hasSameSizeAs(CityMap.BLOCKS);
        }
    }

    @Test
    void membersEndUpOnStreetsAndPrisonersMoveToTheNewJail() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityEvents.NONE);
        double h = r.half();
        List<Room.Member> ms = new ArrayList<>();
        for (int i = 0; i < 12; i++) ms.add(r.join(i + 1, "s" + i, "m" + i, 20, 0, List.of()));
        // 지금 건물 바로 옆 길에 세워 두면 섞인 뒤 새 건물에 걸릴 수 있다
        for (int i = 0; i < ms.size(); i++) { CityMap.Block b = CityMap.BLOCKS.get(i * 3 % CityMap.BLOCKS.size()); ms.get(i).x = b.x0() * h - 30; ms.get(i).y = b.y0() * h - 30; }
        Room.Member p = ms.get(0);
        p.jailed = true;
        City c = r.city();
        c.shuffle(h);
        assertThat(p.x).isEqualTo(c.jailCx() * h);
        assertThat(p.y).isEqualTo(c.jailCy() * h);
        for (Room.Member m : ms) if (!m.jailed) assertThat(CityMap.inside(c.layout0(), m.x, m.y, h, 0)).isFalse();
        // 모두에게 새 레이아웃과 섞였다는 알림
        Map<String, Object> layout = out.of(2, "city").getLast();
        assertThat(layout.get("grid")).isEqualTo(c.layout0().grid());
        assertThat(out.of(2, "cityShuffle")).anyMatch(m -> Long.valueOf(0).equals(m.get("in")));
    }

    @Test
    void shuffleClearsEveryOrbFirst() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, Room.CityEvents.NONE);
        r.join(1, "s1", "a", 20, 0, List.of());
        double h = r.half();
        r.placePrizeOrb(-h + 300, -h + 300);
        r.spawnOrbIn(-h, -h, h, h);
        r.city().shuffle(h);
        assertThat(r.orbCount()).isZero();
        assertThat(r.prizeOrbCount()).isZero();
        assertThat(out.of(1, "orbs").getLast().get("orbs")).isEqualTo(List.of());
    }

    @Test
    void shuffleHappensOnTheTimerWithAWarningFirst() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, new Room.CityEvents(0, 60, 12, 3, 3, 90));
        r.join(1, "s1", "a", 20, 0, List.of());
        List<List<String>> first = r.city().layout0().grid();
        for (int i = 0; i < 20 * 35; i++) r.tick(); // 35초: 아직(경고는 30초에)
        assertThat(r.city().layout0().grid()).isEqualTo(first);
        assertThat(out.of(1, "cityShuffle")).anyMatch(m -> ((Long) m.get("in")) > 0);
        for (int i = 0; i < 20 * 60; i++) r.tick(); // 95초
        assertThat(r.city().layout0().grid()).isNotEqualTo(first);
    }
}
