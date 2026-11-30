package com.trendist.game.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.trendist.auth.security.AccountGuard;
import com.trendist.auth.service.JwtService;
import com.trendist.chat.service.ChatService;
import com.trendist.common.support.AbuseGuard;
import com.trendist.config.ClientIpHandshakeInterceptor;
import com.trendist.game.service.RoomManager;
import com.trendist.keyword.service.KeywordService;
import com.trendist.player.service.PlayerService;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.json.JsonMapper;

/** 게임 WebSocket의 어뷰징 방지(9.5): 인증 전 IP별 연결 상한, 연결당 auth 1회, 메시지 크기 상한. */
class SocketAbuseLimitsTest {
    JwtService jwt = mock(JwtService.class);
    SettingService settings = mock(SettingService.class);
    GameSocketHandler handler;

    @BeforeEach
    void setUp() {
        when(settings.getInt(SettingKeys.LIMIT_WS_PREAUTH_IP)).thenReturn(2);
        when(jwt.verify(anyString())).thenReturn(Optional.empty());
        handler = new GameSocketHandler(jwt, mock(AccountGuard.class), mock(PlayerService.class), mock(KeywordService.class),
                mock(com.trendist.skill.service.SkillLoadoutService.class), mock(ChatService.class), mock(RoomManager.class), JsonMapper.builder().build(),
                mock(com.trendist.user.service.SanctionService.class), mock(com.trendist.country.service.CountryService.class), settings, mock(AbuseGuard.class));
    }

    private WebSocketSession socket(String ip) {
        WebSocketSession s = mock(WebSocketSession.class);
        Map<String, Object> attrs = new HashMap<>();
        attrs.put(ClientIpHandshakeInterceptor.ATTR_IP, ip);
        when(s.getAttributes()).thenReturn(attrs);
        when(s.isOpen()).thenReturn(true);
        return s;
    }

    @Test
    void unauthenticatedConnectionsFromOneIpAreCappedButOtherIpsAreNot() throws Exception {
        WebSocketSession a = socket("9.9.9.9"), b = socket("9.9.9.9"), c = socket("9.9.9.9"), other = socket("8.8.8.8");
        handler.afterConnectionEstablished(a);
        handler.afterConnectionEstablished(b);
        handler.afterConnectionEstablished(c);
        handler.afterConnectionEstablished(other);
        verify(a, never()).close(any(CloseStatus.class));
        verify(b, never()).close(any(CloseStatus.class));
        verify(c).close(any(CloseStatus.class)); // 세 번째는 거절
        verify(other, never()).close(any(CloseStatus.class));
        // 거절돼 닫힌 연결과 하나가 닫히면 자리가 난다
        handler.afterConnectionClosed(c, CloseStatus.POLICY_VIOLATION);
        handler.afterConnectionClosed(a, CloseStatus.NORMAL);
        WebSocketSession d = socket("9.9.9.9");
        handler.afterConnectionEstablished(d);
        verify(d, never()).close(any(CloseStatus.class));
    }

    @Test
    void aSecondAuthMessageOnTheSameSocketIsIgnored() throws Exception {
        WebSocketSession s = socket("1.1.1.1");
        handler.afterConnectionEstablished(s);
        handler.handleTextMessage(s, new TextMessage("{\"type\":\"auth\",\"token\":\"x\"}"));
        handler.handleTextMessage(s, new TextMessage("{\"type\":\"auth\",\"token\":\"x\"}"));
        handler.handleTextMessage(s, new TextMessage("{\"type\":\"spectate\",\"token\":\"x\"}"));
        verify(jwt, times(1)).verify(anyString()); // 토큰 검증(과 이어지는 DB 작업)은 연결당 한 번
    }

    @Test
    void oversizedMessagesCloseTheConnection() throws Exception {
        WebSocketSession s = socket("2.2.2.2");
        handler.afterConnectionEstablished(s);
        handler.handleTextMessage(s, new TextMessage("{\"type\":\"chat\",\"text\":\"" + "가".repeat(GameSocketHandler.MAX_TEXT_BYTES) + "\"}"));
        verify(s, atLeastOnce()).close(CloseStatus.TOO_BIG_TO_PROCESS);
        assertThat(GameSocketHandler.MAX_TEXT_BYTES).isLessThanOrEqualTo(8192); // 서블릿 컨테이너 기본 버퍼(8KB) 이하
    }
}
