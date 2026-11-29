package com.trendist.game.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;

/** 연결마다의 보낼 줄: 보내는 쪽(방 틱)은 막히지 않고, 순서는 지켜지고, 쌓이면 오래된 것부터 버리고, 닫기는 앞의 메시지를 보낸 뒤에 한다. */
class OutboundQueueTest {
    private final ExecutorService writers = Executors.newVirtualThreadPerTaskExecutor();

    @AfterEach
    void stop() { writers.shutdownNow(); }

    private WebSocketSession session(List<String> sent, AtomicBoolean open) throws Exception {
        WebSocketSession s = mock(WebSocketSession.class);
        when(s.isOpen()).thenAnswer(i -> open.get());
        doAnswer(i -> { sent.add(((TextMessage) i.getArgument(0)).getPayload()); return null; }).when(s).sendMessage(any(WebSocketMessage.class));
        doAnswer(i -> { open.set(false); return null; }).when(s).close(any(CloseStatus.class));
        return s;
    }

    private static void waitUntil(java.util.function.BooleanSupplier ok) throws InterruptedException {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (!ok.getAsBoolean() && System.nanoTime() < end) Thread.sleep(5);
    }

    @Test
    void sendsInOrderOnAnotherThreadAndClosesAfterQueuedMessages() throws Exception {
        List<String> sent = new CopyOnWriteArrayList<>();
        AtomicBoolean open = new AtomicBoolean(true);
        WebSocketSession s = session(sent, open);
        OutboundQueue q = new OutboundQueue(s, writers);
        for (int i = 0; i < 100; i++) q.offer(new TextMessage("m" + i));
        q.close(new CloseStatus(4001, "KICKED"));
        waitUntil(() -> !open.get());
        assertThat(sent).hasSize(100);
        for (int i = 0; i < 100; i++) assertThat(sent.get(i)).isEqualTo("m" + i); // 넣은 순서 그대로
        verify(s).close(new CloseStatus(4001, "KICKED"));                      // 앞의 메시지를 다 보낸 뒤 닫는다
    }

    @Test
    void aSlowConnectionDoesNotBlockTheSenderAndOldSnapshotsAreDropped() throws Exception {
        List<Integer> sent = new CopyOnWriteArrayList<>();
        AtomicBoolean open = new AtomicBoolean(true);
        CountDownLatch release = new CountDownLatch(1);
        WebSocketSession s = mock(WebSocketSession.class);
        when(s.isOpen()).thenAnswer(i -> open.get());
        doAnswer(i -> { release.await(); Object m = i.getArgument(0); if (m instanceof org.springframework.web.socket.BinaryMessage b) sent.add((int) b.getPayload().get(0)); return null; }).when(s).sendMessage(any(WebSocketMessage.class));
        OutboundQueue q = new OutboundQueue(s, writers);
        long t0 = System.nanoTime();
        for (int i = 0; i < 40; i++) { // 첫 스냅샷 쓰기가 막혀 있어도
            byte[] b = new byte[64 * 1024];
            b[0] = (byte) i;
            q.offer(new org.springframework.web.socket.BinaryMessage(b));
        }
        long took = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - t0);
        assertThat(took).isLessThan(1000);                                     // 보내는 쪽은 기다리지 않는다
        assertThat(q.dropped()).isPositive();                                  // 512KB를 넘어 쌓인 오래된 스냅샷은 버렸다
        release.countDown();
        waitUntil(() -> !sent.isEmpty() && sent.get(sent.size() - 1) == 39);
        assertThat(sent.get(sent.size() - 1)).isEqualTo(39);                   // 가장 최신 스냅샷은 남아 있다
        assertThat(sent.size()).isLessThan(40);
    }

    @Test
    void textMessagesAreNeverDroppedOnlyOldBinarySnapshotsAre() throws Exception {
        List<Object> sent = new CopyOnWriteArrayList<>();
        AtomicBoolean open = new AtomicBoolean(true);
        CountDownLatch release = new CountDownLatch(1);
        WebSocketSession s = mock(WebSocketSession.class);
        when(s.isOpen()).thenAnswer(i -> open.get());
        doAnswer(i -> { release.await(); Object m = i.getArgument(0); sent.add(m instanceof TextMessage t ? t.getPayload() : "bin"); return null; }).when(s).sendMessage(any(WebSocketMessage.class));
        OutboundQueue q = new OutboundQueue(s, writers);
        q.offer(new TextMessage("first"));                                     // 쓰기가 막힌 첫 메시지
        q.offer(new TextMessage("roster-delta"));                              // 이름표 변경분 같은 글은
        byte[] big = new byte[64 * 1024];
        for (int i = 0; i < 30; i++) q.offer(new org.springframework.web.socket.BinaryMessage(big)); // 스냅샷이 쌓여 한도를 넘어도
        q.offer(new TextMessage("orb-eaten"));
        assertThat(q.dropped()).isPositive();                                  // 오래된 바이너리만 버려지고
        release.countDown();
        waitUntil(() -> sent.contains("orb-eaten"));
        assertThat(sent).contains("first", "roster-delta", "orb-eaten");        // 글은 하나도 빠지지 않는다
    }

    @Test
    void aWriteStuckTooLongClosesTheConnection() throws Exception {
        AtomicBoolean open = new AtomicBoolean(true);
        CountDownLatch never = new CountDownLatch(1);
        WebSocketSession s = mock(WebSocketSession.class);
        when(s.isOpen()).thenAnswer(i -> open.get());
        doAnswer(i -> { never.await(10, TimeUnit.SECONDS); return null; }).when(s).sendMessage(any(WebSocketMessage.class));
        doAnswer(i -> { open.set(false); return null; }).when(s).close(any(CloseStatus.class));
        OutboundQueue q = new OutboundQueue(s, writers);
        q.offer(new TextMessage("first"));
        Thread.sleep(50);
        java.lang.reflect.Field f = OutboundQueue.class.getDeclaredField("writeStartedNanos"); // 막힌 지 오래된 것처럼 만든다
        f.setAccessible(true);
        f.setLong(q, System.nanoTime() - OutboundQueue.STUCK_NANOS - 1);
        q.offer(new TextMessage("second"));
        assertThat(open.get()).isFalse();
        verify(s).close(CloseStatus.SESSION_NOT_RELIABLE);
        never.countDown();
    }
}
