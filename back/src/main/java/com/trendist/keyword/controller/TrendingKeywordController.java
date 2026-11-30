package com.trendist.keyword.controller;

import com.trendist.keyword.service.TrendingKeywordService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 시작 화면용 공개 값: 그 나라의 최근 활성 키워드 글자 10개(로그인 불필요, 1시간 캐시). */
@RestController
@RequestMapping("/api/game-info")
@RequiredArgsConstructor
public class TrendingKeywordController {
    private final TrendingKeywordService trending;

    @GetMapping("/trending-keywords")
    public List<String> latest(@RequestParam("country") String country) {
        return trending.latest(country);
    }
}
