package com.trendist.player.repository;

import com.trendist.player.entity.Player;
import com.trendist.player.memory.PlayerLocks;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;

class PlayerRepositoryCustomImpl implements PlayerRepositoryCustom {
    @PersistenceContext private EntityManager em;
    @Autowired private PlayerLocks locks;
    @Autowired private org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Override
    public Optional<Player> findByIdForUpdate(Long id) {
        locks.lockForTransaction(id);
        return Optional.ofNullable(em.find(Player.class, id));
    }

    @Override
    public int touchSeen(java.util.Collection<Long> ids, java.time.Instant now) {
        if (ids.isEmpty()) return 0;
        java.time.LocalDateTime at = java.time.LocalDateTime.ofInstant(now, java.time.ZoneOffset.UTC); // UTC 벽시계 값(hibernate.jdbc.time_zone=UTC, KeywordCounterSync와 같게)
        List<Object[]> args = new java.util.ArrayList<>(ids.size());
        for (Long id : ids) args.add(new Object[]{at, id});
        jdbc.batchUpdate("update players set last_seen_at = ? where id = ?", args); // rewriteBatchedStatements면 줄마다 개수를 돌려주지 않는다
        var cache = em.getEntityManagerFactory().getCache();
        for (Long id : ids) cache.evict(Player.class, id);
        return ids.size();
    }
}
