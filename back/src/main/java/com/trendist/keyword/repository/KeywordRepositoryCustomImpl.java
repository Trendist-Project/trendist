package com.trendist.keyword.repository;

import com.trendist.keyword.entity.Keyword;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;

class KeywordRepositoryCustomImpl implements KeywordRepositoryCustom {
    @PersistenceContext private EntityManager em;
    @org.springframework.beans.factory.annotation.Autowired private org.springframework.jdbc.core.JdbcTemplate jdbc;
    @org.springframework.beans.factory.annotation.Autowired private com.trendist.keyword.memory.KeywordLocks locks;

    @Override
    public List<Keyword> findAllCached(Collection<Long> ids) {
        if (ids.isEmpty()) return List.of();
        List<Keyword> found = em.unwrap(org.hibernate.Session.class).findMultiple(Keyword.class, new ArrayList<>(new LinkedHashSet<>(ids)),
                org.hibernate.SessionCheckMode.ENABLED, org.hibernate.CacheMode.NORMAL, org.hibernate.OrderingMode.UNORDERED);
        List<Keyword> out = new ArrayList<>(found.size());
        for (Keyword k : found) if (k != null) out.add(k);
        return out;
    }

    @Override
    public java.util.Optional<Keyword> findByIdForUpdate(Long id) {
        locks.lockForTransaction(id);
        return java.util.Optional.ofNullable(em.find(Keyword.class, id));
    }

    @Override
    public List<Keyword> findAllByIdForUpdate(Collection<Long> ids) {
        if (ids.isEmpty()) return List.of();
        locks.lockAllForTransaction(ids);
        List<Keyword> out = new ArrayList<>(findAllCached(ids));
        out.sort(java.util.Comparator.comparing(Keyword::getId));
        return out;
    }

    @Override
    public void addCounts(String column, java.util.Map<Long, Long> deltas) {
        if (!column.equals("view_count") && !column.equals("search_count")) throw new IllegalArgumentException(column);
        if (deltas.isEmpty()) return;
        List<Object[]> args = new ArrayList<>(deltas.size());
        deltas.entrySet().stream().sorted(java.util.Map.Entry.comparingByKey()).forEach(e -> args.add(new Object[]{e.getValue(), e.getKey()}));
        jdbc.batchUpdate("update keywords set " + column + " = " + column + " + ? where id = ?", args);
        var cache = em.getEntityManagerFactory().getCache();
        for (Long id : deltas.keySet()) cache.evict(Keyword.class, id);
    }
}
