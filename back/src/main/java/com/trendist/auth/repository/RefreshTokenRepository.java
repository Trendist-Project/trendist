package com.trendist.auth.repository;

import com.trendist.auth.entity.RefreshToken;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /** 아직 폐기되지 않은 이 토큰만 폐기한다. 바뀐 행이 1이면 내가 폐기한 것이고 0이면 다른 요청이 먼저 폐기한 것이다(동시 갱신 경쟁). */
    @Modifying(flushAutomatically = true)
    @Query("update RefreshToken t set t.revokedAt = :now where t.id = :id and t.revokedAt is null")
    int revokeIfActive(@Param("id") Long id, @Param("now") Instant now);

    /** 그 사용자의 살아 있는 갱신 토큰을 모두 폐기한다(재사용 감지·로그아웃·탈퇴). */
    @Modifying
    @Query("update RefreshToken t set t.revokedAt = :now where t.user.id = :userId and t.revokedAt is null")
    int revokeAll(@Param("userId") Long userId, @Param("now") Instant now);

    /** 만료 시각이 기준보다 앞선 갱신 토큰을 지운다(정리 잡). */
    @Modifying
    @Query("delete from RefreshToken t where t.expiresAt < :cutoff")
    int deleteExpiredBefore(@Param("cutoff") Instant cutoff);
}
