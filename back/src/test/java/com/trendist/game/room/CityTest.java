package com.trendist.game.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** 트렌드 시티: 직업·구역·수배·해제·붙잡기·체포·감옥(방 수준). 꺼져 있으면 예전과 같다. */
class CityTest {
    /** 받는 사람별 메시지와 체포 보상 요청을 함께 기록한다 */
    static class Out extends RoomTest.Out {
        final Map<Long, List<Map<String, Object>>> to = new HashMap<>();
        final List<Object[]> arrested = new ArrayList<>(); // {경찰 플레이어, 수배자 플레이어, 별 수}
        @Override public void sendText(Room.Member m, Map<String, Object> message) {
            super.sendText(m, message);
            if (!m.bot) to.computeIfAbsent(m.playerId, k -> new ArrayList<>()).add(message);
        }
        @Override public void cityArrested(Room room, Room.Member police, Room.Member wanted, int stars) {
            arrested.add(new Object[]{police.playerId, wanted.playerId, stars});
        }
        List<Map<String, Object>> of(long playerId, String type) {
            return to.getOrDefault(playerId, List.of()).stream().filter(m -> type.equals(m.get("type"))).toList();
        }
    }

    private static Room.CityTuning ratio(double policeRatio) {
        return new Room.CityTuning(true, policeRatio, 10, 2.4, 1.5, 30, 10, 0.5, 180, 20, 1);
    }

    private static Room cityRoom(Out out, Room.CityTuning tuning) {
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(tuning);
        return r;
    }

    private static Room cityRoom(Out out) { return cityRoom(out, Room.CityTuning.on()); }

    private static String district(Room r, Room.Member m) { return City.district(m.x, m.y, r.half()); }

    /** 리스폰: 몬스터에게 죽고(구경 목록으로) 같은 계정으로 다시 들어온다 */
    private static Room.Member respawn(Room r, Room.Member m, int level) {
        r.monsterKill(m, "보스");
        return r.join(m.playerId, "s" + m.playerId, m.nickname, level, m.score, List.of());
    }

    private static void ready(Room.Member... ms) { for (Room.Member m : ms) { m.protectUntil = 0; m.kbTime = 0; m.vx = 0; m.vy = 0; } }

    private static boolean inJail(Room r, Room.Member m) {
        double half = r.half();
        return Math.abs(m.x - City.JAIL_CX * half) <= City.JAIL_H * half + 1e-6 && Math.abs(m.y - City.JAIL_CY * half) <= City.JAIL_H * half + 1e-6;
    }

