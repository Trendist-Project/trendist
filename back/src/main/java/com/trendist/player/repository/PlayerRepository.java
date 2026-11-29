package com.trendist.player.repository;

import com.trendist.player.entity.Player;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlayerRepository extends JpaRepository<Player, Long>, PlayerRepositoryCustom {
    Optional<Player> findByUserIdAndCountryId(Long userId, Long countryId);

    java.util.List<Player> findByUserId(Long userId);

    /** 시작할 때 보유 수를 보관함에서 다시 센 값과 맞춰 볼 플레이어: DB에 보유가 있다고 적힌 사람, 또는 보관함에 행이 있는 사람 */
    @Query("select p from Player p where p.holdCount > 0 or p.id in :ids")
    List<Player> findForHoldReconcile(@Param("ids") java.util.Collection<Long> ids);

    /** 나라별 활동 인원(탈퇴 제외): 주어진 플레이어 중 나라마다 몇 명인지 [나라 번호, 수] */
    @Query("select p.country.id, count(p) from Player p join p.user u where p.id in :ids and u.userState.id <> :withdrawnStateId group by p.country.id")
    List<Object[]> countByCountryExcludingWithdrawn(@Param("ids") java.util.Collection<Long> ids, @Param("withdrawnStateId") Long withdrawnStateId);

    /** 1시간 점검 대상: 보유 키워드 수가 있거나 + 행이 남은 플레이어. */
    @Query("select p.id from Player p where p.holdCount > 0 or exists (select 1 from PlayerKeyword pk where pk.player = p)")
    List<Long> findCheckTargets();

    /** 댓글 점수를 더한다. 0 아래로 내려가지 않는다(4.12). */
    @Modifying(flushAutomatically = true)
    @Query("update Player p set p.commentScore = case when p.commentScore + :delta < 0 then 0 else p.commentScore + :delta end where p.id = :id")
    int addCommentScore(@Param("id") Long id, @Param("delta") int delta);

    /** 점수 기록 대상(4.15): 그 시간 뒤에 행이 바뀐 플레이어(점수가 바뀌면 updated_at도 바뀐다). */
    @Query("select p from Player p join fetch p.country where p.updatedAt >= :since")
    List<Player> findChangedSince(@Param("since") java.time.Instant since);


    long countByCountryId(Long countryId);

    /** 인기도를 한 문장으로 바꾼다(점수 기록 대상에 끼지 않게 updated_at은 그대로). */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Player p set p.popularity = p.popularity + :delta where p.id = :id")
    int addPopularity(@Param("id") Long id, @Param("delta") long delta);

    /** 인기도(엔티티 2차 캐시를 거치지 않고 DB에서 읽는다) */
    @Query("select p.popularity from Player p where p.id = :id")
    long popularityOf(@Param("id") Long id);

    /** 플레이어 검색: 같은 나라, 탈퇴한 사용자 제외, 닉네임 일부(소문자, %포함). 인기도 높은 순 */
    @Query("select p from Player p join fetch p.user u join fetch p.level where p.country.id = :countryId and u.deletedAt is null "
            + "and lower(p.nickname) like :q order by p.popularity desc, p.currentScore desc, p.id")
    List<Player> searchByNickname(@Param("countryId") Long countryId, @Param("q") String q, org.springframework.data.domain.Pageable pageable);

    /**
     * 관리자 사용자 목록(13.10). q: 닉네임 일부(소문자, %포함) 또는 사용자·플레이어 번호(qid), filter: all / guest / google / admin /
     * banned / withdrawn / online(online에 든 플레이어만).
     */
    @Query(value = """
            select p from Player p join fetch p.user u
            where p.country.id = :countryId
              and (:q is null or lower(p.nickname) like :q or u.id = :qid or p.id = :qid)
              and (:filter = 'all'
                   or (:filter = 'guest' and u.oauthId is null)
                   or (:filter = 'google' and u.oauthId is not null)
                   or (:filter = 'admin' and u.role = 'ADMIN')
                   or (:filter = 'banned' and u.bannedUntil > :now)
                   or (:filter = 'withdrawn' and u.deletedAt is not null)
                   or (:filter = 'online' and p.id in :online))""",
            countQuery = """
            select count(p) from Player p join p.user u
            where p.country.id = :countryId
              and (:q is null or lower(p.nickname) like :q or u.id = :qid or p.id = :qid)
              and (:filter = 'all'
                   or (:filter = 'guest' and u.oauthId is null)
                   or (:filter = 'google' and u.oauthId is not null)
                   or (:filter = 'admin' and u.role = 'ADMIN')
                   or (:filter = 'banned' and u.bannedUntil > :now)
                   or (:filter = 'withdrawn' and u.deletedAt is not null)
                   or (:filter = 'online' and p.id in :online))""")
    org.springframework.data.domain.Page<Player> searchForAdmin(@Param("countryId") Long countryId, @Param("q") String q,
                                                                @Param("qid") Long qid, @Param("filter") String filter,
                                                                @Param("now") java.time.Instant now,
                                                                @Param("online") java.util.Collection<Long> online,
                                                                org.springframework.data.domain.Pageable pageable);

    long countByCountryIdAndLastSeenAtGreaterThanEqual(Long countryId, java.time.Instant since);

    /** 레벨 분포(13.9): [레벨, 인원]. 탈퇴한 사용자는 뺀다. */
    @Query("select p.level.level, count(p) from Player p where p.country.id = :countryId and p.user.deletedAt is null group by p.level.level")
    List<Object[]> levelCounts(@Param("countryId") Long countryId);


    /** 관리자 대시보드(13.11): 최근에 만든 플레이어(사용자와 함께). */
    @Query("select p from Player p join fetch p.user where p.country.id = :countryId order by p.id desc")
    List<Player> findRecent(@Param("countryId") Long countryId, org.springframework.data.domain.Pageable pageable);
}
