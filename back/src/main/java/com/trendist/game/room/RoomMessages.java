package com.trendist.game.room;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 방이 보내는 짧은 메시지(4.2~4.36)를 만드는 한 곳. 클라이언트 `game/protocol.ts`의 ServerMessage와 필드 이름·타입이 짝이다:
 * 여기서 이름을 바꾸면 그 파일도 같이 바꾼다. 스킬 메시지는 SkillFx, 키워드 잃기 알림은 LossMessages가 만든다.
 * 필드가 많은 메시지(콤보·체력·보스·쿨타임·장착 등)는 그 값을 아는 메서드가 직접 만든다(같은 패키지 안에서 한 군데씩이다).
 */
final class RoomMessages {
    private RoomMessages() {}

    /** 들어올 때 보여 줄 최근 채팅 */
    static Map<String, Object> chatHistory(List<Map<String, Object>> messages) { return Map.of("type", "chatHistory", "messages", List.copyOf(messages)); }
    static Map<String, Object> chat(long id, int e, String nickname, String text, long at) {
        return Map.of("type", "chat", "id", id, "e", e, "nickname", nickname, "text", text, "at", at);
    }
    static Map<String, Object> emote(int e, String code) { return Map.of("type", "emote", "e", e, "code", code); }

    /** 내가 상대(target)를 쓰러뜨렸다(4.31) */
    static Map<String, Object> kill(String target) { return Map.of("type", "kill", "target", target); }
    /** 레벨업 빛기둥(4.30) */
    /** 킬 피드(방 전체): kind는 steal(키워드를 빼앗음)·kill(죽임). 키워드 이름은 싣지 않는다(3.3 비노출) */
    static Map<String, Object> feed(String kind, String by, int byE, String target, int tE) {
        return Map.of("type", "feed", "kind", kind, "by", by, "byE", byE, "target", target, "tE", tE);
    }

    static Map<String, Object> levelFx(int e, int level) { return Map.of("type", "levelFx", "e", e, "level", level); }

    /** 무적 보호막과 카운트다운(4.3): 원 e에 ms 동안 */
    static Map<String, Object> invincibility(int e, long ms) { return Map.of("type", "invincibility", "e", e, "ms", ms); }
    /** 튕김(4.3): 본인 예측이 같이 밀려나게 */
    static Map<String, Object> knock(double dx, double dy, long ms) { return Map.of("type", "knock", "dx", dx, "dy", dy, "ms", ms); }

    /** 체력 피해(4.36): 원 e가 by(보스면 -1)에게 dmg%를 잃어 pct%가 남았다 */
    static Map<String, Object> hpHit(int e, int by, double dmg, int pct) { return Map.of("type", "hpHit", "e", e, "by", by, "dmg", dmg, "pct", pct); }
    /** 모두의 체력([원 번호, %] 목록, hp_public일 때) */
    static Map<String, Object> hps(List<?> list) { return Map.of("type", "hps", "list", list); }

    /** ? 구슬(prize면 ! 구슬)이 생겼다(4.20) */
    static Map<String, Object> orbSpawn(int id, double x, double y, boolean prize) {
        return prize ? Map.of("type", "orbSpawn", "id", id, "x", x, "y", y, "prize", true) : Map.of("type", "orbSpawn", "id", id, "x", x, "y", y);
    }
    /** 구슬을 원 e가 먹었다(e가 0이면 영역 밖으로 사라졌다) */
    static Map<String, Object> orbEaten(int id, int e) { return Map.of("type", "orbEaten", "id", id, "e", e); }
    /** 입장 때 구슬 전체 */
    static Map<String, Object> orbs(List<?> list) { return Map.of("type", "orbs", "orbs", list); }
    /** 세이프존(4.22): 가운데 존 한 변과 무작위 존 목록 */
    static Map<String, Object> safeZones(double center, List<?> zones) { return Map.of("type", "safeZones", "center", center, "zones", zones); }

    /** 대시 시작(4.27): 본인에게 지속·쿨타임·배수, 모두에게 강조 효과 */
    static Map<String, Object> dash(long ms, long cooldownMs, double mult) { return Map.of("type", "dash", "ms", ms, "cooldownMs", cooldownMs, "mult", mult); }
    static Map<String, Object> dashFx(int e, long ms) { return Map.of("type", "dashFx", "e", e, "ms", ms); }

    /** 방의 명단(이름표·꾸미기)과 불꽃 기준 콤보 */
    static Map<String, Object> roster(List<?> players, int flameAt) { return Map.of("type", "roster", "players", players, "flameAt", flameAt); }
    /** 이름표 변경분(4.25 불꽃 기준 포함): upsert는 새로 들어왔거나 바뀐 항목, remove는 나간 엔티티 번호 */
    static Map<String, Object> rosterDelta(List<?> upsert, List<Integer> remove, int flameAt) { return Map.of("type", "rosterDelta", "upsert", upsert, "remove", remove, "flameAt", flameAt); }

