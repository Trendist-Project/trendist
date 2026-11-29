package com.trendist.common.code;

import com.trendist.keyword.entity.DataSource;
import com.trendist.keyword.entity.KeywordState;
import com.trendist.keyword.repository.DataSourceRepository;
import com.trendist.keyword.repository.KeywordStateRepository;
import com.trendist.user.entity.UserState;
import com.trendist.user.repository.UserStateRepository;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** 코드 테이블은 이름으로 찾아 번호를 메모리에 둔다(4.7, 11.1). 시더가 먼저 채운다. */
@Component
@RequiredArgsConstructor
public class CodeTables {
    public static final String USER_NORMAL = "정상";
    public static final String USER_WITHDRAWN = "탈퇴";
    public static final String KW_ACTIVE = "활성";
    public static final String KW_INACTIVE = "비활성";
    public static final String KW_BANNED = "금지";

    private final UserStateRepository userStates;
    private final KeywordStateRepository keywordStates;
    private final DataSourceRepository dataSources;
    private final ConcurrentHashMap<String, Object> cache = new ConcurrentHashMap<>();

    public UserState userState(String name) {
        return (UserState) cache.computeIfAbsent("us:" + name,
                k -> userStates.findByName(name).orElseThrow(() -> new IllegalStateException("user state missing: " + name)));
    }

    public KeywordState keywordState(String name) {
        return (KeywordState) cache.computeIfAbsent("ks:" + name,
                k -> keywordStates.findByName(name).orElseThrow(() -> new IllegalStateException("keyword state missing: " + name)));
    }

    public Long keywordStateId(String name) { return keywordState(name).getId(); }

    /** 가중치는 관리자가 바꿀 수 있으므로 엔티티는 기억하지 않는다: 이름 → 번호만 기억하고 엔티티는 번호로 읽는다(엔티티 2차 캐시라 DB를 치지 않고, 바뀐 가중치도 캐시에 반영돼 있다) */
    public DataSource dataSource(String name) {
        Long id = (Long) cache.computeIfAbsent("ds:" + name,
                k -> dataSources.findByName(name).orElseThrow(() -> new IllegalStateException("data source missing: " + name)).getId());
        return dataSources.findById(id).orElseGet(() -> { cache.remove("ds:" + name); return dataSources.findByName(name).orElseThrow(() -> new IllegalStateException("data source missing: " + name)); });
    }

    public void clear() { cache.clear(); }
}
