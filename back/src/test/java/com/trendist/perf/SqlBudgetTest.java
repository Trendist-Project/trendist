package com.trendist.perf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.trendist.keyword.entity.DataSource;
import com.trendist.keyword.job.KeywordJobs;
import com.trendist.keyword.repository.KeywordRepository;
import com.trendist.keyword.service.KeywordService;
import com.trendist.player.service.PlayerService;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 게임 중 자주 일어나는 작업이 SQL을 몇 개 치는지 잰다(성능 회귀 방지). 보관함·카운터는 메모리가 원천이라 대부분 0에 가까워야 한다.
 * 결과는 표준 출력에 "[sql] 작업 n" 으로 남긴다.
 */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.session_factory.statement_inspector=com.trendist.perf.SqlCounter")
@ActiveProfiles("test")
@AutoConfigureMockMvc
class SqlBudgetTest {
    @Autowired MockMvc mvc;
    @Autowired KeywordService keywordService;
    @Autowired KeywordRepository keywords;
    @Autowired PlayerService playerService;
    @Autowired KeywordJobs jobs;
    @Autowired SettingService settings;
    @Autowired com.trendist.keyword.service.KeywordActivityService activity;

    private final Map<String, Integer> measured = new LinkedHashMap<>();

    @BeforeEach
    void noRandomMerge() {
        settings.update(1, SettingKeys.MERGE_BONUS_BASE_PERCENT, "0");
        settings.update(1, SettingKeys.MERGE_FAIL_PER_STAR_PERCENT, "0");
    }

    @AfterEach
    void restore() {
        settings.update(1, SettingKeys.MERGE_BONUS_BASE_PERCENT, "40");
        settings.update(1, SettingKeys.MERGE_FAIL_PER_STAR_PERCENT, "10");
        measured.forEach((k, v) -> System.out.println("[sql] " + k + " " + v));
    }

    private record Me(String token, long userId, long playerId) {}

    private Me player(String nickname) throws Exception {
        MvcResult g = mvc.perform(post("/api/auth/guest")).andExpect(status().isOk()).andReturn();
        String token = JsonPath.read(g.getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(post("/api/players").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"nickname\":\"" + nickname + "\"}")).andExpect(status().isOk());
        String me = mvc.perform(get("/api/me").header("Authorization", "Bearer " + token)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return new Me(token, ((Number) JsonPath.read(me, "$.userId")).longValue(), ((Number) JsonPath.read(me, "$.player.id")).longValue());
    }

    private List<Long> giveKeywords(Me me, String prefix, int n) {
        List<String> texts = new ArrayList<>();
        for (int i = 0; i < n; i++) texts.add(prefix + (char) ('가' + i / 20) + (char) ('가' + i % 20));
        keywordService.applyExternalTitles("KR", DataSource.GOOGLE, texts);
        List<Long> ids = new ArrayList<>();
        for (String t : texts) { keywordService.plus(me.userId(), t); ids.add(keywords.findByCountryIdAndNormalized(1L, t).orElseThrow().getId()); }
        return ids;
    }

    private int sql(String name, Runnable r) {
        int before = SqlCounter.count();
        SqlCounter.clearKinds();
        r.run();
        int n = SqlCounter.count() - before;
        measured.put(name, n);
        System.out.println("[sql-kinds] " + name + " " + new java.util.TreeMap<>(SqlCounter.takeKinds()));
        return n;
    }

    @Test
    void measureHotPaths() throws Exception {
        Me a = player("측정가"), b = player("측정나");
        List<Long> aIds = giveKeywords(a, "측정갑", 30);
        giveKeywords(b, "측정을", 30);

        sql("plus(새 키워드)", () -> { keywordService.applyExternalTitles("KR", DataSource.GOOGLE, List.of("측정새키워드")); });
        sql("plus 한 번", () -> keywordService.plus(a.userId(), "측정새키워드"));
        sql("myKeywords", () -> keywordService.myKeywords(a.userId()));
        sql("openOrb ×10", () -> { for (int i = 0; i < 10; i++) keywordService.openOrb(a.playerId()); });
        sql("gainFromBot ×5", () -> { for (int i = 0; i < 5; i++) keywordService.gainFromBot(a.playerId()); });
        sql("stealRandom ×5", () -> { for (int i = 0; i < 5; i++) keywordService.stealRandom(b.playerId(), a.playerId()); });
        sql("loseRandom ×5", () -> { for (int i = 0; i < 5; i++) keywordService.loseRandom(b.playerId()); });
        sql("loseFraction 50%", () -> keywordService.loseFraction(b.playerId(), 50));
        var merged = keywordService.merge(a.userId(), aIds.get(22), aIds.get(23)); // 활동 그래프용 합성 키워드(측정 밖)
        sql("merge", () -> keywordService.merge(a.userId(), aIds.get(0), aIds.get(1)));
        sql("mergedActivity 24h", () -> activity.mergedActivity(a.userId(), merged.keyword().keywordId(), "24h"));
        sql("mergedActivity 30d", () -> activity.mergedActivity(a.userId(), merged.keyword().keywordId(), "30d"));
        sql("autoMerge 20장", () -> keywordService.autoMerge(a.userId(), aIds.subList(2, 22)));
        sql("recordDefeat ×5", () -> { for (int i = 0; i < 5; i++) playerService.recordDefeat(a.playerId()); });
        sql("job everyMinute", jobs::everyMinute);
        sql("job hourly", jobs::hourly);

        // 상한: 보관함·카운터·플레이어 수치·잠금이 메모리라 게임 작업은 거의 DB를 치지 않아야 한다(칭호를 처음 받을 때의 INSERT, 키워드 목록 5초 캐시 등만 남는다).
        // 넘으면 어딘가에서 다시 DB를 치기 시작한 것이다. 배치 작업은 같은 DB를 쓰는 다른 시험이 만든 데이터 양에 따라 달라 상한을 두지 않는다
        org.assertj.core.api.SoftAssertions soft = new org.assertj.core.api.SoftAssertions();
        soft.assertThat(measured.get("openOrb ×10")).as("openOrb ×10").isLessThanOrEqualTo(15);
        soft.assertThat(measured.get("gainFromBot ×5")).as("gainFromBot ×5").isLessThanOrEqualTo(15);
        soft.assertThat(measured.get("stealRandom ×5")).as("stealRandom ×5").isLessThanOrEqualTo(10);
        soft.assertThat(measured.get("loseRandom ×5")).as("loseRandom ×5").isLessThanOrEqualTo(5);
        soft.assertThat(measured.get("loseFraction 50%")).as("loseFraction 50%").isLessThanOrEqualTo(5);
        soft.assertThat(measured.get("merge")).as("merge").isLessThanOrEqualTo(10);
        soft.assertThat(measured.get("autoMerge 20장")).as("autoMerge 20장").isLessThanOrEqualTo(12);
        soft.assertThat(measured.get("recordDefeat ×5")).as("recordDefeat ×5").isLessThanOrEqualTo(6);
        soft.assertThat(measured.get("mergedActivity 24h")).as("mergedActivity 24h").isLessThanOrEqualTo(6);
        soft.assertThat(measured.get("mergedActivity 30d")).as("mergedActivity 30d").isLessThanOrEqualTo(6);
        soft.assertAll();
    }
}
