package com.trendist.player.memory;

import com.trendist.player.entity.Level;
import com.trendist.player.entity.Player;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * 플레이어의 자주 바뀌는 수치(EXP·레벨·점수·보유 수·칭호용 누적 수치·활동한 날)를 서버 메모리에 두는 저장소. 있으면(INSTANCE) {@link Player}의 이 값들은 여기가 원천이다:
 * 읽기는 여기서, 쓰기는 여기에만 하고 DB(players)에는 {@link PlayerCounterSync}가 바뀐 것만 1분마다·정상 종료할 때 한 번에 저장한다.
 * 그래서 구슬·빼앗기·잃기·합성·처치마다 나가던 players UPDATE가 사라진다({@link com.trendist.keyword.memory.KeywordCounters}와 같은 방식).
 *
 * 처음 만진 플레이어는 엔티티가 DB에서 읽은 값으로 채운다. 트랜잭션 안의 변화는 그 트랜잭션의 작업본에만 쌓고(같은 트랜잭션의 읽기는 작업본을 본다) 커밋되면 반영하고 롤백되면 버린다.
 * 커밋할 때 누적 수치(킬·사망 등)는 증감으로 더해 트랜잭션 밖에서 동시에 더한 값을 덮어쓰지 않고, 최고 콤보는 큰 값을 남기고,
 * 나머지(EXP·레벨·점수·보유 수·활동한 날)는 값으로 덮어쓴다. 값으로 덮어쓰는 칸은 플레이어 잠금(PlayerRepository.findByIdForUpdate)을 쥔 트랜잭션만 고친다.
 */
public final class PlayerCounters {
    /** 있을 때만 메모리가 원천이다(없으면 엔티티가 자기 필드를 쓴다: 시작 전·종료 뒤) */
    public static volatile PlayerCounters INSTANCE;

    // 칸 번호
    public static final int EXP = 0, SCORE = 1, HOLD = 2, ADD = 3, ACTIVE_DAYS = 4, STEAL = 5, BOT_WIN = 6, ORB = 7, LOSE = 8,
            KILL = 9, DEATH = 10, TIE = 11, BOSS_KILL = 12, MAX_COMBO = 13, FLAME_OUT = 14, SEARCH = 15;
    public static final int SIZE = 16;
    private static final boolean[] DELTA = new boolean[SIZE];
    static { for (int f : new int[]{ADD, STEAL, BOT_WIN, ORB, LOSE, KILL, DEATH, TIE, BOSS_KILL, FLAME_OUT, SEARCH}) DELTA[f] = true; }

    /** 한 플레이어의 값 */
    private static final class State {
        final long[] v;
        Level level;
        Instant lastPlayedAt;
        State(long[] v, Level level, Instant lastPlayedAt) { this.v = v; this.level = level; this.lastPlayedAt = lastPlayedAt; }
        State copy() { return new State(v.clone(), level, lastPlayedAt); }
    }

    /** 한 트랜잭션의 작업본: 처음 고칠 때의 값(orig)과 고친 값(work) */
    private static final class Work {
        final State orig, work;
        Work(State base) { this.orig = base.copy(); this.work = base.copy(); }
    }

    private final class Journal implements TransactionSynchronization {
        final Map<Long, Work> pending = new HashMap<>();

        @Override
        public void afterCommit() {
            for (Map.Entry<Long, Work> e : pending.entrySet()) {
                State s = map.get(e.getKey());
                if (s == null) continue;
                Work w = e.getValue();
                synchronized (s) {
                    for (int f = 0; f < SIZE; f++) {
                        if (f == MAX_COMBO) s.v[f] = Math.max(s.v[f], w.work.v[f]);
                        else if (DELTA[f]) s.v[f] += w.work.v[f] - w.orig.v[f];
                        else if (w.work.v[f] != w.orig.v[f]) s.v[f] = w.work.v[f];
                    }
                    if (w.work.level != w.orig.level) s.level = w.work.level;
                    if (!Objects.equals(w.work.lastPlayedAt, w.orig.lastPlayedAt)) s.lastPlayedAt = w.work.lastPlayedAt;
                }
                dirty.add(e.getKey());
            }
        }
    }

    private final Map<Long, State> map = new ConcurrentHashMap<>();
    private final Set<Long> dirty = ConcurrentHashMap.newKeySet();

    private Journal journal(boolean create) {
        if (!TransactionSynchronizationManager.isSynchronizationActive() || !TransactionSynchronizationManager.isActualTransactionActive()) return null;
        for (TransactionSynchronization s : TransactionSynchronizationManager.getSynchronizations()) if (s instanceof Journal j) return j;
        if (!create) return null;
        Journal j = new Journal();
        TransactionSynchronizationManager.registerSynchronization(j);
        return j;
    }

    private State base(Player p) {
        State s = map.get(p.getId());
        return s != null ? s : map.computeIfAbsent(p.getId(), k -> new State(p.rawCounters(), p.rawLevel(), p.rawLastPlayedAt()));
    }

