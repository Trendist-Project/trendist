package com.trendist.common.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;

class SampledLogTest {
    @Test
    void logsOncePerMinutePerKindAndReportsHowManyWereSkipped() {
        Logger log = mock(Logger.class);
        String key = "k-" + System.nanoTime();
        assertThat(SampledLog.warn(log, key, "첫 건", 0)).isTrue();
        for (int i = 1; i <= 5; i++) assertThat(SampledLog.warn(log, key, "더", i * 1000L)).isFalse();
        assertThat(SampledLog.warn(log, "other-" + key, "다른 종류", 2000)).isTrue();
        assertThat(SampledLog.warn(log, key, "다음 창", 61_000)).isTrue();
        verify(log).warn(contains("5건 생략"));
    }
}
