package com.trendist.keyword;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** 첫 입장 튜토리얼(4.43)이 입력칸에 채워 줄 키워드: 나라마다 시드한 "트랜디스트" */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class TutorialKeywordTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    @Test
    void 튜토리얼_키워드는_트랜디스트이고_활성이며_설명이_있다() throws Exception {
        String token = "Bearer " + JsonPath.read(mvc.perform(post("/api/auth/guest")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(post("/api/players").header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content("{\"nickname\":\"튜토리얼시험\"}")).andExpect(status().isOk());
        String text = JsonPath.read(mvc.perform(get("/api/keywords/tutorial").header("Authorization", token)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8), "$.text");
        assertThat(text).isEqualTo("트랜디스트");
        // 시드한 키워드는 활성이고 유지 기간이 9999-12-31이며 설명이 붙어 있다
        assertThat(jdbc.queryForObject("select s.name from keywords k join keyword_states s on s.id = k.keyword_state_id where k.normalized = '트랜디스트'", String.class)).isEqualTo("활성");
        assertThat(jdbc.queryForObject("select year(external_until) from keywords where normalized = '트랜디스트'", Integer.class)).isEqualTo(9999);
        assertThat(jdbc.queryForObject("select c.comment from keywords k join keyword_ai_comments c on c.id = k.ai_comment_id where k.normalized = '트랜디스트'", String.class)).isNotBlank();
    }
}
