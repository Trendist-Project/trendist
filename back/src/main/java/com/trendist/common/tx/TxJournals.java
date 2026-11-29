package com.trendist.common.tx;

import java.util.function.Supplier;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * 메모리 저장소(보관함·키워드 카운터·플레이어 수치·잠금)가 트랜잭션마다 두는 작업본(저널)을 찾는 곳.
 * 예전에는 읽기·쓰기마다 {@code TransactionSynchronizationManager.getSynchronizations()}(등록된 것 전부를 복사해 정렬)를 훑어 찾아,
 * 잠금·저널이 많이 등록된 긴 트랜잭션(묶음 재합산·자동 합성)에서 값 하나를 읽을 때마다 정렬이 일어났다. 지금은 트랜잭션 자원으로 묶어 바로 찾는다.
 *
 * 키는 (저장소, 지금 트랜잭션의 JPA 자원)이다. 커밋 뒤 단계에서 새 트랜잭션(REQUIRES_NEW, 예: 금지·비활성 정리 이벤트)이 열리면
 * JPA 자원이 달라져 그 트랜잭션은 자기 저널을 따로 갖는다(예전 방식에서 동기화 목록이 새로 시작되던 것과 같다).
 * 묶음은 트랜잭션이 끝나면(afterCompletion) 푼다.
 */
public final class TxJournals {
    private TxJournals() {}

    private record Key(Object store, Object tx) {
        @Override public boolean equals(Object o) { return o instanceof Key k && k.store == store && k.tx == tx; }
        @Override public int hashCode() { return System.identityHashCode(store) * 31 + System.identityHashCode(tx); }
    }

    /** 지금 트랜잭션을 가리키는 JPA 자원(트랜잭션마다 새로 묶이고, REQUIRES_NEW면 바깥 것은 잠시 풀린다). 자원 목록은 몇 개뿐이다 */
    private static Object currentTx() {
        for (Object v : TransactionSynchronizationManager.getResourceMap().values()) if (v instanceof org.springframework.orm.jpa.EntityManagerHolder) return v;
        return null;
    }

    /** 지금 트랜잭션에 묶인 store의 저널. 없으면 create일 때 factory로 만들어 묶고(동기화로도 등록한다) 돌려준다. 트랜잭션 밖이면 null */
    @SuppressWarnings("unchecked")
    public static <J> J get(Object store, boolean create, Supplier<J> factory) {
        if (!TransactionSynchronizationManager.isSynchronizationActive() || !TransactionSynchronizationManager.isActualTransactionActive()) return null;
        Key key = new Key(store, currentTx());
        J j = (J) TransactionSynchronizationManager.getResource(key);
        if (j != null || !create) return j;
        J made = factory.get();
        TransactionSynchronizationManager.bindResource(key, made);
        if (made instanceof TransactionSynchronization s) TransactionSynchronizationManager.registerSynchronization(s);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) { TransactionSynchronizationManager.unbindResourceIfPossible(key); }
        });
        return made;
    }
}
