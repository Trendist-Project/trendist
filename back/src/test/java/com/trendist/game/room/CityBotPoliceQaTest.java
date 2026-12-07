package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 C2b QA: 새로고침 이어받기, 호출 후보 제외 조건, 체포 중 경찰의 죽음. */
class CityBotPoliceQaTest {
    private static Room.CityTuning tune(double ratio, double shift, double call, double cooldown) {
        return new Room.CityTuning(true, ratio, 10, 2.4, 1.5, 30, 1000, 0.5, 180, 20, 1, 2, 4, 12, 1.0, 1.5, 4, 700,
                false, 900, shift, call, cooldown);
    }

    private static Room room(CityTest.Out out, Room.CityTuning city) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setKeywordCatalog(RoomTest.CATALOG);
        r.setCityTuning(city);
        return r;
    }

    private static void ticks(Room r, int n) { for (int i = 0; i < n; i++) r.tick(); }

    @Test
    void takeOverKeepsPoliceAndRemainingShiftWithoutAReel() {
        // A26: 새로고침(이어받기)해도 직업과 서버 기준 남은 근무가 유지되고 직업 연출은 다시 오지 않는다
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, tune(0.2, 300, 0, 300));
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        p.police = true;
        ticks(r, 20 * 10); // 처음 본 틱에 근무 끝 = 그때 + 300초, 10초 지남
        int reels = out.of(1, "cityRole").size();
        r.disconnect(p, "s1");
        Room.Member back = r.join(1, "s1b", "p", 20, 0, List.of());
        assertThat(back).isSameAs(p);
        assertThat(back.police).isTrue();
        assertThat(out.of(1, "cityRole")).hasSize(reels);
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> {
            assertThat(m.get("role")).isEqualTo("police");
            long ms = (Long) m.get("shiftMs");
            assertThat(ms).isBetween(285_000L, 291_000L);
        });
    }

    @Test
    void callSkipsWantedJailedLowLevelAndOfflineCitizens() {
        // A17: 수배 중·감옥·레벨 미달·끊긴 사람은 호출되지 않는다. 남은 후보가 없으면 아무도 경찰이 되지 않는다
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, tune(1.0, 300, 1, 300));
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member low = r.join(2, "s2", "low", 3, 0, List.of());
        Room.Member off = r.join(3, "s3", "off", 20, 0, List.of());
        Room.Member ok = r.join(4, "s4", "ok", 20, 0, List.of());
        double rad = r.half() * 0.7;
        w.x = rad; w.y = rad; low.x = -rad; low.y = rad; off.x = rad; off.y = -rad; ok.x = -rad; ok.y = -rad;
        w.wanted = 1;
        r.disconnect(off, "s3");
        ticks(r, 21);
        assertThat(ok.police).isTrue();
        assertThat(w.police).isFalse();
        assertThat(low.police).isFalse();
        assertThat(off.police).isFalse();
        // 몇 번 더 호출 기회가 와도 제외 대상은 그대로 시민이다
        ticks(r, 20 * 5);
        assertThat(w.police || low.police || off.police).isFalse();
    }

    @Test
    void policeDyingMidArrestCancelsIt() {
        // 경합: 체포 진행 중 경찰이 스킬로 죽으면 그 체포는 cancel로 끝나고 수배자는 감옥에 가지 않는다
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, tune(0.2, 300, 0, 300));
        r.setHpTuning(Room.HpTuning.on());
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        Room.Member w = r.join(2, "s2", "w", 20, 50, List.of());
        p.police = true; w.wanted = 2;
        p.protectUntil = 0; w.protectUntil = 0;
        p.x = 1000; p.y = 1000; w.x = 1000 + p.displayRadius + w.displayRadius; w.y = 1000;
        ticks(r, 5);
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "start".equals(m.get("state")));
        p.hp = 0.01;
        r.skillHit(w, p, "fireball", 1);
        assertThat(p.dead).isTrue();
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "cancel".equals(m.get("state")));
        ticks(r, 10); // 순찰 봇이 오기 전
        assertThat(w.jailed).isFalse();
    }
}
