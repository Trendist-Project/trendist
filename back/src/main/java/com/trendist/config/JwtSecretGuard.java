package com.trendist.config;

import java.nio.charset.StandardCharsets;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * 운영(prod)에서 JWT 서명 키가 없거나 약하거나 공개된 개발용 기본값이면 서버를 띄우지 않는다.
 * 개발용 기본값은 저장소에 공개돼 있어서 그대로 운영에 쓰면 누구나 관리자 토큰을 위조할 수 있다.
 * application-prod.yml은 기본값 없이 환경 변수 TRENDIST_JWT_SECRET만 읽는다(없으면 설정 해석 단계에서 이미 실패한다).
 */
@Component
@Profile("prod")
public class JwtSecretGuard {
    static final String DEV_DEFAULT_PREFIX = "dev-only-secret";
    static final int MIN_BYTES = 32;

    public JwtSecretGuard(AppProperties props) {
        validate(props.jwt() == null ? null : props.jwt().secret());
    }

    /** 문제가 있으면 IllegalStateException. 비밀 값 자체는 메시지에 넣지 않는다 */
    static void validate(String secret) {
        if (secret == null || secret.isBlank()) throw new IllegalStateException("TRENDIST_JWT_SECRET이 비어 있습니다(운영 필수)");
        if (secret.startsWith(DEV_DEFAULT_PREFIX)) throw new IllegalStateException("TRENDIST_JWT_SECRET이 공개된 개발용 기본값입니다. 운영 전용 값으로 바꾸세요");
        if (secret.getBytes(StandardCharsets.UTF_8).length < MIN_BYTES) throw new IllegalStateException("TRENDIST_JWT_SECRET은 " + MIN_BYTES + "바이트 이상이어야 합니다");
    }
}