    @Test
    void offMeansNoCityFieldsNoMessagesAndCenterSpawn() {
        // 꺼짐(기본): 명단에 role·wanted·jailed가 없고, city 메시지가 하나도 없으며, 가운데 세이프존에서 보호 없이 시작한다
        Out out = new Out();
        Room r = new Room(1, RoomTest.T, out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        r.join(2, "s2", "b", 20, 0, List.of());
        for (int i = 0; i < 40; i++) r.tick();
        assertThat(out.texts).noneMatch(m -> String.valueOf(m.get("type")).startsWith("city"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> players = (List<Map<String, Object>>) out.texts.stream().filter(m -> "roster".equals(m.get("type"))).findFirst().orElseThrow().get("players");
        assertThat(players).allMatch(e -> !e.containsKey("role") && !e.containsKey("wanted") && !e.containsKey("jailed"));
        assertThat(Math.abs(a.x)).isLessThanOrEqualTo(r.centerZoneSize() / 2);
        assertThat(Math.abs(a.y)).isLessThanOrEqualTo(r.centerZoneSize() / 2);
        assertThat(a.protectUntil).isZero();
        Room.Member back = respawn(r, a, 20);
        assertThat(back.police).isFalse();
        assertThat(out.of(1, "cityRole")).isEmpty();
    }

    @Test
    void firstJoinIsCitizenInTheCenterSafeZoneWithProtection() {
        Out out = new Out();
        Room r = cityRoom(out, ratio(1.0)); // 경찰 비율이 100%여도 첫 입장은 시민이다
        Room.Member a = r.join(1, "s1", "a", 50, 0, List.of());
        assertThat(a.police).isFalse();
        assertThat(district(r, a)).isEqualTo("plaza");
        assertThat(a.protectUntil).isGreaterThan(r.clock());
        assertThat(out.of(1, "city")).hasSize(1).allMatch(m -> Boolean.TRUE.equals(m.get("on")));
        assertThat(out.of(1, "cityMe")).isNotEmpty();
        assertThat(out.of(1, "cityRole")).isEmpty();
        assertThat(out.texts).anyMatch(m -> "invincibility".equals(m.get("type")) && m.get("e").equals(a.entityNo));
        r.tick();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> upsert = (List<Map<String, Object>>) out.texts.stream().filter(m -> "rosterDelta".equals(m.get("type")) || "roster".equals(m.get("type")))
                .reduce((x, y) -> y).map(m -> m.containsKey("players") ? m.get("players") : m.get("upsert")).orElseThrow();
        assertThat(upsert).anyMatch(e -> "citizen".equals(e.get("role")) && Integer.valueOf(0).equals(e.get("wanted")) && Boolean.FALSE.equals(e.get("jailed")));
    }

    @Test
    void respawnDrawsTheRoleWithForcedCitizenUnderTheMinLevel() {
        Out out = new Out();
        Room r = cityRoom(out, ratio(1.0));
        Room.Member a = r.join(1, "s1", "a", 10, 0, List.of());
        Room.Member back = respawn(r, a, 10);
        assertThat(back.police).isTrue();
        assertThat(district(r, back)).isEqualTo("plaza");
        assertThat(back.x).isGreaterThan(City.JAIL_CX * r.half() + City.JAIL_H * r.half()); // 감옥 오른쪽
        assertThat(out.of(1, "cityRole")).last().satisfies(m -> {
            assertThat(m.get("role")).isEqualTo("police");
            assertThat(m.get("forced")).isEqualTo(false);
            assertThat(m.get("ms")).isEqualTo(2400L);
        });
        // 레벨 9는 추첨 없이 시민(forced)
        Room.Member low = r.join(2, "s2", "b", 9, 0, List.of());
        Room.Member lowBack = respawn(r, low, 9);
        assertThat(lowBack.police).isFalse();
        assertThat(district(r, lowBack)).isEqualTo("plaza");
        assertThat(out.of(2, "cityRole")).last().satisfies(m -> assertThat(m.get("forced")).isEqualTo(true));
        // 새로고침(이어받기)은 직업을 유지하고 연출을 다시 보내지 않는다
        int roles = out.of(1, "cityRole").size();
        Room.Member again = r.join(1, "s1b", "a", 10, 0, List.of());
        assertThat(again).isSameAs(back);
        assertThat(again.police).isTrue();
        assertThat(out.of(1, "cityRole")).hasSize(roles);
        // 비율 0이면 경찰이 나오지 않는다
        r.setCityTuning(ratio(0));
        Room.Member c = r.join(3, "s3", "c", 30, 0, List.of());
        for (int i = 0; i < 20; i++) { c = respawn(r, c, 30); assertThat(c.police).isFalse(); }
    }

    @Test
    void policeShareConvergesToTheTarget() {
        // 사람 10명이 리스폰을 되풀이하면 경찰 비율이 목표(20%)에 가까워진다
        Out out = new Out();
        Room r = cityRoom(out, ratio(0.2));
        List<Room.Member> ms = new ArrayList<>();
        for (int i = 1; i <= 10; i++) ms.add(r.join(i, "s" + i, "p" + i, 20, 0, List.of()));
        double sum = 0;
        int rounds = 2000;
        java.util.Random pick = new java.util.Random(7);
        for (int k = 0; k < rounds; k++) {
            int i = pick.nextInt(ms.size());
            ms.set(i, respawn(r, ms.get(i), 20));
            sum += ms.stream().filter(m -> m.police).count() / 10.0;
        }
        assertThat(sum / rounds).isBetween(0.14, 0.26);
    }

    @Test
    void fightingACitizenIsWantedOnlyWhenPoliceSeeIt() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member a = r.join(1, "s1", "a", 20, 50, List.of(100L));
        Room.Member b = r.join(2, "s2", "b", 20, 0, List.of(200L));
        Room.Member p = r.join(3, "s3", "p", 20, 0, List.of());
        p.police = true;
        r.setView(p, 300, 300);
        ready(a, b, p);
        p.x = -1200; p.y = -1200; // 화면 밖
        a.x = 800; a.y = 0; b.x = 810; b.y = 0;
        r.tick();
        assertThat(b.protectUntil).isGreaterThan(r.clock()); // 몸싸움은 있었다(진 쪽이 잃은 뒤 무적)
        assertThat(a.wanted).isZero();
        // 경찰 화면 안에서 다시 이기면 ★1
        ready(a, b);
        p.x = 600; p.y = 200;
        a.x = 800; a.y = 0; b.x = 810; b.y = 0;
        r.tick();
        assertThat(a.wanted).isEqualTo(1);
        assertThat(b.wanted).isZero();
        // ★1은 명단에 공개하지 않는다(경찰 미니맵에만)
        assertThat(out.texts).filteredOn(m -> "rosterDelta".equals(m.get("type"))).noneMatch(m -> ((List<?>) m.get("upsert")).stream()
                .anyMatch(e -> ((Map<?, ?>) e).get("e").equals(a.entityNo) && Integer.valueOf(1).equals(((Map<?, ?>) e).get("wanted"))));
        for (int i = 0; i < 20; i++) r.tick();
        assertThat(out.of(3, "cityWanted")).last().satisfies(m -> assertThat((List<?>) m.get("list")).hasSize(1));
        assertThat(out.of(2, "cityWanted")).isEmpty(); // 시민에게는 ★4부터
    }

    @Test
    void hittingPoliceIsAtLeastTwoStarsWithoutAWitnessAndCapsAtFive() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member a = r.join(1, "s1", "a", 20, 50, List.of(100L));
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of(200L));
        Room.Member far = r.join(3, "s3", "far", 20, 0, List.of());
        p.police = true;
        r.setView(p, 300, 300);
        ready(a, p, far);
        far.x = -1200; far.y = -1200;
        a.x = 800; a.y = 0; p.x = 810; p.y = 0;
        r.tick();
        assertThat(a.wanted).isZero();   // 몸으로 부딪혀서는 경찰을 때린 것이 아니다(경찰이 낀 충돌은 통과)
        assertThat(out.losses).isEmpty(); // 경찰과 무수배 시민의 몸싸움은 없다
        r.skillHit(a, p, "fireball", 1);  // 공격 스킬 명중: 목격과 관계없이 최소 ★2
        assertThat(a.wanted).isEqualTo(2);
        // 멀리 있는 경찰(목격 없음)을 때려도 ★+1, 최대 ★5
        far.police = true;
        r.setView(far, 300, 300);
        for (int i = 0; i < 5; i++) r.city().onAssault(a, far);
        assertThat(a.wanted).isEqualTo(5);
        // 봇과 경찰은 수배되지 않는다
        r.city().onAssault(p, a);
        assertThat(p.wanted).isZero();
    }

