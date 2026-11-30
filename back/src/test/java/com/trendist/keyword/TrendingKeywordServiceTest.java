package com.trendist.keyword;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.trendist.common.code.CodeTables;
import com.trendist.country.entity.Country;
import com.trendist.country.repository.CountryRepository;
import com.trendist.keyword.repository.KeywordRepository;
import com.trendist.keyword.service.TrendingKeywordService;
import com.trendist.keyword.support.BannedWordFilter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class TrendingKeywordServiceTest {
    @Test
    void returnsTenWithoutBannedAndCachesPerCountry() {
        KeywordRepository keywords = mock(KeywordRepository.class);
        CountryRepository countries = mock(CountryRepository.class);
        CodeTables codes = mock(CodeTables.class);
        BannedWordFilter banned = mock(BannedWordFilter.class);
        Country kr = mock(Country.class);
        when(kr.getId()).thenReturn(1L);
        when(countries.findByCode("KR")).thenReturn(Optional.of(kr));
        when(codes.keywordStateId(CodeTables.KW_ACTIVE)).thenReturn(7L);
        List<Object[]> rows = new ArrayList<>();
        for (int i = 0; i < 14; i++) rows.add(new Object[]{"키워드" + i, "키워드" + i});
        when(keywords.findLatestActive(eq(1L), eq(7L), any())).thenReturn(rows);
        when(banned.contains("KR", "키워드3")).thenReturn(true);

        var svc = new TrendingKeywordService(keywords, countries, codes, banned);
        List<String> first = svc.latest("kr");
        assertThat(first).hasSize(10).doesNotContain("키워드3").startsWith("키워드0");
        svc.latest("KR");
        verify(keywords, times(1)).findLatestActive(eq(1L), eq(7L), any());
        assertThat(svc.latest("XX")).isEmpty();
    }
}
