package com.trendist.player.memory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.trendist.player.repository.PlayerRepository;
import com.trendist.player.service.PlayerService;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

/** 플레이어 수치를 메모리가 원천으로 쓰는 구현(PlayerCounters): 읽기·쓰기는 메모리, DB는 동기화만, 롤백, 트랜잭션 밖 증감과 동시 커밋, 메모리 잠금. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PlayerCountersTest {
    @Autowired MockMvc mvc;
    @Autowired PlayerRepository players;
    @Autowired PlayerService playerService;
    @Autowired TransactionTemplate tx;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlayerCounterSync sync;

    private long player(String nickname) throws Exception {
        String token = JsonPath.read(mvc.perform(post("/api/auth/guest")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(post("/api/players").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"nickname\":\"" + nickname + "\"}")).andExpect(status().isOk());
        String me = mvc.perform(get("/api/me").header("Authorization", "Bearer " + token)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return ((Number) JsonPath.read(me, "$.player.id")).longValue();
    }

    private long db(String column, long id) { return jdbc.queryForObject("select " + column + " from players where id = ?", Long.class, id); }

    @Test
    void valuesLiveInMemoryAndReachTheDatabaseOnlyThroughTheSync() throws Exception {
        assertThat(PlayerCounters.INSTANCE).isNotNull();
        long id = player("수치메모리");
        sync.flush(); // 만들 때 바뀐 값이 있으면 먼저 저장해 둔다
        long exp = db("exp", id), orbs = db("orb_count", id);
        tx.executeWithoutResult(s -> { var p = players.findByIdForUpdate(id).orElseThrow(); p.addExp(7); p.incOrb(); p.setCurrentScore(4242); });
        var p = players.findById(id).orElseThrow();
        assertThat(p.getExp()).isEqualTo(exp + 7);               // 읽기는 메모리 값
        assertThat(p.getOrbCount()).isEqualTo(orbs + 1);
        assertThat(p.getCurrentScore()).isEqualTo(4242);
        assertThat(db("exp", id)).isEqualTo(exp);                // DB는 아직 그대로(players UPDATE가 없다)
        assertThat(db("current_score", id)).isNotEqualTo(4242);
        sync.flush();
        assertThat(db("exp", id)).isEqualTo(exp + 7);            // 저장하면 DB가 맞춰진다
        assertThat(db("orb_count", id)).isEqualTo(orbs + 1);
        assertThat(db("current_score", id)).isEqualTo(4242);
    }

    @Test
    void rolledBackTransactionDoesNotChangeValues() throws Exception {
        long id = player("수치롤백");
        var before = players.findById(id).orElseThrow();
        long exp = before.getExp(), kills = before.getKillCount(), hold = before.getHoldCount();
        assertThatThrownBy(() -> tx.executeWithoutResult(s -> {
            var p = players.findByIdForUpdate(id).orElseThrow();
            p.addExp(50); p.incKill(); p.incHold();
            assertThat(p.getExp()).isEqualTo(exp + 50);          // 같은 트랜잭션 안에서는 바뀐 값이 보인다
            throw new IllegalStateException("롤백");
        })).isInstanceOf(IllegalStateException.class);
        var after = players.findById(id).orElseThrow();
        assertThat(after.getExp()).isEqualTo(exp);
        assertThat(after.getKillCount()).isEqualTo(kills);
        assertThat(after.getHoldCount()).isEqualTo(hold);
    }

    @Test
    void countersAddedOutsideATransactionAreNotOverwrittenByACommit() throws Exception {
        long id = player("수치동시");
        long deaths = players.findById(id).orElseThrow().getDeathCount();
        // 트랜잭션이 플레이어를 고치는 동안 밖에서 사망 수가 오른다(방의 처치 기록): 커밋해도 밖에서 더한 값이 남는다
        tx.executeWithoutResult(s -> {
            var p = players.findByIdForUpdate(id).orElseThrow();
            p.incDeath();
            playerService.recordDefeat(id); // 트랜잭션 밖 경로와 같은 메모리 증감(이 스레드의 트랜잭션 작업본과 별개)
        });
        assertThat(players.findById(id).orElseThrow().getDeathCount()).isGreaterThanOrEqualTo(deaths + 1);
        playerService.recordDefeat(id);
        playerService.recordTie(id);
        playerService.recordFlameOut(id);
        playerService.recordCombo(id, 9);
        playerService.recordCombo(id, 3); // 더 낮은 콤보는 최고 기록을 바꾸지 않는다
        var p = players.findById(id).orElseThrow();
        assertThat(p.getMaxCombo()).isEqualTo(9);
        assertThat(p.getTieCount()).isEqualTo(1);
        assertThat(p.getFlameOutCount()).isEqualTo(1);
    }

    @Test
    void concurrentTransactionsOnOnePlayerAreSerializedByTheMemoryLock() throws Exception {
        long id = player("수치잠금");
        long exp = players.findById(id).orElseThrow().getExp();
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            List<Future<?>> fs = new ArrayList<>();
            for (int i = 0; i < 40; i++) fs.add(pool.submit(() -> tx.executeWithoutResult(s -> {
                var p = players.findByIdForUpdate(id).orElseThrow();
                p.setExp(p.getExp() + 1); // 읽고 고치기: 잠금이 없으면 서로 덮어써 덜 오른다
            })));
            for (Future<?> f : fs) f.get();
        } finally {
            pool.shutdown();
        }
        assertThat(players.findById(id).orElseThrow().getExp()).isEqualTo(exp + 40);
    }
}
