package com.trendist.common.support;

import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;

/**
 * 같은 종류의 경고가 몰릴 때 로그가 넘치지 않게 한다: 종류(key)마다 1분에 한 번만 찍고, 그 사이 건너뛴 수를 다음에 함께 알린다.
 * 429·401처럼 공격이나 오작동에서 한꺼번에 쏟아지는 거절을 "처음 건 + 지난 1분 N건"으로 요약하려는 것이다.
 */
public final class SampledLog {
    private SampledLog() {}

    private static final long WINDOW_MS = 60_000;
    private static final ConcurrentHashMap<String, long[]> STATE = new ConcurrentHashMap<>(); // key → {창 시작, 건너뛴 수}

    /** 찍어야 하면 건너뛴 수를 덧붙여 warn으로 찍고 true. */
    public static boolean warn(Logger log, String key, String message) {
        return warn(log, key, message, System.currentTimeMillis());
    }

    static boolean warn(Logger log, String key, String message, long nowMs) {
        long skipped;
        synchronized (STATE) {
            long[] st = STATE.get(key);
            if (st != null && nowMs - st[0] < WINDOW_MS) { st[1]++; return false; }
            skipped = st == null ? 0 : st[1];
            STATE.put(key, new long[] {nowMs, 0});
            if (STATE.size() > 2000) STATE.entrySet().removeIf(e -> nowMs - e.getValue()[0] >= WINDOW_MS); // 키가 무한히 늘지 않게
        }
        log.warn(skipped > 0 ? message + " (지난 1분 같은 종류 " + skipped + "건 생략)" : message);
        return true;
    }
}
