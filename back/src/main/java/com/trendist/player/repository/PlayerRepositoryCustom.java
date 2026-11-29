package com.trendist.player.repository;

import com.trendist.player.entity.Player;
import java.util.Optional;

/** {@link PlayerRepository}에 붙는 직접 구현 메서드 */
public interface PlayerRepositoryCustom {
    /**
     * 플레이어를 이 트랜잭션이 끝날 때까지 잠그고 읽는다. 잠금은 DB 행 잠금(SELECT … FOR UPDATE)이 아니라 서버 메모리의 플레이어별 잠금이다
     * (수치는 메모리가 원천이라 같은 플레이어의 작업만 차례로 세우면 된다. 서버 1대 기준). 트랜잭션 안에서만 부를 수 있다.
     */
    Optional<Player> findByIdForUpdate(Long id);

    /**
     * 접속 중인 플레이어의 마지막 접속 시각(13.9, 1분마다). updated_at은 바꾸지 않는다. JPQL 일괄 UPDATE는 플레이어 엔티티 캐시 전체를 비우므로
     * JDBC로 고치고 그 플레이어들만 캐시에서 뺀다.
     */
    int touchSeen(java.util.Collection<Long> ids, java.time.Instant now);

    /** 댓글 점수를 더한다(0 아래로 내려가지 않는다, 4.12). JDBC로 고치고 그 플레이어만 엔티티 캐시에서 뺀다(JPQL 일괄 UPDATE는 플레이어 캐시 전체를 비운다) */
    int addCommentScore(Long id, int delta);

    /** 인기도를 더한다(4.34). 고치는 방식은 {@link #addCommentScore}와 같다 */
    int addPopularity(Long id, long delta);
}
