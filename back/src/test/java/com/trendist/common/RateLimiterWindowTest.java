package com.trendist.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.trendist.common.support.RateLimiter;
import java.time.Duration;
import org.junit.jupiter.api.Test;

/** 청소(cleanup)가 하루 창의 기록을 1시간 만에 지우지 않는다: 지우면 하루 한도가 시간마다 초기화된다. */
class RateLimiterWindowTest {
    @Test
    void cleanupKeepsKeysUntilTheirOwnWindowHasPassed() {
        var clock = new AbuseGuardTest.TestClock();
        var limiter = new RateLimiter(clock);
        assertThat(limiter.tryAcquire("day", 1, Duration.ofDays(1))).isTrue();
        assertThat(limiter.tryAcquire("sec", 1, Duration.ofSeconds(1))).isTrue();
        clock.advance(Duration.ofHours(2));
        limiter.cleanup();
        assertThat(limiter.tryAcquire("day", 1, Duration.ofDays(1))).as("하루 창이 아직 안 지났다").isFalse();
        assertThat(limiter.tryAcquire("sec", 1, Duration.ofSeconds(1))).as("1초 창은 지워졌고 새로 센다").isTrue();
        clock.advance(Duration.ofHours(23));
        limiter.cleanup();
        assertThat(limiter.tryAcquire("day", 1, Duration.ofDays(1))).isTrue();
    }
}
