package com.trendist.keyword.support;

import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 4.8의 식(개정: 활동 인원을 쓰지 않는다).
 * 🔥활성이면 trend_value = round(소스 가중치 × 가진 사람 수 × 보유자당 점수) + round(공백을 뺀 글자 수 × 글자당 점수), 아니면 0.
 * 키워드 점수 = trend_value(트렌드 값이 곧 내 유행도에 더해지는 점수). 상한은 없다(4.44).
 * 합성 키워드의 점수는 구성 원본(1성) 점수의 합 × 별 개수(구성 원본 수)다({@link #mergedValue}).
 */
@Component
@RequiredArgsConstructor
public class TrendFormula {
    private final SettingService settings;

    public long trendValue(boolean active, long holders, double weight) {
        return trendValue(active, holders, weight, 0);
    }

    /** normalizedLength: 정규화 값(공백 제거)의 글자 수. 글자 수 가점(4.44)에 쓴다. */
    public long trendValue(boolean active, long holders, double weight, int normalizedLength) {
        if (!active) return 0;
        long byHolders = Math.round(Math.max(0, weight * Math.max(0, holders) * settings.getDouble(SettingKeys.KEYWORD_POINTS_PER_HOLDER)));
        long bonus = Math.round(Math.max(0, normalizedLength) * settings.getDouble(SettingKeys.KEYWORD_LENGTH_BONUS_PER_CHAR));
        return byHolders + bonus; // 상한 없음(4.44)
    }

    /** 합성 점수(4.44): 구성 원본(1성) 키워드 점수의 합 × 별 개수. */
    public long mergedValue(long partSum, int stars) {
        return Math.max(0, partSum) * Math.max(1, stars);
    }

    /** 합성 실패 확률(%): 결과 성 × 성당 확률, 상한까지. 2성 20%, 3성 30%, … 기본 상한 90%. */
    public double mergeFailPercent(int stars) {
        double per = settings.getDouble(SettingKeys.MERGE_FAIL_PER_STAR_PERCENT), max = settings.getDouble(SettingKeys.MERGE_FAIL_MAX_PERCENT);
        return Math.max(0, Math.min(max, per * Math.max(0, stars)));
    }

    /**
     * +1성 보너스 확률(%, 4.44): 합성 결과의 성(보너스 전)이 높을수록 낮다. base × (decay/100)^(성 − 2). 2성 미만은 base.
     */
    public double mergeBonusPercent(int stars) {
        double base = settings.getDouble(SettingKeys.MERGE_BONUS_BASE_PERCENT);
        double decay = settings.getDouble(SettingKeys.MERGE_BONUS_DECAY_PERCENT) / 100.0;
        if (base <= 0) return 0; // 기본 확률 0이면 보너스 자체가 없다(최소값도 적용하지 않는다)
        double min = settings.getDouble(SettingKeys.MERGE_BONUS_MIN_PERCENT);
        return Math.min(100, Math.max(min, base * Math.pow(decay, Math.max(0, stars - 2))));
    }

    public long expScore(long exp) { return Math.min(exp, settings.getInt(SettingKeys.EXP_SCORE_CAP)); }
}
