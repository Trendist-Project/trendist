package com.trendist.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class JwtSecretGuardTest {
    @Test
    void rejectsMissingShortAndPublicDefaultSecrets() {
        assertThatThrownBy(() -> JwtSecretGuard.validate(null)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> JwtSecretGuard.validate("  ")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> JwtSecretGuard.validate("short-secret")).isInstanceOf(IllegalStateException.class).hasMessageContaining("32");
        assertThatThrownBy(() -> JwtSecretGuard.validate("dev-only-secret-change-me-dev-only-secret-change-me")).isInstanceOf(IllegalStateException.class).hasMessageContaining("개발용");
    }

    @Test
    void acceptsStrongSecretAndNeverEchoesIt() {
        String ok = "k3J9x-prod-signing-key-0123456789abcdef";
        assertThatCode(() -> JwtSecretGuard.validate(ok)).doesNotThrowAnyException();
        assertThatThrownBy(() -> JwtSecretGuard.validate("tiny")).hasMessageNotContaining("tiny");
    }
}
