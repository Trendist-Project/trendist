package com.trendist.config;

import java.util.Map;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

/**
 * 게임 WebSocket 접속의 클라이언트 IP를 세션 속성("ip")에 둔다(인증 전 IP별 연결 제한·로그용).
 * 서블릿의 원격 주소를 쓰는데, 운영은 nginx의 X-Forwarded-For를 서버가 풀어 준 실제 IP다(application-prod.yml의 forward-headers-strategy).
 */
public class ClientIpHandshakeInterceptor implements HandshakeInterceptor {
    public static final String ATTR_IP = "ip";

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler, Map<String, Object> attributes) {
        if (request instanceof ServletServerHttpRequest servlet) attributes.put(ATTR_IP, servlet.getServletRequest().getRemoteAddr());
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler, Exception exception) { }
}
