package com.trendist.player.memory;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 메모리의 플레이어 수치({@link PlayerCounters})를 항상 켜고 DB와 맞춘다: 바뀐 플레이어만 1분마다, 정상 종료할 때 한 번 더 저장한다.
 * 같은 UPDATE 문장 하나를 여러 줄 값으로 묶어 보낸다(JDBC batch). 실패하면 바뀐 표시를 되돌려 다음에 다시 시도한다.
 */
@Component
@RequiredArgsConstructor
public class PlayerCounterSync {
    private static final Logger log = LoggerFactory.getLogger(PlayerCounterSync.class);
    private static final int CHUNK = 200;
    private static final String SQL = "update players set exp = ?, current_score = ?, hold_count = ?, add_count = ?, active_days = ?, steal_count = ?,"
            + " bot_win_count = ?, orb_count = ?, lose_count = ?, kill_count = ?, death_count = ?, tie_count = ?, boss_kill_count = ?, max_combo = ?,"
            + " flame_out_count = ?, search_count = ?, level_id = ?, last_played_at = ?, updated_at = ? where id = ?";

    private final JdbcTemplate jdbc;

    /** 이 저장소를 쓰는 애플리케이션 컨텍스트 수(운영은 1. 자동 테스트는 컨텍스트 여러 개가 한 JVM·한 DB를 같이 쓰므로 마지막 컨텍스트가 닫힐 때만 비운다) */
    private static final java.util.concurrent.atomic.AtomicInteger USERS = new java.util.concurrent.atomic.AtomicInteger();

    @PostConstruct
    void enable() {
        synchronized (PlayerCounters.class) {
            if (PlayerCounters.INSTANCE == null) PlayerCounters.INSTANCE = new PlayerCounters();
            USERS.incrementAndGet();
        }
        log.info("memory player counters: enabled (DB sync every 60s and on shutdown)");
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 60_000)
    public void flush() {
        PlayerCounters c = PlayerCounters.INSTANCE;
        if (c == null) return;
        List<PlayerCounters.Row> dirty = c.drainDirty();
        if (dirty.isEmpty()) return;
        List<Long> failed = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC); // Hibernate와 같게 UTC 벽시계 값으로 쓴다(hibernate.jdbc.time_zone=UTC)
        for (int i = 0; i < dirty.size(); i += CHUNK) {
            List<PlayerCounters.Row> part = dirty.subList(i, Math.min(dirty.size(), i + CHUNK));
            try {
                List<Object[]> args = new ArrayList<>(part.size());
                for (PlayerCounters.Row r : part) {
                    long[] v = r.values();
                    args.add(new Object[]{v[PlayerCounters.EXP], v[PlayerCounters.SCORE], v[PlayerCounters.HOLD], v[PlayerCounters.ADD],
                            v[PlayerCounters.ACTIVE_DAYS], v[PlayerCounters.STEAL], v[PlayerCounters.BOT_WIN], v[PlayerCounters.ORB], v[PlayerCounters.LOSE],
                            v[PlayerCounters.KILL], v[PlayerCounters.DEATH], v[PlayerCounters.TIE], v[PlayerCounters.BOSS_KILL], v[PlayerCounters.MAX_COMBO],
                            v[PlayerCounters.FLAME_OUT], v[PlayerCounters.SEARCH], r.levelId(),
                            r.lastPlayedAt() == null ? null : LocalDateTime.ofInstant(r.lastPlayedAt(), ZoneOffset.UTC),
                            now, r.playerId()});
                }
                jdbc.batchUpdate(SQL, args);
            } catch (RuntimeException e) {
                log.warn("memory player counters: sync of {} players failed; will retry", part.size(), e);
                for (PlayerCounters.Row r : part) failed.add(r.playerId());
            }
        }
        if (!failed.isEmpty()) c.markDirty(failed);
        else log.debug("memory player counters: synced {} changed players to DB", dirty.size());
    }

    @PreDestroy
    void flushOnShutdown() {
        log.info("memory player counters: shutdown flush");
        flush();
        synchronized (PlayerCounters.class) {
            if (USERS.decrementAndGet() <= 0) PlayerCounters.INSTANCE = null;
        }
    }
}
