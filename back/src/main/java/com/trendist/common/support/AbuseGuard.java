package com.trendist.common.support;

import com.trendist.common.exception.ApiException;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HexFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 어뷰징 방지(9.5): 봇·매크로 수준의 속도만 막고 사람이 낼 수 있는 속도는 허용한다. 한계값은 모두 설정(관리자 [설정] "어뷰징 방지")이고 0이면 그 제한을 끈다.
 * 짧은 창(10초·1분)은 버스트를, 긴 창(1시간·하루)은 사람이 지속할 수 없는 양을 막는다. 사용자(플레이어 번호)·IP별로 세고, 서버 1대 메모리 기준이다(RateLimiter).
 * 거절은 429(ApiException.tooMany)이고 코드는 번역 키(errors.<코드>)가 된다.
 */
@Component
@RequiredArgsConstructor
public class AbuseGuard {
    private static final Duration W10S = Duration.ofSeconds(10), W1M = Duration.ofMinutes(1), W1H = Duration.ofHours(1), W1D = Duration.ofDays(1);

    private final RateLimiter limiter;
    private final SettingService settings;

    /** `+`: 짧은 창(10초) + 긴 창(1시간). */
    public void checkPlus(long playerId) {
        check("plus:b:" + playerId, SettingKeys.LIMIT_PLUS_BURST, W10S, "PLUS_TOO_FAST", "너무 빠르게 추가하고 있어요. 잠시 뒤에 다시 해 주세요");
        check("plus:h:" + playerId, SettingKeys.LIMIT_PLUS_HOURLY, W1H, "PLUS_TOO_FAST", "너무 많이 추가하고 있어요. 잠시 뒤에 다시 해 주세요");
    }

    /** 키워드 검색. */
    public void checkSearch(long playerId) {
        check("kwsearch:b:" + playerId, SettingKeys.LIMIT_SEARCH_BURST, W10S, "SEARCH_TOO_FAST", "너무 빠르게 검색하고 있어요. 잠시 뒤에 다시 해 주세요");
        check("kwsearch:h:" + playerId, SettingKeys.LIMIT_SEARCH_HOURLY, W1H, "SEARCH_TOO_FAST", "너무 많이 검색하고 있어요. 잠시 뒤에 다시 해 주세요");
    }

    /** 새 키워드(DB 행) 만들기: 이미 있는 키워드를 더하는 것은 부르지 않는다. */
    public void checkNewKeyword(long playerId) {
        check("kwnew:h:" + playerId, SettingKeys.LIMIT_NEW_KEYWORD_HOURLY, W1H, "KEYWORD_NEW_LIMIT", "새 키워드를 너무 많이 만들었어요. 잠시 뒤에 다시 해 주세요");
        check("kwnew:d:" + playerId, SettingKeys.LIMIT_NEW_KEYWORD_DAILY, W1D, "KEYWORD_NEW_LIMIT", "오늘 만들 수 있는 새 키워드를 모두 썼어요. 내일 다시 해 주세요");
    }

    /** 새 게스트 만들기(IP별). ip가 없으면(알 수 없으면) 세지 않는다. */
    public void checkGuestCreate(String ip) {
        if (ip == null || ip.isBlank()) return;
        check("guest:h:" + ip, SettingKeys.LIMIT_GUEST_HOURLY_IP, W1H, "GUEST_TOO_MANY", "잠시 뒤에 다시 시작해 주세요");
        check("guest:d:" + ip, SettingKeys.LIMIT_GUEST_DAILY_IP, W1D, "GUEST_TOO_MANY", "오늘은 더 시작할 수 없어요. 내일 다시 해 주세요");
    }

    /** 댓글 쓰기: 분·하루 한도와, 같은 글 반복 차단. */
    public void checkComment(long playerId, String body) {
        check("comment:m:" + playerId, SettingKeys.LIMIT_COMMENT_PER_MINUTE, W1M, "COMMENT_TOO_FAST", "댓글을 너무 자주 쓰고 있어요. 잠시 뒤에 다시 해 주세요");
        check("comment:d:" + playerId, SettingKeys.LIMIT_COMMENT_DAILY, W1D, "COMMENT_TOO_FAST", "오늘 쓸 수 있는 댓글을 모두 썼어요. 내일 다시 해 주세요");
        if (isRepeat("comment", playerId, body)) throw ApiException.tooMany("COMMENT_DUPLICATE", "같은 댓글을 연달아 쓸 수 없어요");
    }

    /** 신고하기. */
    public void checkReport(long playerId) {
        check("report:m:" + playerId, SettingKeys.LIMIT_REPORT_PER_MINUTE, W1M, "REPORT_TOO_FAST", "신고를 너무 자주 하고 있어요. 잠시 뒤에 다시 해 주세요");
        check("report:d:" + playerId, SettingKeys.LIMIT_REPORT_DAILY, W1D, "REPORT_TOO_FAST", "오늘 할 수 있는 신고를 모두 했어요. 내일 다시 해 주세요");
    }

    /** 채팅(사용자 단위): 다시 접속해도 이어지는 한도 + 같은 글 반복 차단. 연결별 초당 1회 제한(GameSocketHandler)과 별개다. */
    public void checkChat(long playerId, String text) {
        check("chat:b:" + playerId, SettingKeys.LIMIT_CHAT_BURST, W10S, "CHAT_TOO_FAST", "채팅을 너무 자주 보내고 있어요");
        if (isRepeat("chat", playerId, text)) throw ApiException.tooMany("CHAT_DUPLICATE", "같은 말을 연달아 보낼 수 없어요");
    }

    /** 같은 사용자가 같은 글(공백·대소문자 무시)을 설정한 시간 안에 다시 썼는지. 처음 쓴 글은 기록하고 false. */
    boolean isRepeat(String kind, long playerId, String text) {
        int seconds = settings.getInt(SettingKeys.LIMIT_REPEAT_SECONDS);
        if (seconds <= 0 || text == null) return false;
        String norm = text.replaceAll("\\s+", "").toLowerCase();
        if (norm.isEmpty()) return false;
        return !limiter.tryAcquire("rep:" + kind + ":" + playerId + ":" + digest(norm), 1, Duration.ofSeconds(seconds));
    }

    private void check(String key, String setting, Duration window, String code, String message) {
        int limit = settings.getInt(setting);
        if (limit <= 0) return;
        if (!limiter.tryAcquire(key, limit, window)) throw ApiException.tooMany(code, message);
    }

    /** 긴 글을 키로 쓰지 않게 앞 16바이트만 쓰는 해시(SHA-256). */
    private static String digest(String s) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h, 0, 8);
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
