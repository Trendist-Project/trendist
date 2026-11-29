package com.trendist.keyword.repository;

import com.trendist.keyword.entity.KeywordLog24h;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KeywordLog24hRepository extends JpaRepository<KeywordLog24h, Long> {
    Optional<KeywordLog24h> findByKeywordIdAndHourSlot(Long keywordId, int hourSlot);

    /** 여러 키워드의 24칸 전부(키워드당 최대 24행). 매시 기록을 키워드마다 조회하지 않고 한 번에 계산한다 */
    List<KeywordLog24h> findByKeywordIdIn(java.util.Collection<Long> keywordIds);

    /** 그 시각 전의 마지막 기록(증분을 구할 직전 누적값). */
    Optional<KeywordLog24h> findTopByKeywordIdAndRecordedAtBeforeOrderByRecordedAtDesc(Long keywordId, Instant before);

    /** [from, to) 구간의 칸, 오래된 것부터. */
    List<KeywordLog24h> findByKeywordIdAndRecordedAtGreaterThanEqualAndRecordedAtLessThanOrderByRecordedAt(
            Long keywordId, Instant from, Instant to);
}
