package com.trendist.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.trendist.common.exception.ApiException;
import com.trendist.common.support.AbuseGuard;
import com.trendist.common.support.RateLimiter;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** 어뷰징 방지(9.5): 사람이 낼 수 있는 속도는 통과하고, 매크로 속도·지속량만 429로 막는다. 한계는 설정이고 0이면 꺼진다. */
class AbuseGuardTest {
    /** 시계를 직접 돌리는 테스트용 시계 */
    static final class TestClock extends Clock {
        long ms = 1_000_000;
        @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId z) { return this; }
        @Override public Instant instant() { return Instant.ofEpochMilli(ms); }
        void advance(Duration d) { ms += d.toMillis(); }
    }

    TestClock clock;
    Map<String, Integer> values;
    AbuseGuard guard;

    @BeforeEach
    void setUp() {
        clock = new TestClock();
        values = new HashMap<>();
        for (SettingKeys.Def d : SettingKeys.DEFAULTS) values.put(d.name(), (int) Double.parseDouble(d.value())); // 기본값 그대로
        SettingService settings = mock(SettingService.class);
        when(settings.getInt(anyString())).thenAnswer(i -> values.getOrDefault(i.<String>getArgument(0), 0));
        guard = new AbuseGuard(new RateLimiter(clock), settings);
    }

    @Test
    void aHumanAddingOnePerSecondForAWhileIsNotBlocked() {
        // 1초에 1개씩 1분 동안(= 10초에 10개, 한도 20)은 사람이 할 수 있는 속도다
        assertThatCode(() -> { for (int i = 0; i < 60; i++) { guard.checkPlus(1); clock.advance(Duration.ofSeconds(1)); } }).doesNotThrowAnyException();
    }

    @Test
    void plusBurstIsBlockedExactlyAboveTheLimitAndResetsAfterTheWindow() {
        int limit = values.get(SettingKeys.LIMIT_PLUS_BURST);
        for (int i = 0; i < limit; i++) guard.checkPlus(1);
        assertThatThrownBy(() -> guard.checkPlus(1)).isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("code", "PLUS_TOO_FAST");
        guard.checkPlus(2); // 다른 사용자는 영향이 없다
        clock.advance(Duration.ofSeconds(11));
        assertThatCode(() -> guard.checkPlus(1)).doesNotThrowAnyException();
    }

    @Test
    void plusHourlyLimitStopsSustainedMacroEvenIfEachBurstIsSmall() {
        int hourly = values.get(SettingKeys.LIMIT_PLUS_HOURLY);
        values.put(SettingKeys.LIMIT_PLUS_HOURLY, 50); // 테스트를 짧게
        int passed = 0;
        for (int i = 0; i < 200; i++) {
            try { guard.checkPlus(1); passed++; } catch (ApiException e) { break; }
            clock.advance(Duration.ofSeconds(1)); // 초당 1개: 10초 창은 늘 한도 아래
        }
        assertThat(passed).isEqualTo(50).isLessThan(hourly);
    }

    @Test
    void zeroTurnsALimitOff() {
        values.put(SettingKeys.LIMIT_PLUS_BURST, 0);
        values.put(SettingKeys.LIMIT_PLUS_HOURLY, 0);
        assertThatCode(() -> { for (int i = 0; i < 5000; i++) guard.checkPlus(1); }).doesNotThrowAnyException();
    }

    @Test
    void newKeywordHourlyAndDailyLimits() {
        int hourly = values.get(SettingKeys.LIMIT_NEW_KEYWORD_HOURLY);
        for (int i = 0; i < hourly; i++) guard.checkNewKeyword(7);
        assertThatThrownBy(() -> guard.checkNewKeyword(7)).hasFieldOrPropertyWithValue("code", "KEYWORD_NEW_LIMIT");
        clock.advance(Duration.ofMinutes(61));
        guard.checkNewKeyword(7); // 시간 창이 지나면 다시 된다
        // 하루 한도: 매 시간 한도까지 쓰면 하루(200) 안에서 막힌다
        int daily = values.get(SettingKeys.LIMIT_NEW_KEYWORD_DAILY);
        int total = 1 + hourly; // 위에서 이미 hourly + 1개를 썼다
        boolean blockedByDaily = false;
        outer:
        for (int h = 0; h < 12; h++) {
            clock.advance(Duration.ofMinutes(61));
            for (int i = 0; i < hourly; i++) {
                try { guard.checkNewKeyword(7); total++; } catch (ApiException e) { blockedByDaily = true; break outer; }
            }
        }
        assertThat(blockedByDaily).isTrue();
        assertThat(total).isLessThanOrEqualTo(daily + 1);
    }

    @Test
    void guestCreationIsLimitedPerIpAndIgnoresUnknownIp() {
        int hourly = values.get(SettingKeys.LIMIT_GUEST_HOURLY_IP);
        for (int i = 0; i < hourly; i++) guard.checkGuestCreate("1.2.3.4");
        assertThatThrownBy(() -> guard.checkGuestCreate("1.2.3.4")).hasFieldOrPropertyWithValue("code", "GUEST_TOO_MANY");
        assertThatCode(() -> guard.checkGuestCreate("5.6.7.8")).doesNotThrowAnyException(); // 다른 IP
        assertThatCode(() -> { for (int i = 0; i < 1000; i++) guard.checkGuestCreate(null); }).doesNotThrowAnyException();
    }

    @Test
    void sameCommentRepeatedIsBlockedButDifferentOnesAreFine() {
        guard.checkComment(1, "이 키워드 대박이에요");
        assertThatThrownBy(() -> guard.checkComment(1, "  이 키워드  대박이에요 ")).hasFieldOrPropertyWithValue("code", "COMMENT_DUPLICATE"); // 공백 차이는 같은 글
        assertThatCode(() -> guard.checkComment(1, "다른 이야기")).doesNotThrowAnyException();
        assertThatCode(() -> guard.checkComment(2, "이 키워드 대박이에요")).doesNotThrowAnyException(); // 다른 사용자
        clock.advance(Duration.ofSeconds(values.get(SettingKeys.LIMIT_REPEAT_SECONDS) + 1));
        assertThatCode(() -> guard.checkComment(1, "이 키워드 대박이에요")).doesNotThrowAnyException(); // 시간이 지나면 다시 쓸 수 있다
    }

    @Test
    void commentPerMinuteLimitAllowsHumanTypingSpeed() {
        // 6초에 하나씩(분당 10개 = 한도)은 통과, 그 위가 막힌다
        for (int i = 0; i < 10; i++) { guard.checkComment(1, "댓글 " + i); clock.advance(Duration.ofSeconds(5)); }
        assertThatThrownBy(() -> { for (int i = 10; i < 30; i++) guard.checkComment(1, "댓글 " + i); }).hasFieldOrPropertyWithValue("code", "COMMENT_TOO_FAST");
    }

    @Test
    void chatLimitIsPerUserAndRepeatsAreBlocked() {
        guard.checkChat(1, "안녕하세요");
        assertThatThrownBy(() -> guard.checkChat(1, "안녕하세요")).hasFieldOrPropertyWithValue("code", "CHAT_DUPLICATE");
        values.put(SettingKeys.LIMIT_REPEAT_SECONDS, 0); // 반복 차단을 끄고 속도만 본다
        int burst = values.get(SettingKeys.LIMIT_CHAT_BURST);
        for (int i = 0; i < burst - 2; i++) guard.checkChat(1, "말 " + i); // 위에서 2개 썼다(첫 글, 반복으로 거절된 시도도 속도에는 센다)
        assertThatThrownBy(() -> guard.checkChat(1, "한 번 더")).hasFieldOrPropertyWithValue("code", "CHAT_TOO_FAST");
    }

    @Test
    void reportsAreLimitedPerMinute() {
        int perMinute = values.get(SettingKeys.LIMIT_REPORT_PER_MINUTE);
        for (int i = 0; i < perMinute; i++) guard.checkReport(1);
        assertThatThrownBy(() -> guard.checkReport(1)).hasFieldOrPropertyWithValue("code", "REPORT_TOO_FAST");
    }

    @Test
    void searchBurstAllowsFastTypingButBlocksAMacro() {
        for (int i = 0; i < 30; i++) { guard.checkSearch(1); clock.advance(Duration.ofMillis(300)); } // 초당 3회쯤: 사람이 Enter를 계속 눌러도 한도 안
        assertThatThrownBy(() -> { for (int i = 0; i < 200; i++) guard.checkSearch(1); }).hasFieldOrPropertyWithValue("code", "SEARCH_TOO_FAST");
    }
}