    /** 이 트랜잭션에서 보이는 값(작업본이 있으면 작업본, 없으면 커밋된 값의 복사) */
    private State view(Player p) {
        State s = base(p);
        Journal j = journal(false);
        Work w = j == null ? null : j.pending.get(p.getId());
        if (w != null) return w.work;
        synchronized (s) { return s.copy(); }
    }

    /** 고칠 대상: 트랜잭션 안이면 작업본, 밖이면 null(바로 반영) */
    private Work work(Player p) {
        State s = base(p);
        Journal j = journal(true);
        if (j == null) return null;
        return j.pending.computeIfAbsent(p.getId(), k -> { synchronized (s) { return new Work(s); } });
    }

    /** 이미 메모리에 있는 플레이어인지(없으면 처음 만질 때 DB 값으로 채워야 한다) */
    public boolean has(long playerId) { return map.containsKey(playerId); }

    // ---------------------------------------------------------------- 읽기

    public long get(Player p, int f) { return view(p).v[f]; }
    public Level level(Player p) { return view(p).level; }
    public Instant lastPlayedAt(Player p) { return view(p).lastPlayedAt; }

    // ---------------------------------------------------------------- 쓰기

    public void set(Player p, int f, long value) {
        Work w = work(p);
        if (w != null) { w.work.v[f] = value; return; }
        State s = map.get(p.getId());
        synchronized (s) { s.v[f] = value; }
        dirty.add(p.getId());
    }

    public void add(Player p, int f, long delta) {
        Work w = work(p);
        if (w != null) { w.work.v[f] += delta; return; }
        State s = map.get(p.getId());
        synchronized (s) { s.v[f] += delta; }
        dirty.add(p.getId());
    }

    /** 더 클 때만 바꾼다(최고 콤보). 바뀌었으면 true */
    public boolean raise(Player p, int f, long value) {
        Work w = work(p);
        if (w != null) { if (w.work.v[f] >= value) return false; w.work.v[f] = value; return true; }
        State s = map.get(p.getId());
        boolean raised;
        synchronized (s) { raised = s.v[f] < value; if (raised) s.v[f] = value; }
        if (raised) dirty.add(p.getId());
        return raised;
    }

    public void setLevel(Player p, Level level) {
        Work w = work(p);
        if (w != null) { w.work.level = level; return; }
        State s = map.get(p.getId());
        synchronized (s) { s.level = level; }
        dirty.add(p.getId());
    }

    public void setLastPlayedAt(Player p, Instant at) {
        Work w = work(p);
        if (w != null) { w.work.lastPlayedAt = at; return; }
        State s = map.get(p.getId());
        synchronized (s) { s.lastPlayedAt = at; }
        dirty.add(p.getId());
    }

    /** 이미 메모리에 있는 플레이어의 누적 수치를 엔티티 없이 바로 더한다(트랜잭션 밖 전용). 메모리에 없으면 false: 엔티티를 읽어 그 메서드로 더한다 */
    public boolean addIfLoaded(long playerId, int f, long delta) {
        State s = map.get(playerId);
        if (s == null) return false;
        synchronized (s) { s.v[f] += delta; }
        dirty.add(playerId);
        return true;
    }

    /** 이미 메모리에 있으면 더 클 때만 바꾼다: 1 올랐다, 0 그대로, -1 메모리에 없다(트랜잭션 밖 전용) */
    public int raiseIfLoaded(long playerId, int f, long value) {
        State s = map.get(playerId);
        if (s == null) return -1;
        boolean raised;
        synchronized (s) { raised = s.v[f] < value; if (raised) s.v[f] = value; }
        if (raised) dirty.add(playerId);
        return raised ? 1 : 0;
    }

    // ---------------------------------------------------------------- DB에 저장

    /** 저장할 한 줄: 플레이어 번호, 값들, 레벨 행 번호, 마지막 플레이 시각 */
    public record Row(long playerId, long[] values, long levelId, Instant lastPlayedAt) {}

    /** 바뀐 플레이어의 지금 값을 꺼내고 바뀐 표시를 지운다 */
    public List<Row> drainDirty() {
        List<Row> out = new ArrayList<>();
        for (Long id : new ArrayList<>(dirty)) {
            if (!dirty.remove(id)) continue;
            State s = map.get(id);
            if (s == null) continue;
            synchronized (s) { out.add(new Row(id, Arrays.copyOf(s.v, SIZE), s.level.getId(), s.lastPlayedAt)); }
        }
        return out;
    }

    /** 저장에 실패해 다시 시도해야 할 플레이어를 바뀐 것으로 되돌린다 */
    public void markDirty(java.util.Collection<Long> ids) { dirty.addAll(ids); }

    /** 플레이어 행이 지워졌다(탈퇴 정리 등): 메모리 값을 버린다 */
    public void forget(long playerId) { map.remove(playerId); dirty.remove(playerId); }

    public int size() { return map.size(); }
    public int dirtyCount() { return dirty.size(); }
}
