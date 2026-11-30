package com.trendist.auth.job;

import com.trendist.auth.repository.RefreshTokenRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 매일: 만료되고 7일 지난 갱신 토큰 삭제. 만료 전 폐기된 토큰은 재사용 감지에 쓰이므로 만료 뒤에야 지운다. */
@Component
@RequiredArgsConstructor
public class AuthJobs {
    private static final Logger log = LoggerFactory.getLogger(AuthJobs.class);
    private static final Duration KEEP_AFTER_EXPIRY = Duration.ofDays(7);

    private final RefreshTokenRepository tokens;
    private final Clock clock;

    @Scheduled(cron = "0 40 4 * * *", zone = "Asia/Seoul")
    @Transactional
    public void daily() {
        int n = tokens.deleteExpiredBefore(Instant.now(clock).minus(KEEP_AFTER_EXPIRY));
        if (n > 0) log.info("refresh token cleanup: deleted={}", n);
    }
}
