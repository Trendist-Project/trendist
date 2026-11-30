package com.trendist.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.trendist.auth.entity.RefreshToken;
import com.trendist.auth.repository.RefreshTokenRepository;
import com.trendist.auth.security.AccountGuard;
import com.trendist.auth.service.AuthService;
import com.trendist.auth.service.AuthServiceImpl;
import com.trendist.auth.support.GoogleIdTokenVerifier;
import com.trendist.auth.service.JwtService;
import com.trendist.common.code.CodeTables;
import com.trendist.common.support.AbuseGuard;
import com.trendist.user.entity.User;
import com.trendist.user.repository.UserRepository;
import java.lang.reflect.Method;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** 갱신 토큰 회전(9.3): 같은 토큰의 동시 요청·유실 재시도는 전 세션을 끊지 않고, 유예가 지난 재사용(탈취)만 모두 끊는다. */
class RefreshRotationTest {
    static final Instant NOW = Instant.parse("2026-11-30T12:00:00Z");
    RefreshTokenRepository tokens = mock(RefreshTokenRepository.class);
    AccountGuard guard = mock(AccountGuard.class);
    JwtService jwt = mock(JwtService.class);
    User user = mock(User.class);
    AuthServiceImpl auth;

    @BeforeEach
    void setUp() {
        when(user.getId()).thenReturn(42L);
        when(guard.isUsable(42L)).thenReturn(true);
        when(jwt.issue(42L)).thenReturn("jwt");
        when(tokens.save(any())).thenAnswer(i -> i.getArgument(0));
        auth = new AuthServiceImpl(mock(UserRepository.class), mock(CodeTables.class), jwt, guard, Clock.fixed(NOW, ZoneOffset.UTC),
                mock(GoogleIdTokenVerifier.class), tokens, mock(AbuseGuard.class));
    }

    private RefreshToken stored(String raw, Instant revokedAt) throws Exception {
        Method sha = AuthServiceImpl.class.getDeclaredMethod("sha256", String.class);
        sha.setAccessible(true);
        RefreshToken t = new RefreshToken(user, (String) sha.invoke(null, raw), NOW.plus(Duration.ofHours(5)));
        if (revokedAt != null) t.revoke(revokedAt);
        when(tokens.findByTokenHash((String) sha.invoke(null, raw))).thenReturn(Optional.of(t));
        return t;
    }

    @Test
    void activeTokenRotatesNormally() throws Exception {
        stored("a", null);
        when(tokens.revokeIfActive(any(), any())).thenReturn(1);
        Optional<AuthService.Login> login = auth.refresh("a");
        assertThat(login).isPresent();
        assertThat(login.get().refreshToken()).isNotBlank();
        verify(tokens, never()).revokeAll(anyLong(), any());
    }

    @Test
    void loserOfAConcurrentRefreshGetsATokenInsteadOfBeingLoggedOutEverywhere() throws Exception {
        stored("a", null); // 읽을 때는 살아 있었는데, 조건부 폐기는 다른 요청이 먼저 했다
        when(tokens.revokeIfActive(any(), any())).thenReturn(0);
        assertThat(auth.refresh("a")).isPresent();
        verify(tokens, never()).revokeAll(anyLong(), any());
    }

    @Test
    void retryJustAfterRotationIsForgiven() throws Exception {
        stored("a", NOW.minusSeconds(3)); // 3초 전에 회전된 토큰이 다시 왔다(두 탭·응답 유실)
        assertThat(auth.refresh("a")).isPresent();
        verify(tokens, never()).revokeAll(anyLong(), any());
    }

    @Test
    void reuseAfterTheGraceIsTreatedAsTheftAndRevokesEverySession() throws Exception {
        stored("a", NOW.minusSeconds(60));
        assertThat(auth.refresh("a")).isEmpty();
        verify(tokens).revokeAll(42L, NOW);
    }

    @Test
    void aTokenRevokedByLogoutIsNeverForgiven() throws Exception {
        when(user.getTokensRevokedAt()).thenReturn(NOW.minusSeconds(2)); // 로그아웃 때 토큰 폐기와 같은 시각에 찍힌다
        stored("a", NOW.minusSeconds(2));
        assertThat(auth.refresh("a")).isEmpty();
    }

    @Test
    void unknownOrExpiredTokensStayRejected() throws Exception {
        assertThat(auth.refresh("nope")).isEmpty();
        RefreshToken expired = stored("old", null);
        java.lang.reflect.Field f = RefreshToken.class.getDeclaredField("expiresAt");
        f.setAccessible(true);
        f.set(expired, NOW.minusSeconds(1));
        assertThat(auth.refresh("old")).isEmpty();
    }
}
