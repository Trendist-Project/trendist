package com.trendist.game.service;

import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;

/**
 * 연결 하나의 보낼 줄(9.2). 방의 틱 스레드는 메시지를 줄에 넣기만 하고, 실제 소켓 쓰기는 별도 스레드(가상 스레드)가 차례로 한다.
 * 예전에는 틱 스레드가 직접 소켓에 썼기 때문에, 받는 쪽이 느린 연결 하나(TCP 창이 가득 찬 모바일 등)가 쓰기에서 막히면 방 전체의 틱이 멈췄다.
 * 한 연결에는 한 번에 한 스레드만 쓰므로 보낸 순서가 지켜진다.
 * - 줄에 쌓인 크기가 {@link #LIMIT_BYTES}를 넘으면 오래된 **위치 스냅샷·미니맵(바이너리)**부터 버린다(느린 연결은 최신 위치만 받으면 된다).
 *   글 메시지(이름표·구슬·피드·체력·결과 등)는 버리지 않는다: 하나라도 잃으면 화면이 어긋난다(예: 새로 나온 봇의 이름표를 놓치면 빨간 봇이 거북이 기본 모습으로 보인다).
 *   그래도 {@link #HARD_LIMIT_BYTES}를 넘으면 연결을 끊는다(다시 접속하면 전체 상태를 새로 받는다).
 * - 쓰기 하나가 {@link #STUCK_NANOS}보다 오래 끝나지 않으면 다음 메시지를 넣을 때 연결을 닫는다(클라이언트가 다시 접속한다).
 * - 닫기는 줄의 끝에 넣어, 그 전에 넣은 메시지(강퇴 사유 등)를 다 보낸 뒤에 닫는다.
 */
final class OutboundQueue {
    static final int LIMIT_BYTES = 512 * 1024;
    static final int HARD_LIMIT_BYTES = 4 * 1024 * 1024;
    static final long STUCK_NANOS = 5_000_000_000L;

    /** 줄에 넣는 닫기 표시 */
    private record Close(CloseStatus status) {}

    private final WebSocketSession session;
    private final Executor writers;
    private final ConcurrentLinkedDeque<Object> queue = new ConcurrentLinkedDeque<>();
    private final AtomicInteger bytes = new AtomicInteger();
    private final AtomicBoolean draining = new AtomicBoolean();
    private final AtomicLong dropped = new AtomicLong();
    private volatile long writeStartedNanos;

    OutboundQueue(WebSocketSession session, Executor writers) {
        this.session = session;
        this.writers = writers;
    }

    /** 보낼 메시지를 넣는다(어느 스레드에서 불러도 된다) */
    void offer(WebSocketMessage<?> message) {
        if (!session.isOpen()) return;
        queue.addLast(message);
        int queued = bytes.addAndGet(message.getPayloadLength());
        if (queued > LIMIT_BYTES) queued = trim();
        if (queued > HARD_LIMIT_BYTES) { closeNow(CloseStatus.SESSION_NOT_RELIABLE); return; }
        long started = writeStartedNanos;
        if (started != 0 && System.nanoTime() - started > STUCK_NANOS) { // 쓰기 하나가 너무 오래 막혀 있다: 연결을 끊는다
            closeNow(CloseStatus.SESSION_NOT_RELIABLE);
            return;
        }
        kick();
    }

    /** 그 전에 넣은 메시지를 보낸 뒤 닫는다 */
    void close(CloseStatus status) {
        queue.addLast(new Close(status));
        kick();
    }

    long dropped() { return dropped.get(); }

    /** 바이너리(스냅샷·미니맵)만 오래된 것부터 버린다. 남은 크기를 돌려준다 */
    private int trim() {
        java.util.Iterator<Object> it = queue.iterator();
        while (it.hasNext() && bytes.get() > LIMIT_BYTES) {
            Object o = it.next();
            if (!(o instanceof org.springframework.web.socket.BinaryMessage bm)) continue; // 글 메시지와 닫기 표시는 그대로 둔다
            if (queue.removeFirstOccurrence(o)) { bytes.addAndGet(-bm.getPayloadLength()); dropped.incrementAndGet(); }
        }
        return bytes.get();
    }

    private void kick() {
        if (draining.compareAndSet(false, true)) writers.execute(this::drain);
    }

    private void drain() {
        try {
            Object next;
            while ((next = queue.pollFirst()) != null) {
                if (next instanceof Close c) { closeNow(c.status()); return; }
                WebSocketMessage<?> m = (WebSocketMessage<?>) next;
                bytes.addAndGet(-m.getPayloadLength());
                if (!session.isOpen()) { queue.clear(); bytes.set(0); return; }
                writeStartedNanos = System.nanoTime();
                try { session.sendMessage(m); } catch (Exception e) { /* 연결 종료·느린 연결: 이 메시지는 버린다 */ }
                finally { writeStartedNanos = 0; }
            }
        } finally {
            draining.set(false);
            if (!queue.isEmpty()) kick(); // 끝내는 사이에 들어온 것
        }
    }

    private void closeNow(CloseStatus status) {
        queue.clear();
        bytes.set(0);
        try { if (session.isOpen()) session.close(status); } catch (Exception ignored) { /* 이미 닫힘 */ }
    }
}
