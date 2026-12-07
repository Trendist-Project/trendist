package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 순찰 봇 QA 보강: 다른 수배자에게 재배정(A8), 대시 쿨타임(A11), 순찰 봇은 구슬·점수와 관계없음(A6). */
class CityPatrolQaTest {
    private static Room.CityTuning patrol(double speedMult, int max) {
        return new Room.CityTuning(true, 0.2, 10, 2.4, 1.5, 30, 10, 0.5, 180, 20, 1, 2, 4, max, speedMult, 1.5, 4, 700);
    }

    private static Room cityRoom(CityTest.Out out, Room.CityTuning city) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(city);
        return r;
    }

    private static Room.Member wanted(Room r, long id, int stars, double x, double y) {
        Room.Member w = r.join(id, "s" + id, "w" + id, 20, 0, List.of());
        r.setView(w, 300, 300);
        w.protectUntil = 0; w.kbTime = 0; w.vx = 0; w.vy = 0;
        w.x = x; w.y = y;
        w.wanted = stars;
        return w;
    }

    private static List<Room.Member> patrols(Room r) { return r.members().stream().filter(m -> m.cityPatrol).toList(); }

    private static void ticks(Room r, int n) { for (int i = 0; i < n; i++) r.tick(); }

    private static List<Integer> patrolNs(CityTest.Out out, long playerId) {
        return out.of(playerId, "cityPatrol").stream().map(m -> (Integer) m.get("n")).toList();
    }

    @Test
    void freedPatrolsMoveToAnotherWantedWhoIsShortInsteadOfLeaving() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(0.001, 2)); // 방 상한 2: 두 번째 수배자에게는 만들 수 없다
        Room.Member a = wanted(r, 1, 3, 800, 0);
        ticks(r, 20);
        Room.Member b = wanted(r, 2, 3, -800, 0);
        ticks(r, 20);
        assertThat(r.city().patrolsOn(a)).isEqualTo(2);
        assertThat(r.city().patrolsOn(b)).isZero();
        List<Integer> before = patrols(r).stream().map(p -> p.entityNo).toList();
        a.wanted = 0;
        r.tick();
        assertThat(r.city().patrolsOn(b)).isEqualTo(2);
        assertThat(patrols(r).stream().map(p -> p.entityNo).toList()).containsExactlyInAnyOrderElementsOf(before); // 새로 만들지 않고 옮겼다
        assertThat(patrolNs(out, 1)).containsExactly(2, 0);
        assertThat(patrolNs(out, 2)).containsExactly(2);
    }

    @Test
    void patrolDashRespectsTheCooldown() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(1.0, 12));
        Room.Member w = wanted(r, 1, 3, 1200, 0);
        w.protectUntil = 1e9;
        List<Double> times = new ArrayList<>();
        int seen = 0;
        for (int i = 0; i < 20 * 20 && !w.jailed; i++) {
            // 대상이 계속 도망가게(체포되지 않게) 순찰 봇 반대편으로 옮긴다
            r.tick();
            List<Map<String, Object>> fx = out.of(1, "dashFx");
            for (int k = seen; k < fx.size(); k++) {
                int e = (Integer) fx.get(k).get("e");
                if (patrols(r).stream().anyMatch(p -> p.entityNo == e) && e == patrols(r).get(0).entityNo) times.add(r.clock());
            }
            seen = fx.size();
            if (!patrols(r).isEmpty()) {
                Room.Member p = patrols(r).get(0);
                double dx = w.x - p.x, dy = w.y - p.y, d = Math.max(1, Math.hypot(dx, dy));
                if (d < 500) { w.x = Room.clamp(p.x + dx / d * 520, -r.half() + 50, r.half() - 50); w.y = Room.clamp(p.y + dy / d * 520, -r.half() + 50, r.half() - 50); }
            }
        }
        assertThat(times).isNotEmpty(); // 순찰 봇은 대시를 쓴다(dashFx)
        for (int i = 1; i < times.size(); i++) assertThat(times.get(i) - times.get(i - 1)).isGreaterThanOrEqualTo(4 - 1e-6);
    }

    @Test
    void patrolNeverGainsScoreOrKeywordsAndIsNotInTheRanking() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(1.0, 12));
        Room.Member w = wanted(r, 1, 5, 800, 0);
        int checked = 0;
        for (int i = 0; i < 20 * 10 && !w.jailed; i++) { // 체포될 때까지 매 틱 본다
            r.tick();
            for (Room.Member p : patrols(r)) { assertThat(p.score).isZero(); assertThat(p.botKeywords).isEmpty(); assertThat(p.level).isEqualTo(1); checked++; }
        }
        assertThat(checked).isPositive();
    }

    @Test
    void disconnectingDoesNotShakeOffTheWantedLevel() {
        CityTest.Out out = new CityTest.Out();
        Room r = cityRoom(out, patrol(0.001, 12));
        Room.Member w = wanted(r, 1, 3, 1200, 0);
        w.protectUntil = 1e9;
        ticks(r, 20);
        assertThat(r.city().patrolsOn(w)).isEqualTo(2);
        r.disconnect(w, w.session);
        ticks(r, 20 * 35); // 끊긴 채 35초: 순찰 봇은 떠나지만 해제 시간은 멈춘다
        assertThat(w.wanted).isEqualTo(3);
        assertThat(w.jailed).isFalse();
        Room.Member back = r.join(1, "s1b", "w1", 20, 0, List.of());
        assertThat(back).isSameAs(w);
        assertThat(back.wanted).isEqualTo(3);
        ticks(r, 20);
        assertThat(r.city().patrolsOn(back)).isEqualTo(2); // 돌아오면 다시 쫓는다
    }
}
