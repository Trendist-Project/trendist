package com.trendist.keyword.repository;

import com.trendist.keyword.entity.KeywordLogDaily;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface KeywordLogDailyRepository extends JpaRepository<KeywordLogDaily, Long> {
    Optional<KeywordLogDaily> findByKeywordIdAndRecordDate(Long keywordId, LocalDate recordDate);

    /** 여러 키워드의 그 날짜(들) 하루 행 */
    List<KeywordLogDaily> findByKeywordIdInAndRecordDateIn(java.util.Collection<Long> keywordIds, java.util.Collection<LocalDate> dates);

    /** 여러 키워드의 그 날짜 이후 하루 행(활동 그래프를 한 번에 그린다) */
    List<KeywordLogDaily> findByKeywordIdInAndRecordDateGreaterThanEqual(java.util.Collection<Long> keywordIds, LocalDate from);

    List<KeywordLogDaily> findByKeywordIdAndRecordDateGreaterThanEqualOrderByRecordDate(Long keywordId, LocalDate from);

    @Modifying
    @Query("delete from KeywordLogDaily d where d.recordDate < :before")
    int deleteOlderThan(@Param("before") LocalDate before);
}
