package com.trendist.common.exception;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, String>> handle(ApiException e, jakarta.servlet.http.HttpServletRequest req) {
        int status = e.status().value();
        // 401·403·429는 공격·오작동의 신호라 IP·사용자와 함께 남긴다. 몰릴 때는 종류별로 1분에 한 번만 찍고 건너뛴 수를 알린다(SampledLog)
        if (status == 401 || status == 403 || status == 429) {
            com.trendist.common.support.SampledLog.warn(log, "api-" + status + "-" + e.code(),
                    status + " " + e.code() + " " + req.getMethod() + " " + req.getRequestURI() + " ip=" + req.getRemoteAddr() + " user=" + currentUser()
                            + " requestId=" + org.slf4j.MDC.get(com.trendist.common.web.RequestIdFilter.MDC_KEY));
        }
        return ResponseEntity.status(e.status()).body(Map.of("code", e.code(), "message", e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException e) {
        return ResponseEntity.badRequest().body(Map.of("code", "INVALID_REQUEST", "message", "요청 값이 올바르지 않아요"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleOther(Exception e) {
        if (e instanceof org.springframework.web.ErrorResponse er) {
            // 스프링이 상태를 정한 예외(404, 405, 잘못된 본문 등)는 그 상태를 그대로 쓴다
            return ResponseEntity.status(er.getStatusCode())
                    .body(Map.of("code", "HTTP_" + er.getStatusCode().value(), "message", "요청을 처리할 수 없어요"));
        }
        log.error("unhandled error", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("code", "INTERNAL_ERROR", "message", "잠시 후 다시 시도해 주세요"));
    }

    /** 로그인한 사용자 번호(없으면 "-"). */
    private static String currentUser() {
        var a = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        return a != null && a.getPrincipal() instanceof com.trendist.auth.security.AuthUser u ? String.valueOf(u.userId()) : "-";
    }
}
