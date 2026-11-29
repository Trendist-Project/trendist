package com.trendist.keyword.memory;

import com.trendist.keyword.entity.KeywordMergePart;
import com.trendist.keyword.repository.KeywordMergePartRepository;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 합성 키워드(4.44)의 메모리 카탈로그.
 * - 구성 원본 번호: 구성은 합성 키워드가 만들어진 뒤 바뀌지 않으므로 한 번 읽으면 {@link HoldingsStore}에 기억하고, 처음 보는 것만 DB(keyword_merge_parts)에서 읽는다.
 * - 정체성 색인(나라 → 정체성 값 → 번호): 합성할 때마다 "이 조합이 이미 있나"를 DB에서 찾지 않는다. 나라마다 처음 한 번 전부 읽고, 이후 새로 만든 것은 커밋된 뒤 더한다.
 *   합성 키워드는 지우지 않으므로 색인이 줄어들 일은 없다. 새 조합의 행 번호는 DB가 정하므로 새로 만들 때만 INSERT가 나간다.
 */
@Component
@RequiredArgsConstructor
public class MergeCatalog {
    private final HoldingsStore store;
    private final KeywordMergePartRepository mergeParts;
    private final com.trendist.keyword.repository.KeywordRepository keywords;
    private final Map<Long, Map<String, Long>> identities = new java.util.concurrent.ConcurrentHashMap<>();

    private Map<String, Long> identitiesOf(long countryId) {
        Map<String, Long> m = identities.get(countryId);
        if (m != null) return m;
        synchronized (identities) {
            m = identities.get(countryId);
            if (m != null) return m;
            Map<String, Long> loaded = new java.util.concurrent.ConcurrentHashMap<>();
            for (Object[] row : keywords.findMergedIdentities(countryId)) loaded.put((String) row[1], ((Number) row[0]).longValue());
            identities.put(countryId, loaded);
            return loaded;
        }
    }

    /** 그 정체성 값의 합성 키워드 번호(없으면 null) */
    public Long mergedId(long countryId, String identity) { return identitiesOf(countryId).get(identity); }

    /** 새로 만든 합성 키워드를 색인에 더한다. 트랜잭션 안이면 커밋된 뒤에(롤백되면 더하지 않는다) */
    public void registerIdentity(long countryId, String identity, long keywordId) {
        Map<String, Long> m = identitiesOf(countryId);
        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                @Override public void afterCommit() { m.put(identity, keywordId); }
            });
        } else {
            m.put(identity, keywordId);
        }
    }

    /** 합성 키워드의 구성 원본 번호(번호 순) */
    public List<Long> partIds(long mergedKeywordId) {
        if (!store.hasParts(mergedKeywordId)) store.registerMerged(mergedKeywordId, mergeParts.findPartIds(mergedKeywordId));
        return store.parts(mergedKeywordId);
    }

    /** 여러 합성 키워드의 구성 원본 번호(번호 순). 기억하지 않은 것만 한 번의 조회로 읽는다 */
    public Map<Long, List<Long>> partIds(Collection<Long> mergedKeywordIds) {
        Map<Long, List<Long>> out = new HashMap<>();
        List<Long> missing = new ArrayList<>();
        for (Long id : mergedKeywordIds) {
            if (store.hasParts(id)) out.put(id, store.parts(id));
            else missing.add(id);
        }
        if (!missing.isEmpty()) {
            Map<Long, List<Long>> read = new HashMap<>();
            for (KeywordMergePart mp : mergeParts.findByKeywordIds(missing)) read.computeIfAbsent(mp.getKeywordId(), k -> new ArrayList<>()).add(mp.getPartKeywordId());
            read.forEach((id, parts) -> {
                parts.sort(null);
                store.registerMerged(id, parts);
                out.put(id, store.parts(id));
            });
        }
        return out;
    }
}
