package com.trendist.keyword.service;

import com.trendist.keyword.dto.KeywordDtos;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 합성 화면이 쓰는 기준 값(4.42, 4.44). 카드 등급은 별(성) 개수로 정해 화면이 계산하므로(노멀 1성~, 레어 3성~, 에픽 5성~ … 2성씩) 점수 기준은 없고,
 * 합성 실패 확률(성당 %, 상한 %)만 준다.
 */
@Service
@RequiredArgsConstructor
public class KeywordGradeService {
    private final SettingService settings;

    @Transactional(readOnly = true)
    public KeywordDtos.GradeInfo grades() {
        return new KeywordDtos.GradeInfo(settings.getDouble(SettingKeys.MERGE_FAIL_PER_STAR_PERCENT), settings.getDouble(SettingKeys.MERGE_FAIL_MAX_PERCENT));
    }
}
