package com.trendist.auth;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.trendist.auth.job.AuthJobs;
import com.trendist.auth.repository.RefreshTokenRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class AuthJobsTest {
    @Test
    void deletesTokensExpiredMoreThanSevenDaysAgo() {
        RefreshTokenRepository tokens = mock(RefreshTokenRepository.class);
        Instant now = Instant.parse("2026-11-30T00:00:00Z");
        new AuthJobs(tokens, Clock.fixed(now, ZoneOffset.UTC)).daily();
        verify(tokens).deleteExpiredBefore(Instant.parse("2026-11-23T00:00:00Z"));
    }
}
