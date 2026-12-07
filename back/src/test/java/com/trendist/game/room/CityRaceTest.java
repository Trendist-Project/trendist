package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 QA(C1): 체포와 죽음·나감·이어받기·끊김이 겹칠 때, 수배자 위치 공개 범위, 감옥 안 제약. */
class CityRaceTest {
    private static Room cityRoom(CityTest.Out out) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(Room.CityTuning.on());
        return r;
    }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    private static long count(CityTest.Out out, String state) {
        return out.of(1, "cityArrest").stream().filter(m -> state.equals(m.get("state"))).count(); // 수배자(플레이어 1) 한 사람이 받은 것만 센다
    }

    @Test
    void dyingOnTheArrestTickCancelsInsteadOfJailing() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 2;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 29; i++) r.tick();
        assertThat(count(out, "start")).isEqualTo(1);
        r.monsterKill(w, "보스"); // 체포 직전 틱 앞에서 죽는다
        for (int i = 0; i < 5; i++) r.tick();
        assertThat(out.arrested).isEmpty();
        assertThat(count(out, "cancel")).isEqualTo(1);
        assertThat(count(out, "done")).isZero();
        assertThat(r.city().jailUntilOf(1)).isNull();
    }

    @Test
    void policeDyingOrLeavingMidArrestCancels() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 20; i++) r.tick();
        r.leave(p);
        for (int i = 0; i < 40; i++) r.tick();
        assertThat(w.jailed).isFalse();
        assertThat(out.arrested).isEmpty();
        assertThat(count(out, "cancel")).isEqualTo(1);
    }

    @Test
    void secondPoliceTakesOverWhenTheFirstLetsGo() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p1 = r.join(2, "s2", "p1", 20, 0, List.of());
        Room.Member p2 = r.join(3, "s3", "p2", 20, 0, List.of());
        p1.police = true; p2.police = true;
        ready(w, p1, p2);
        w.wanted = 1;
        w.x = 800; w.y = 0; p1.x = 800 + w.displayRadius + p1.displayRadius; p1.y = 0;
        p2.x = 800; p2.y = 600; // 처음에는 떨어져 있다
        for (int i = 0; i < 10; i++) r.tick();
        p2.x = 800 - w.displayRadius - p2.displayRadius; p2.y = 0; // 경찰끼리는 튕기므로 서로 겹치지 않게 반대쪽에 붙는다
        for (int i = 0; i < 10; i++) r.tick();
        p1.x = 0; p1.y = -1500; // 먼저 붙은 경찰이 떨어진다
        r.tick();
        assertThat(count(out, "cancel")).isEqualTo(1);
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "start".equals(m.get("state")) && m.get("by").equals(p2.entityNo));
        assertThat(w.jailed).isFalse();
        for (int i = 0; i < 32; i++) r.tick();
        assertThat(w.jailed).isTrue();
        assertThat(out.arrested).hasSize(1);
        assertThat(out.arrested.get(0)[0]).isEqualTo(3L);
    }

    @Test
    void takeOverKeepsRoleStarsAndJailWithoutAReel() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 3;
        w.x = -1500; w.y = 1500; p.x = 1500; p.y = -1500;
        r.disconnect(p, "s2");
        assertThat(r.join(2, "s2b", "p", 20, 0, List.of())).isSameAs(p);
        r.disconnect(w, "s1");
        assertThat(r.join(1, "s1b", "w", 20, 0, List.of())).isSameAs(w);
        assertThat(p.police).isTrue();
        assertThat(w.wanted).isEqualTo(3);
        assertThat(out.of(1, "cityRole")).isEmpty();
        assertThat(out.of(2, "cityRole")).isEmpty();
        assertThat(out.of(2, "cityMe")).last().satisfies(m -> assertThat(m.get("role")).isEqualTo("police"));
        // 감옥에서 새로고침
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 32; i++) r.tick();
        assertThat(w.jailed).isTrue();
        r.disconnect(w, "s1b");
        assertThat(r.join(1, "s1c", "w", 20, 0, List.of())).isSameAs(w);
        assertThat(w.jailed).isTrue();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat((Long) m.get("jailMs")).isGreaterThan(170_000L));
    }

    @Test
    void offlinePoliceIsNeitherWitnessNorArrester() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        r.disconnect(p, "s2");
        for (int i = 0; i < 40; i++) r.tick();
        assertThat(w.jailed).isFalse();
        assertThat(count(out, "start")).isZero();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat(m.get("blink")).isEqualTo(true));
    }

    @Test
    void wantedListShowsOneStarOnlyToPoliceAndFourStarsToEveryoneOnceEmptyAfter() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        Room.Member c = r.join(3, "s3", "c", 20, 0, List.of());
        p.police = true;
        ready(w, p, c);
        w.x = -1500; w.y = 1500; p.x = 1500; p.y = -1500; c.x = 1500; c.y = 1500;
        w.wanted = 1;
        for (int i = 0; i < 20; i++) r.tick();
        assertThat(out.of(2, "cityWanted")).isNotEmpty();
        assertThat(out.of(3, "cityWanted")).isEmpty();
        w.wanted = 4;
        for (int i = 0; i < 20; i++) r.tick();
        @SuppressWarnings("unchecked")
        List<List<Object>> list = (List<List<Object>>) out.of(3, "cityWanted").getLast().get("list");
        assertThat(list).hasSize(1);
        assertThat(list.get(0).get(3)).isEqualTo(4);
        assertThat(list.get(0).get(4)).isEqualTo(4); // 현상금 = 별 × 1
        // 명단에는 ★2 이상만 공개
        w.wanted = 0;
        int before = out.of(3, "cityWanted").size();
        for (int i = 0; i < 60; i++) r.tick();
        List<Map<String, Object>> after = out.of(3, "cityWanted");
        assertThat(after).hasSize(before + 1); // 빈 목록은 한 번만
        assertThat((List<?>) after.getLast().get("list")).isEmpty();
    }

    @Test
    void jailedIgnoresBossDamageAndDash() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out);
        r.setHpTuning(Room.HpTuning.on());
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 32; i++) r.tick();
        assertThat(w.jailed).isTrue();
        double hp = w.hp;
        r.monsterHurt(w, "보스", 50);
        r.monsterKill(w, "보스");
        assertThat(w.hp).isEqualTo(hp);
        assertThat(w.dead).isFalse();
        r.dash(w);
        assertThat(w.dashUntil).isLessThanOrEqualTo(r.clock());
    }

    @Test
    void turningOnMidGameTellsTheRoomAndAddsRosterFields() {
        CityTest.Out out = new CityTest.Out();
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.join(1, "s1", "w", 20, 0, List.of());
        for (int i = 0; i < 5; i++) r.tick();
        assertThat(out.of(1, "city")).isEmpty();
        r.setCityTuning(Room.CityTuning.on());
        r.tick();
        assertThat(out.of(1, "city")).hasSize(1).first().satisfies(m -> assertThat(m.get("on")).isEqualTo(true));
        assertThat(out.of(1, "cityMe")).isNotEmpty();
        assertThat(out.of(1, "rosterDelta")).last().satisfies(m -> {
            @SuppressWarnings("unchecked") List<Map<String, Object>> up = (List<Map<String, Object>>) m.get("upsert");
            assertThat(up).anyMatch(e -> "citizen".equals(e.get("role")));
        });
    }
}
