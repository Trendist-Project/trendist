package com.trendist.keyword.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.trendist.common.code.CodeTables;
import com.trendist.country.repository.CountryRepository;
import com.trendist.keyword.repository.KeywordRepository;
import com.trendist.keyword.support.BannedWordFilter;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 시작 화면 배경에 띄우는 최근 활성 키워드(4.43). 로그인 없이 누구나 부르는 공개 값이라 나라마다 1시간 동안 메모리에 두고 DB를 거의 안 부른다.
 * 금지어가 들어 있는 것은 뺀다. 글자만 내보낸다(점수·보유자 같은 값은 내보내지 않는다).
 */
@Service
@RequiredArgsConstructor
public class TrendingKeywordService {
    public static final int COUNT = 10;
    private final KeywordRepository keywords;
    private final CountryRepository countries;
    private final CodeTables codes;
    private final BannedWordFilter bannedWords;
    private final Cache<String, List<String>> cache = Caffeine.newBuilder().expireAfterWrite(Duration.ofHours(1)).maximumSize(10).build();

    public List<String> latest(String countryCode) {
        String code = countryCode == null ? "" : countryCode.toUpperCase(Locale.ROOT);
        if (code.length() > 10) return List.of();
        return cache.get(code, this::load);
    }

    @Transactional(readOnly = true)
    List<String> load(String code) {
        var country = countries.findByCode(code).orElse(null);
        if (country == null) return List.of();
        Long active = codes.keywordStateId(CodeTables.KW_ACTIVE);
        List<String> out = new ArrayList<>();
        // 금지어로 걸러지는 만큼 여유 있게 읽는다
        for (Object[] row : keywords.findLatestActive(country.getId(), active, PageRequest.of(0, COUNT * 3))) {
            String text = (String) row[0], normalized = (String) row[1];
            if (bannedWords.contains(code, normalized)) continue;
            out.add(text);
            if (out.size() >= COUNT) break;
        }
        return List.copyOf(out);
    }
}
