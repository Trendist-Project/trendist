package com.trendist.keyword.repository;

import com.trendist.keyword.entity.Keyword;
import java.util.Collection;
import java.util.List;

/** {@link KeywordRepository}에 붙는 직접 구현 메서드 */
public interface KeywordRepositoryCustom {
    /**
     * 번호로 여러 개 읽는다. 영속성 컨텍스트와 엔티티 2차 캐시에 있는 것은 DB를 치지 않고, 없는 것만 한 번에 읽는다.
     * (findAllById는 IN 조회라 2차 캐시를 거치지 않아 보관함을 읽을 때마다 키워드를 다시 읽었다.) 없는 번호는 빠진다. 순서는 보장하지 않는다.
     */
    List<Keyword> findAllCached(Collection<Long> ids);

    /** 키워드를 이 트랜잭션이 끝날 때까지 잠그고 읽는다. DB 행 잠금이 아니라 서버 메모리의 키워드별 잠금이다(카운터는 메모리가 원천, 서버 1대 기준) */
    java.util.Optional<Keyword> findByIdForUpdate(Long id);

    /** 여러 키워드를 번호 순으로 이 트랜잭션이 끝날 때까지 잠그고 읽는다(번호 순으로 돌려준다) */
    List<Keyword> findAllByIdForUpdate(Collection<Long> ids);

    /**
     * 키워드마다 조회수(view_count) 또는 검색 수(search_count)를 더한다. JDBC로 한 번에 보내고 그 키워드만 엔티티 캐시에서 뺀다
     * (JPQL 일괄 UPDATE는 키워드 엔티티 캐시 전체를 비운다). column은 "view_count" 또는 "search_count"만 받는다.
     */
    void addCounts(String column, java.util.Map<Long, Long> deltas);
}