    @Test
    void botsGetStarsOnlyForHittingOtherBots() {
        Out out = new Out();
        Room r = new Room(1, RoomTest.withBots(10), out);
        r.setZoneTuning(RoomTest.NO_RANDOM_ZONES);
        r.setCityTuning(Room.CityTuning.on());
        Room.Member h = r.join(1, "s1", "h", 20, 300, List.of());
        for (int i = 0; i < 20 * 12; i++) r.tick();
        Room.Member p = r.join(2, "s2", "p", 20, 300, List.of());
        List<Room.Member> bots = r.members().stream().filter(m -> m.bot && !m.cityPatrol).toList();
        assertThat(bots).hasSizeGreaterThanOrEqualTo(2);
        Room.Member b1 = bots.get(0), b2 = bots.get(1);
        b1.police = false; b2.police = false; b1.wanted = 0;
        p.police = true;
        r.setView(p, 300, 300);
        p.x = 600; p.y = 200; b1.x = 800; b1.y = 0; h.x = 900; h.y = 0; b2.x = 900; b2.y = 50;
        r.city().onAssault(b1, h);
        assertThat(b1.wanted).isZero();     // 봇이 사람을 때려서는 수배되지 않는다
        r.city().onAssault(b1, b2);
        assertThat(b1.wanted).isEqualTo(1); // 경찰이 보는 앞에서 봇끼리 싸우면 ★1
        r.city().onKill(b1, b2);
        assertThat(b1.wanted).isEqualTo(2);
    }

