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

    @Override
    public int addCommentScore(Long id, int delta) {
        em.flush(); // 이 트랜잭션에서 고친 것을 먼저 보낸다(예전 @Modifying(flushAutomatically)와 같게)
        int n = jdbc.update("update players set comment_score = case when comment_score + ? < 0 then 0 else comment_score + ? end where id = ?", delta, delta, id);
        em.getEntityManagerFactory().getCache().evict(Player.class, id);
        return n;
    }

    @Override
    public int addPopularity(Long id, long delta) {
        em.flush();
        int n = jdbc.update("update players set popularity = popularity + ? where id = ?", delta, id);
        em.getEntityManagerFactory().getCache().evict(Player.class, id);
        return n;
    }
}
