package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티 C2b: 봇 직업·경찰 봇 추적과 체포, 경찰 무충돌, 근무 교대, 경찰 호출, 경찰의 죽음. */
class CityBotPoliceTest {
    /** 켜짐 + 봇 직업·근무 설정(나머지는 기본값) */
    private static Room.CityTuning tune(double ratio, boolean botPolice, double viewPx, double shift, double call, double cooldown, double clearPerStar) {
        return new Room.CityTuning(true, ratio, 10, 2.4, 1.5, 30, clearPerStar, 0.5, 180, 20, 1, 2, 4, 12, 1.0, 1.5, 4, 700,
                botPolice, viewPx, shift, call, cooldown);
    }

    private static Room room(CityTest.Out out, Room.Tuning tu, Room.CityTuning city) {
        Room r = new Room(1, tu, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setKeywordCatalog(RoomTest.CATALOG);
        r.setCityTuning(city);
        return r;
    }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    private static void ticks(Room r, int n) { for (int i = 0; i < n; i++) r.tick(); }

    private static List<Room.Member> bots(Room r) { return r.members().stream().filter(m -> m.bot && !m.cityPatrol).toList(); }

    /** 사람 1명(점수가 있어야 봇 상한에 걸리지 않는다) + 봇 하나가 채워질 때까지 */
    private static Room.Member firstBot(Room r) {
        for (int i = 0; i < 40 && bots(r).isEmpty(); i++) r.tick();
        return bots(r).getFirst();
    }

    /** 서로 떨어뜨려 둔다(병원에서 겹쳐 시민끼리 싸우다 수배되지 않게) */
    private static void spread(Room r, Room.Member... ms) {
        double rad = r.half() * 0.7;
        for (int i = 0; i < ms.length; i++) {
            double a = Math.PI * 2 * i / ms.length;
            ms[i].x = Math.cos(a) * rad; ms[i].y = Math.sin(a) * rad;
            ms[i].vx = 0; ms[i].vy = 0;
        }
    }

    private static Room.Member respawn(Room r, Room.Member m, int level) {
        r.monsterKill(m, "보스");
        return r.join(m.playerId, "s" + m.playerId, m.nickname, level, m.score, List.of());
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> upserts(CityTest.Out out) {
        return out.texts.stream().filter(m -> "rosterDelta".equals(m.get("type")))
                .flatMap(m -> ((List<Map<String, Object>>) m.get("upsert")).stream()).toList();
    }

    @Test
    void botRolesKeepThePoliceShareNearTheTarget() {
        // 사람 1 + 봇 9, 목표 20%: 봇이 죽고 다시 나오기를 되풀이하면 경찰(사람 + 일반 봇) 비율이 목표 근처에 머문다(교대·호출은 끈다)
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(10), tune(0.2, true, 900, 0, 0, 300, 10));
        r.setHpTuning(Room.HpTuning.on());
        Room.Member h = r.join(1, "s1", "h", 20, 300, List.of());
        h.protectUntil = 1e9;
        ticks(r, 20 * 12);
        assertThat(bots(r)).hasSize(9);
        java.util.Random pick = new java.util.Random(11);
        double sum = 0;
        int rounds = 300;
        for (int k = 0; k < rounds; k++) {
            List<Room.Member> bs = bots(r);
            Room.Member b = bs.get(pick.nextInt(bs.size()));
            b.hp = 0.01;
            r.skillHit(h, b, "fireball", 1);
            assertThat(b.dead).isTrue();
            h.wanted = 0; // 사람이 체포되지 않게(이 테스트는 비율만 본다)
            ticks(r, 20);
            List<Room.Member> all = r.members().stream().filter(m -> !m.cityPatrol).toList();
            sum += all.stream().filter(m -> m.police).count() / (double) all.size();
        }
        assertThat(sum / rounds).isBetween(0.1, 0.3);
        assertThat(r.members()).allMatch(m -> m.wanted == 0 || !m.bot); // 봇은 수배되지 않는다

        // botPolice 0이면 봇은 항상 시민이다(있던 경찰 봇도 시민으로)
        r.setCityTuning(tune(0.2, false, 900, 0, 0, 300, 10));
        r.tick();
        assertThat(bots(r)).noneMatch(m -> m.police);
        for (int k = 0; k < 30; k++) {
            Room.Member b = bots(r).getFirst();
            b.hp = 0.01;
            r.skillHit(h, b, "fireball", 1);
            h.wanted = 0;
            ticks(r, 20);
            assertThat(bots(r)).noneMatch(m -> m.police);
        }
    }

    @Test
    void policeBotChasesAWantedInViewAndArrestsWithoutAReward() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(2), Room.CityTuning.all());
        Room.Member w = r.join(1, "s1", "w", 20, 300, List.of());
        Room.Member b = firstBot(r);
        b.police = true;
        ready(w, b);
        b.x = 0; b.y = 0;
        w.x = 500; w.y = 0;
        w.wanted = 1;
        int t = 0;
        while (!w.jailed && t < 20 * 15) { r.tick(); t++; }
        assertThat(w.jailed).isTrue();
        assertThat(out.arrested).hasSize(1);
        assertThat((Long) out.arrested.get(0)[0]).isNegative(); // 체포한 쪽은 봇이다(보상은 RoomManagerImpl이 봇에게 주지 않는다)
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "start".equals(m.get("state")) && m.get("by").equals(b.entityNo));
        assertThat(out.texts).anyMatch(m -> "feed".equals(m.get("type")) && "arrest".equals(m.get("kind")));
        assertThat(b.wanted).isZero();
    }

    @Test
    void policeBotIgnoresWantedOutOfViewOrInStealth() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(2), tune(0.2, true, 300, 300, 10, 300, 1000));
        Room.Member w = r.join(1, "s1", "w", 20, 300, List.of());
        Room.Member b = firstBot(r);
        b.police = true;
        double half = r.half();
        b.x = 0; b.y = 0;
        w.wanted = 1;
        w.x = 300 + w.displayRadius + 50; w.y = 0; // 시야(300) 밖
        assertThat(r.city().thinkBotPolice(b, half)).isFalse();
        w.x = 200;                                   // 시야 안
        assertThat(r.city().thinkBotPolice(b, half)).isTrue();
        w.stealthUntil = r.clock() + 100;            // 은신 중이면 보이지 않는다
        assertThat(r.city().thinkBotPolice(b, half)).isFalse();
        w.stealthUntil = 0; w.wanted = 0;            // 수배자가 없으면 평소처럼
        assertThat(r.city().thinkBotPolice(b, half)).isFalse();
        b.police = false; w.wanted = 1;              // 시민 봇은 쫓지 않는다
        assertThat(r.city().thinkBotPolice(b, half)).isFalse();
    }

    @Test
    void policeBotIsAWitness() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(4), tune(0.2, true, 300, 300, 0, 300, 10));
        Room.Member a = r.join(1, "s1", "a", 20, 300, List.of());
        Room.Member c = r.join(2, "s2", "c", 20, 300, List.of());
        Room.Member b = firstBot(r);
        for (Room.Member o : bots(r)) o.police = false;
        b.police = true;
        a.x = 0; a.y = 0; c.x = 30; c.y = 0;
        b.x = 1000; b.y = 1000; // 화면(300) 밖
        r.city().onAssault(a, c);
        assertThat(a.wanted).isZero();
        b.x = 200; b.y = 100;   // 화면 안
        r.city().onAssault(a, c);
        assertThat(a.wanted).isEqualTo(1);
        // 경찰 봇 화면 안에 있으면 해제 카운트다운이 멈춘다
        assertThat(r.city().seen(a)).isTrue();
    }

    @Test
    void policeNeverCollides() {
        // 사람 경찰-시민, 경찰 봇-시민, 경찰-수배자: 겹쳐도 튕김·밀림·체력·키워드·콤보 변화가 없다
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(5), tune(0.2, true, 900, 300, 0, 300, 1000));
        r.setHpTuning(Room.HpTuning.on());
        Room.Member p = r.join(1, "s1", "p", 20, 500, List.of(100L));
        Room.Member c = r.join(2, "s2", "c", 20, 10, List.of(200L));
        Room.Member w = r.join(3, "s3", "w", 20, 10, List.of(300L));
        Room.Member p2 = r.join(4, "s4", "p2", 20, 500, List.of(400L));
        Room.Member b = firstBot(r);
        for (Room.Member o : bots(r)) { o.police = false; o.x = -1500; o.y = -1500; o.protectUntil = 1e9; }
        p.police = true;
        b.police = true;
        w.wanted = 2;
        ready(p, c, w, b);
        p.x = 800; p.y = 0; c.x = 810; c.y = 0;
        b.x = -800; b.y = 0;
        Room.Member c2 = c; // 경찰 봇과도
        w.x = 800; w.y = 600; // 사람 경찰과 수배자(체포 진행만)
        p2.police = true;
        ready(p2);
        p2.x = 810; p2.y = 600;
        double cx = c.x, wx = w.x;
        r.tick();
        assertThat(c.kbTime).isZero();
        assertThat(p.kbTime).isZero();
        assertThat(w.kbTime).isZero();
        assertThat(p2.kbTime).isZero();
        assertThat(c.x).isEqualTo(cx);
        assertThat(w.x).isEqualTo(wx);
        assertThat(c.hp).isEqualTo(100);
        assertThat(p.hp).isEqualTo(100);
        assertThat(w.hp).isEqualTo(100);
        assertThat(c.combo).isZero();
        assertThat(p.combo).isZero();
        assertThat(out.losses).isEmpty();
        assertThat(c.wanted).isZero(); // 경찰과 부딪혀서는 수배되지 않는다
        // 경찰 봇과 시민
        ready(c2);
        c2.x = b.x + 10; c2.y = b.y;
        int bk = b.botKeywords.size();
        r.tick();
        assertThat(c2.kbTime).isZero();
        assertThat(b.kbTime).isZero();
        assertThat(c2.hp).isEqualTo(100);
        assertThat(b.botKeywords).hasSize(bk);
        assertThat(c2.wanted).isZero();
        assertThat(out.losses).isEmpty();
    }

    @Test
    void shiftEndsInPlaceAndWaitsForAnArrestInProgress() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.T, Room.CityTuning.all());
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        Room.Member far = r.join(2, "s2", "far", 20, 0, List.of());
        far.x = -1200; far.y = 1200;
        p.police = true;
        ready(p);
        p.x = 600; p.y = -300;
        r.tick();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat((Long) m.get("shiftMs")).isBetween(599_000L, 600_000L));
        ticks(r, 20 * 599);
        assertThat(p.police).isTrue();
        ticks(r, 20 * 2);
        assertThat(p.police).isFalse();
        assertThat(p.x).isEqualTo(600); // 그 자리에서
        assertThat(out.of(1, "cityRole")).last().satisfies(m -> {
            assertThat(m.get("reason")).isEqualTo("shift");
            assertThat(m.get("role")).isEqualTo("citizen");
            assertThat(m.get("ms")).isEqualTo(City.SHORT_REEL_MS);
            assertThat(m.get("down")).isEqualTo(false);
        });
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> {
            assertThat(m.get("role")).isEqualTo("citizen");
            assertThat(m.get("shiftMs")).isEqualTo(0L);
        });
        assertThat(upserts(out).stream().filter(e -> e.get("e").equals(p.entityNo)).toList()).last()
                .satisfies(e -> assertThat(e.get("role")).isEqualTo("citizen"));

        // 체포 진행 중이면 그 체포가 끝날 때까지 미룬다
        CityTest.Out out2 = new CityTest.Out();
        Room r2 = room(out2, RoomTest.T, tune(0.2, true, 900, 2, 0, 300, 1000));
        Room.Member q = r2.join(1, "s1", "q", 20, 0, List.of());
        Room.Member w = r2.join(2, "s2", "w", 20, 0, List.of());
        q.police = true;
        ready(q, w);
        q.x = 600; q.y = 0; w.x = -1200; w.y = 1200;
        w.wanted = 1;
        ticks(r2, 20); // 근무는 약 2초
        w.x = 600 + q.displayRadius + w.displayRadius; w.y = 0; // 1초 뒤 붙는다: 체포는 2.5초쯤 끝난다
        ticks(r2, 24);
        assertThat(q.police).isTrue(); // 근무 시간은 지났지만 체포 중
        assertThat(out2.of(1, "cityMe")).last().satisfies(m -> {
            assertThat(m.get("role")).isEqualTo("police");
            assertThat(m.get("shiftMs")).isEqualTo(0L);
        });
        int t = 0;
        while (!w.jailed && t < 40) { r2.tick(); t++; }
        assertThat(w.jailed).isTrue();
        assertThat(out2.arrested).hasSize(1);
        assertThat(q.police).isFalse(); // done 바로 그 틱에 교대
        assertThat(out2.of(1, "cityRole")).last().satisfies(m -> assertThat(m.get("reason")).isEqualTo("shift"));
    }

    @Test
    void zeroShiftNeverEndsAndReportsMinusOne() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.T, tune(0.2, true, 900, 0, 0, 300, 10));
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        p.police = true;
        ticks(r, 20 * 5);
        assertThat(p.police).isTrue();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat(m.get("shiftMs")).isEqualTo(-1L));
    }

    @Test
    void callingPicksTheLongestOffDutyEligibleCitizenAndRespectsTheInterval() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.T, tune(0.4, true, 900, 300, 10, 300, 1000)); // 5명 × 0.4 = 경찰 2명까지
        Room.Member low = r.join(1, "s1", "low", 5, 0, List.of());       // 레벨 미달
        Room.Member wanted = r.join(2, "s2", "wanted", 20, 0, List.of()); // 수배 중
        Room.Member recent = r.join(3, "s3", "recent", 20, 0, List.of()); // 근무가 끝난 지 얼마 안 됨
        Room.Member old = r.join(4, "s4", "old", 20, 0, List.of());       // 오래전에 근무
        Room.Member fresh = r.join(5, "s5", "fresh", 20, 0, List.of());   // 한 번도 안 함
        spread(r, low, wanted, recent, old, fresh);
        wanted.wanted = 1;
        recent.cityPoliceEndedAt = r.clock() - 100;
        old.cityPoliceEndedAt = r.clock() - 400;
        ticks(r, 20);
        assertThat(fresh.police).isTrue();
        assertThat(r.members().stream().filter(m -> m.police).count()).isEqualTo(1);
        assertThat(out.of(5, "cityRole")).last().satisfies(m -> {
            assertThat(m.get("reason")).isEqualTo("call");
            assertThat(m.get("role")).isEqualTo("police");
            assertThat(m.get("ms")).isEqualTo(City.SHORT_REEL_MS);
        });
        assertThat(out.of(5, "cityMe")).last().satisfies(m -> assertThat(m.get("role")).isEqualTo("police"));
        ticks(r, 20 * 8);
        assertThat(old.police).isFalse(); // 10초 간격
        ticks(r, 20 * 3);
        assertThat(old.police).isTrue();
        ticks(r, 20 * 30);
        assertThat(low.police).isFalse();
        assertThat(wanted.police).isFalse();
        assertThat(recent.police).isFalse();
        assertThat(r.members().stream().filter(m -> m.police).count()).isEqualTo(2); // round(N × 비율)을 넘지 않는다
    }

    @Test
    void noCallWhenThePoliceCountMeetsTheRoundedTarget() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.T, Room.CityTuning.all());
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        Room.Member b = r.join(2, "s2", "b", 20, 0, List.of());
        spread(r, a, b);
        ticks(r, 20 * 30);
        assertThat(a.police || b.police).isFalse(); // 2명 × 0.2 → 0명
        Room.Member c = r.join(3, "s3", "c", 20, 0, List.of());
        spread(r, a, b, c);
        ticks(r, 20 * 2);
        assertThat(r.members().stream().filter(m -> m.police).count()).isEqualTo(1); // 3명 × 0.2 → 1명
        assertThat(c).isNotNull();
        ticks(r, 20 * 30);
        assertThat(r.members().stream().filter(m -> m.police).count()).isEqualTo(1);
    }

    @Test
    void oldConstructorsKeepCallsShiftsAndBotPoliceOff() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(6), Room.CityTuning.on());
        for (int i = 1; i <= 5; i++) r.join(i, "s" + i, "p" + i, 20, 300, List.of()).protectUntil = 1e9;
        ticks(r, 20 * 40);
        assertThat(r.members()).noneMatch(m -> m.police);
        assertThat(out.texts).noneMatch(m -> "cityRole".equals(m.get("type")));
    }

    @Test
    void policeDyingRespawnsAsACitizenAndCoolsDown() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.T, tune(1.0, true, 900, 300, 10, 300, 1000));
        r.setHpTuning(Room.HpTuning.on());
        Room.Member p = r.join(1, "s1", "p", 20, 0, List.of());
        Room.Member k = r.join(2, "s2", "k", 20, 50, List.of());
        p.police = true;
        ready(p, k);
        p.x = -1200; p.y = 1200; k.x = 1200; k.y = -1200;
        p.hp = 0.01;
        r.skillHit(k, p, "fireball", 1);
        assertThat(p.dead).isTrue();
        assertThat(k.wanted).isGreaterThanOrEqualTo(3); // 경찰 처치: 최소 ★3
        Room.Member back = r.join(1, "s1", "p", 20, 0, List.of());
        assertThat(back.police).isFalse();
        assertThat(City.district(back.x, back.y, r.half())).isEqualTo("hospital");
        assertThat(back.protectUntil).isGreaterThan(r.clock());
        assertThat(out.of(1, "cityRole")).last().satisfies(m -> {
            assertThat(m.get("reason")).isEqualTo("respawn");
            assertThat(m.get("down")).isEqualTo(true);
            assertThat(m.get("role")).isEqualTo("citizen");
            assertThat(m.get("forced")).isEqualTo(false);
            assertThat(m.get("ms")).isEqualTo(2400L);
        });
        // 쿨다운(300초) 동안은 비율 100%여도 호출되지 않는다(다른 시민은 불린다)
        Room.Member q = r.join(3, "s3", "q", 20, 0, List.of());
        q.x = -1200; q.y = -1200;
        ticks(r, 20 * 60);
        assertThat(q.police).isTrue();
        assertThat(back.police).isFalse();
        // 시민으로 죽은 다음 리스폰은 다시 추첨한다(연출 down false)
        back = respawn(r, back, 20);
        assertThat(out.of(1, "cityRole")).last().satisfies(m -> assertThat(m.get("down")).isEqualTo(false));
    }

    @Test
    void killingOrHittingAPoliceBotIsHittingPolice() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(2), tune(0.2, true, 900, 300, 0, 300, 1000));
        Room.Member k = r.join(1, "s1", "k", 20, 300, List.of());
        Room.Member b = firstBot(r);
        b.police = true;
        ready(k, b);
        k.x = 1200; k.y = -1200; b.x = -1200; b.y = 1200;
        r.skillHit(k, b, "fireball", 1); // 체력 방식 꺼짐: 맞히기만
        assertThat(k.wanted).isEqualTo(2);
        // 경찰 봇을 죽이면 최소 ★3, 다시 나온 봇은 시민이다
        r.setHpTuning(Room.HpTuning.on());
        k.wanted = 0;
        b.hp = 0.01;
        r.skillHit(k, b, "fireball", 1);
        assertThat(b.dead).isTrue();
        assertThat(k.wanted).isGreaterThanOrEqualTo(3);
        k.wanted = 0;
        ticks(r, 40);
        Room.Member again = bots(r).getFirst();
        assertThat(again).isNotSameAs(b);
        assertThat(again.police).isFalse();
        assertThat(again.cityPoliceEndedAt).isGreaterThan(Double.NEGATIVE_INFINITY);
    }

    @Test
    void offRoomHasNoBotPolice() {
        CityTest.Out out = new CityTest.Out();
        Room r = room(out, RoomTest.withBots(6), Room.CityTuning.DEFAULT);
        r.join(1, "s1", "h", 20, 300, List.of()).protectUntil = 1e9;
        ticks(r, 20 * 20);
        assertThat(bots(r)).isNotEmpty();
        assertThat(r.members()).noneMatch(m -> m.police);
        assertThat(out.texts).noneMatch(m -> String.valueOf(m.get("type")).startsWith("city"));
    }
}