    @Test
    void killsRaiseStars() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        Room.Member c = r.join(2, "s2", "c", 20, 0, List.of());
        Room.Member p = r.join(3, "s3", "p", 20, 0, List.of());
        p.police = true;
        r.setView(p, 300, 300);
        p.x = -1200; p.y = -1200; a.x = 800; a.y = 0; c.x = 900; c.y = 0;
        r.city().onKill(a, c);
        assertThat(a.wanted).isZero(); // 목격 없는 시민 처치
        p.x = 700; p.y = 0;
        r.city().onKill(a, c);
        assertThat(a.wanted).isEqualTo(2); // 목격된 시민 처치: 최소 ★2
        r.city().onKill(a, p);
        assertThat(a.wanted).isEqualTo(4); // 경찰 처치: +2(최소 ★3)
    }

    @Test
    void wantedClearsAfterHidingStarsTimesTenSecondsAndFasterInTheAlley() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member a = r.join(1, "s1", "a", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        r.setView(p, 300, 300);
        ready(a, p);
        a.x = 800; a.y = -100; p.x = -1200; p.y = -1200;
        a.wanted = 2;
        r.tick();
        assertThat(a.cityBlink).isTrue();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> {
            assertThat(m.get("blink")).isEqualTo(true);
            assertThat((Long) m.get("clearMs")).isBetween(19_000L, 20_000L);
        });
        for (int i = 0; i < 20 * 15; i++) r.tick();
        assertThat(a.wanted).isEqualTo(2);
        // 경찰 화면에 다시 들어오면 깜빡임이 멈추고 시간이 처음으로
        p.x = 700; p.y = -100;
        r.setView(p, 300, 300);
        r.tick();
        assertThat(a.cityBlink).isFalse();
        p.x = -1200; p.y = -1200;
        for (int i = 0; i < 20 * 15; i++) r.tick();
        assertThat(a.wanted).isEqualTo(2); // 리셋됐으므로 15초로는 안 풀린다
        for (int i = 0; i < 20 * 6; i++) r.tick();
        assertThat(a.wanted).isZero();
        // 뒷골목은 절반 시간(★2 → 10초)
        a.x = 1000; a.y = 1000;
        a.wanted = 2;
        r.tick();
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat(m.get("alley")).isEqualTo(true));
        for (int i = 0; i < 20 * 9; i++) r.tick();
        assertThat(a.wanted).isEqualTo(2);
        for (int i = 0; i < 20 * 2; i++) r.tick();
        assertThat(a.wanted).isZero();
    }

    @Test
    void policePassesThroughAnUnwantedCitizenAndPoliceSkillsTakeNoKeywords() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member p = r.join(1, "s1", "p", 20, 50, List.of(100L));
        Room.Member c = r.join(2, "s2", "c", 20, 0, List.of(200L));
        p.police = true;
        ready(p, c);
        p.x = 800; p.y = 0; c.x = 810; c.y = 0;
        r.tick();
        assertThat(out.losses).isEmpty();
        assertThat(c.kbTime).isZero(); // 경찰이 낀 충돌은 통과한다(튕김·밀림 없음)
        assertThat(p.kbTime).isZero();
        assertThat(c.x).isEqualTo(810);
        assertThat(p.combo).isZero();
        assertThat(c.combo).isZero();
        assertThat(c.wanted).isZero();
        assertThat(r.skillHit(p, c, "fireball", 1)).isFalse();
        assertThat(out.losses).isEmpty();
        assertThat(c.wanted).isZero();
    }

    @Test
    void policeHoldingAWantedCitizenForOnePointFiveSecondsArrests() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of(100L));
        Room.Member p = r.join(2, "s2", "p", 20, 50, List.of(200L));
        Room.Member v = r.join(3, "s3", "v", 20, 0, List.of());
        p.police = true;
        ready(w, p, v);
        v.x = -1200; v.y = 1200;
        w.wanted = 3;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 29; i++) {
            r.tick();
            assertThat(w.kbTime).isZero(); // 붙잡기: 튕기지 않는다
            assertThat(p.kbTime).isZero();
        }
        assertThat(w.jailed).isFalse();
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "start".equals(m.get("state")));
        r.tick(); r.tick();
        assertThat(w.jailed).isTrue();
        assertThat(w.wanted).isZero();
        assertThat(inJail(r, w)).isTrue();
        assertThat(out.losses).isEmpty();
        assertThat(out.arrested).hasSize(1);
        assertThat(out.arrested.get(0)[0]).isEqualTo(2L);
        assertThat(out.arrested.get(0)[2]).isEqualTo(3);
        assertThat(out.texts).anyMatch(m -> "feed".equals(m.get("type")) && "arrest".equals(m.get("kind")));

        // 감옥: 맞힐 수 없고, 칸 밖으로 못 나가며, 스킬을 못 쓴다
        assertThat(r.targetable(p, w)).isFalse();
        r.setTarget(w, 1400, 1400);
        for (int i = 0; i < 60; i++) r.tick();
        assertThat(inJail(r, w)).isTrue();
        r.skill(w, "repel", 0, 0);
        assertThat(out.of(1, "skillFail")).anyMatch(m -> "jailed".equals(m.get("reason")));
        // 다른 원과도 부딪히지 않는다
        v.x = w.x + 5; v.y = w.y;
        ready(v);
        double vx = v.x;
        r.tick();
        assertThat(v.kbTime).isZero();
        assertThat(v.x).isEqualTo(vx);
        // 180초 뒤 경찰서 앞에서 시민으로 출소하고 보호를 받는다
        v.x = -1200; v.y = 1200;
        int ticks = 0;
        while (w.jailed && ticks < 20 * 200) { r.tick(); ticks++; }
        assertThat(ticks).isBetween(20 * 170, 20 * 180); // 체포 때부터 180초(이미 약 3초가 지났다)
        assertThat(w.jailed).isFalse();
        assertThat(w.police).isFalse();
        assertThat(district(r, w)).isEqualTo("police");
        assertThat(inJail(r, w)).isFalse();
        assertThat(w.protectUntil).isGreaterThan(r.clock());
    }

    @Test
    void separatingBeforeOnePointFiveSecondsCancels() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 28; i++) r.tick(); // 1.4초
        p.x = 200; p.y = -1000;
        for (int i = 0; i < 10; i++) r.tick();
        assertThat(w.jailed).isFalse();
        assertThat(out.texts).anyMatch(m -> "cityArrest".equals(m.get("type")) && "cancel".equals(m.get("state")));
        // 다시 붙으면 처음부터 센다
        p.x = 810; p.y = 0; w.x = 800; w.y = 0;
        for (int i = 0; i < 20; i++) r.tick();
        assertThat(w.jailed).isFalse();
        for (int i = 0; i < 12; i++) r.tick();
        assertThat(w.jailed).isTrue();
    }

    @Test
    void jailTimeSurvivesLeavingAndRejoining() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 32; i++) r.tick();
        assertThat(w.jailed).isTrue();
        Double until = r.city().jailUntilOf(1);
        for (int i = 0; i < 20 * 30; i++) r.tick();
        r.leave(w);
        for (int i = 0; i < 20 * 5; i++) r.tick();
        Room.Member back = r.join(1, "s1b", "w", 20, 0, List.of());
        assertThat(back).isNotSameAs(w);
        assertThat(back.jailed).isTrue();
        assertThat(inJail(r, back)).isTrue();
        assertThat(back.protectUntil).isLessThanOrEqualTo(r.clock()); // 감옥 복귀에는 보호·연출이 없다
        assertThat(r.city().jailUntilOf(1)).isEqualTo(until);
        assertThat(out.of(1, "cityMe")).last().satisfies(m -> assertThat((Long) m.get("jailMs")).isBetween(140_000L, 146_000L));
    }

    @Test
    void dyingWhileWantedClearsTheStars() {
        Out out = new Out();
        Room r = cityRoom(out);
        r.setHpTuning(Room.HpTuning.on());
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member k = r.join(2, "s2", "k", 20, 50, List.of());
        ready(w, k);
        w.wanted = 3;
        w.hp = 0.01;
        r.skillHit(k, w, "fireball", 1); // 체력 0 → die
        assertThat(w.dead).isTrue();
        assertThat(w.wanted).isZero();
        // 몬스터에게 죽어도 같다
        Room.Member x = r.join(3, "s3", "x", 20, 0, List.of());
        x.wanted = 2;
        r.monsterKill(x, "보스");
        assertThat(x.wanted).isZero();
    }

    @Test
    void turningOffRestoresEveryoneAndTellsTheRoom() {
        Out out = new Out();
        Room r = cityRoom(out);
        Room.Member w = r.join(1, "s1", "w", 20, 0, List.of());
        Room.Member p = r.join(2, "s2", "p", 20, 0, List.of());
        p.police = true;
        ready(w, p);
        w.wanted = 1;
        w.x = 800; w.y = 0; p.x = 810; p.y = 0;
        for (int i = 0; i < 32; i++) r.tick();
        assertThat(w.jailed).isTrue();
        r.setCityTuning(Room.CityTuning.DEFAULT);
        r.tick();
        assertThat(w.jailed).isFalse();
        assertThat(p.police).isFalse();
        assertThat(inJail(r, w)).isFalse();
        assertThat(r.city().jailUntilOf(1)).isNull();
        assertThat(out.of(1, "city")).last().satisfies(m -> assertThat(m.get("on")).isEqualTo(false));
        assertThat(r.targetable(p, w)).isTrue();
    }
}
