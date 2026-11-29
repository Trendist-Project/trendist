package com.trendist.common.lock;

import com.trendist.common.exception.ApiException;
import java.util.Collection;
import java.util.Map;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * 번호별 메모리 잠금(DB 행 잠금 SELECT … FOR UPDATE 대신). 잠근 트랜잭션이 끝나면(커밋·롤백 모두) 풀린다. 같은 스레드는 다시 잠글 수 있다.
 * 값의 원천이 서버 메모리라 같은 대상의 작업만 차례로 세우면 된다(서버 1대 기준). 서로 다른 순서로 잠가 영영 기다리는 일이 없도록
 * 정해진 시간 안에 못 잡으면 다시 시도하라는 오류를 낸다(DB의 교착 감지 대신). 여러 개는 번호 순으로 잡는다.
 */
public abstract class MemoryLocks {
    private static final long WAIT_MS = 10_000;
    private final Map<Long, ReentrantLock> locks = new ConcurrentHashMap<>();

    private ReentrantLock acquire(long id) {
        ReentrantLock lock = locks.computeIfAbsent(id, k -> new ReentrantLock());
        try {
            if (!lock.tryLock(WAIT_MS, TimeUnit.MILLISECONDS)) throw ApiException.conflict("RETRY", "잠시 후 다시 시도해 주세요");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw ApiException.conflict("RETRY", "잠시 후 다시 시도해 주세요");
        }
        return lock;
    }

    /** 이 트랜잭션이 끝날 때까지 잠근다(트랜잭션 안에서만) */
    public void lockForTransaction(long id) {
        if (!TransactionSynchronizationManager.isSynchronizationActive() || !TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException(getClass().getSimpleName() + " needs an active transaction");
        }
        ReentrantLock lock = acquire(id);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) { lock.unlock(); }
        });
    }

    /** 여러 개를 번호 순으로 이 트랜잭션이 끝날 때까지 잠근다 */
    public void lockAllForTransaction(Collection<Long> ids) {
        for (Long id : new TreeSet<>(ids)) lockForTransaction(id);
    }

    /** 트랜잭션 없이 잠깐 잠그고 일을 한다(메모리만 고치는 작업) */
    public void withLock(long id, Runnable work) {
        ReentrantLock lock = acquire(id);
        try { work.run(); } finally { lock.unlock(); }
    }
}