    // ---- 트렌드 시티(City). 클라이언트 protocol.ts의 city·cityMe·cityRole·cityWanted·cityArrest·cityPatrol·cityBounty와 짝이다

    /** 구역 레이아웃 켜짐(grid: 북→남 행, 서→동 열의 구역 코드, jail: half에 대한 비율 [cx, cy, h]) / 꺼짐(on:false만) */
    /** walls: 건물 [종류, x0, y0, x1, y1](활동 영역 절반 비율, 벽을 안 쓰면 빈 목록), rules: 구역 효과 수치(화면 안내용) */
    static Map<String, Object> cityLayout(boolean on, List<List<String>> grid, List<Double> jail, List<List<Object>> walls, Map<String, Object> rules) {
        return on ? Map.of("type", "city", "on", true, "grid", grid, "jail", jail, "walls", walls, "rules", rules) : Map.of("type", "city", "on", false);
    }
    /**
     * 내 상태(본인에게만): 직업, 진짜 별 수, 해제 카운트다운 중인지와 남은 ms, 뒷골목인지, 감옥 남은 ms,
     * 남은 근무 ms(경찰: 0 이상, 0이면 체포를 마무리하느라 교대를 미루는 중 / 경찰인데 교대가 꺼짐: -1 / 시민: 0)
     */
    static Map<String, Object> cityMe(String role, int wanted, boolean blink, long clearMs, boolean alley, long jailMs, long shiftMs, boolean seen) {
        Map<String, Object> m = new HashMap<>();
        m.put("seen", seen); // 수배 없는 시민이 경찰 화면 안(건물에 가리지 않음)에 있다
        m.put("type", "cityMe"); m.put("role", role); m.put("wanted", wanted); m.put("blink", blink);
        m.put("clearMs", clearMs); m.put("alley", alley); m.put("jailMs", jailMs); m.put("shiftMs", shiftMs);
        return m;
    }
    /**
     * 직업이 정해졌다(본인에게만). reason: respawn(리스폰 추첨) · shift(근무가 끝나 시민) · call(호출로 경찰). forced면 레벨이 모자라 추첨 없이 시민,
     * down이면 경찰로 쓰러져 추첨 없이 시민으로 돌아왔다. ms는 연출 길이
     */
    static Map<String, Object> cityRole(String role, boolean forced, long ms, String reason, boolean down) {
        return Map.of("type", "cityRole", "role", role, "forced", forced, "ms", ms, "reason", reason, "down", down);
    }
    /** 수배자 위치 [[e, x, y, stars, bounty], ...] */
    static Map<String, Object> cityWanted(List<?> list) { return Map.of("type", "cityWanted", "list", list); }
    /** 체포 진행(방 전체): state는 start·cancel·done, ms는 start에서만 의미가 있다 */
    static Map<String, Object> cityArrest(int e, int by, String state, long ms) { return Map.of("type", "cityArrest", "e", e, "by", by, "state", state, "ms", ms); }
    /** 나를 쫓는 순찰 봇 수(본인에게만, 바뀔 때마다. 0이면 순찰이 끝났다) */
    static Map<String, Object> cityPatrol(int n) { return Map.of("type", "cityPatrol", "n", n); }
    /** 현상금(방 전체): 수배자가 ★4에 이르렀거나 ★5로 올랐다. bounty = 별 수 × 별 하나당 🔥 키워드 수 */
    static Map<String, Object> cityBounty(int e, String nickname, int stars, int bounty) {
        return Map.of("type", "cityBounty", "e", e, "nickname", nickname == null ? "" : nickname, "stars", stars, "bounty", bounty);
    }

    /** 트렌드 시티 구역 이벤트 시작(또는 늦게 들어온 사람에게 지금 상태): kind truck·sale·live, 전체 길이·남은 시간(ms), 수송차 길(활동 영역 절반 비율)과 반지름 */
    static Map<String, Object> cityEvent(String kind, long totalMs, long leftMs, List<List<Double>> path, double truckR) {
        Map<String, Object> m = new HashMap<>();
        m.put("type", "cityEvent"); m.put("kind", kind); m.put("total", totalMs); m.put("left", leftMs);
        if (path != null) { m.put("path", path); m.put("r", truckR); }
        return m;
    }

    /** 구역 섞기: inMs 뒤에 섞인다(0이면 지금 섞였다, 새 레이아웃은 city로 따로 온다) */
    static Map<String, Object> cityShuffle(long inMs) {
        return Map.of("type", "cityShuffle", "in", inMs);
    }

    /** 이벤트 끝: 수송차를 털어서 끝났으면 턴 사람(이름·번호·지금 별 수) */
    static Map<String, Object> cityEventEnd(String kind, String by, int e, int stars) {
        Map<String, Object> m = new HashMap<>();
        m.put("type", "cityEvent"); m.put("kind", null); m.put("ended", kind);
        if (by != null) { m.put("by", by); m.put("e", e); m.put("stars", stars); }
        return m;
    }
}
