package com.trendist.seed;

import com.trendist.common.code.CodeTables;
import com.trendist.country.entity.Country;
import com.trendist.country.repository.CountryRepository;
import com.trendist.keyword.entity.Keyword;
import com.trendist.keyword.entity.KeywordAiComment;
import com.trendist.keyword.entity.DataSource;
import com.trendist.keyword.repository.KeywordAiCommentRepository;
import com.trendist.keyword.repository.KeywordRepository;
import com.trendist.keyword.support.KeywordNormalizer;
import com.trendist.keyword.support.TrendFormula;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 첫 입장 튜토리얼(4.43)이 입력칸에 채워 줄 키워드 "트랜디스트"(GLOBAL은 "Trendist")를 나라마다 하나씩 둔다.
 * 🔥활성이고 반영 소스는 admin, 유지 기간은 9999-12-31이라 외부 목록 갱신에도 사라지지 않으며, AI 설명(관리자 작성으로 저장해 자동 재작성에서 지킨다)이 붙어 있다.
 * 없는 것만 만들고, 이미 있으면 활성·유지 기간·설명이 비어 있을 때만 채운다(관리자가 금지한 키워드는 그대로 둔다). 앱이 뜰 때마다 돈다.
 */
@Component
@Order(10)
@RequiredArgsConstructor
public class TutorialKeywordSeeder implements ApplicationRunner {
    public static final Instant FOREVER = Instant.parse("9999-12-31T00:00:00Z");

    private record Def(String country, String text, String comment) {}
    private static final List<Def> DEFS = List.of(
            new Def("KR", "트랜디스트", "트렌드를 먼저 찾는 사람이 커지는 게임이에요. 뜨는 키워드를 찾아 추가할수록 내 원이 커지고, 부딪혀서 이기면 키워드를 빼앗아요."),
            new Def("GLOBAL", "Trendist", "A game where the one who spots trends first grows biggest. Add rising keywords to grow your orb, and win bumps to steal more."));

    /** 나라의 튜토리얼 키워드(없는 나라는 null) */
    public static String textFor(String countryCode) {
        for (Def d : DEFS) if (d.country().equals(countryCode)) return d.text();
        return null;
    }

    private final CountryRepository countries;
    private final KeywordRepository keywords;
    private final KeywordAiCommentRepository aiRows;
    private final CodeTables codes;
    private final TrendFormula formula;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Instant now = Instant.now();
        DataSource source = codes.dataSource(DataSource.ADMIN);
        for (Def d : DEFS) {
            Country country = countries.findByCode(d.country()).orElse(null);
            if (country == null) continue;
            String normalized = KeywordNormalizer.normalize(d.text());
            Keyword k = keywords.findByCountryIdAndNormalized(country.getId(), normalized).orElse(null);
            if (k == null) {
                k = new Keyword(country, source, codes.keywordState(CodeTables.KW_ACTIVE), d.text(), normalized);
                k.activate(codes.keywordState(CodeTables.KW_ACTIVE), now);
                k.holdExternal(source, FOREVER);
                k.setTrendValue(formula.trendValue(true, 0, source.getWeight().doubleValue(), normalized.codePointCount(0, normalized.length())));
            } else {
                if (CodeTables.KW_BANNED.equals(k.getKeywordState().getName())) continue; // 관리자가 막은 것은 그대로
                if (!CodeTables.KW_ACTIVE.equals(k.getKeywordState().getName())) k.activate(codes.keywordState(CodeTables.KW_ACTIVE), now);
                if (k.getExternalUntil() == null || k.getExternalUntil().isBefore(FOREVER)) k.holdExternal(source, FOREVER);
            }
            if (k.getAiComment() == null) {
                KeywordAiComment row = KeywordAiComment.create();
                row.write(d.comment(), "ADMIN", now);
                k.attachAiComment(aiRows.save(row));
            } else if (k.getAiComment().getComment() == null || k.getAiComment().getComment().isBlank()) {
                k.getAiComment().write(d.comment(), "ADMIN", now);
            }
            keywords.save(k);
        }
    }
}
