package com.trendist.info.controller;

import com.trendist.player.entity.Level;
import com.trendist.player.service.LevelService;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 게임 안내에 공개하는 운영 값(4.17): 가이드가 숫자를 글에 박아 두면 운영에서 값을 바꿀 때 어긋나므로, 가이드 그림이 이 API로 지금 값을 읽어 보여 준다.
 * 로그인 없이 읽는다. 확률처럼 사용자에게 알려야 하는 값만 둔다.
 */
@RestController
@RequestMapping("/api/game-info")
@RequiredArgsConstructor
public class GameInfoController {
    private final SettingService settings;
    private final LevelService levels;

    /** ? 구슬 확률(4.20): 🔥활성 키워드를 얻을 확률(%)과 나머지(가진 키워드를 잃거나 꽝). ! 구슬은 항상 얻는다 */
    public record OrbOdds(int gainPercent, int losePercent) {}

    @GetMapping("/orb-odds")
    public OrbOdds orbOdds() {
        int gain = Math.max(0, Math.min(100, settings.getInt(SettingKeys.ORB_ACTIVE_PERCENT)));
        return new OrbOdds(gain, 100 - gain);
    }

    public record LevelExp(int level, long requiredExp) {}

    /** 모든 레벨(1~100)의 필요 EXP(앞 레벨에서 올라올 때 모아야 하는 양). 가이드의 "레벨별 필요 경험치" 표가 쓴다(levels 표, 1분 캐시) */
    @GetMapping("/levels")
    public java.util.List<LevelExp> allLevels() {
        return levels.all().stream().map(l -> new LevelExp((int) l.getLevel(), l.getRequiredExp())).toList();
    }

    /** 레벨별로 그 레벨로 올라갈 때 필요한 EXP(levels 표의 값 그대로, 누적 아님). levels=10,15,20 처럼 최대 30개, 1~100만 */
    @GetMapping("/level-exp")
    public Map<Integer, Long> levelExp(@RequestParam("levels") java.util.List<Integer> wanted) {
        Map<Integer, Long> out = new LinkedHashMap<>();
        for (Integer lv : wanted.stream().distinct().limit(30).toList()) {
            if (lv == null || lv < 1 || lv > 100) continue;
            try {
                Level row = levels.row(lv);
                out.put(lv, row.getRequiredExp());
            } catch (RuntimeException e) { /* 표에 없는 레벨은 뺀다 */ }
        }
        return out;
    }

    /** 가이드 본문의 `{{설정이름}}` 자리에 채우는 운영 값. 가이드가 쓰는 이름만 내보낸다(그 밖의 설정은 공개하지 않는다) */
    private static final java.util.List<String> GUIDE_VALUE_NAMES = java.util.List.of(
            "absorb_seconds",
            "absorb_tick_seconds",
            "amplify_multiplier",
            "amplify_seconds",
            "attack_exp",
            "barrier_hp_percent",
            "barrier_seconds",
            "berserk_drain_percent",
            "berserk_min_hp_percent",
            "bolt_reach_px",
            "bolt_speed_multiplier",
            "bot_min_players",
            "burst_fuse_seconds",
            "combo_flame_at",
            "combo_max_seconds",
            "confuse_seconds",
            "darkness_seconds",
            "dash_seconds",
            "dash_speed_multiplier",
            "death_lose_percent",
            "exp_per_plus",
            "fireball_count",
            "fireball_interval_seconds",
            "flame_hit_lose_percent",
            "fortify_percent",
            "fortify_seconds",
            "hp_flame_multiplier",
            "hp_hit_seconds",
            "hp_kill_heal_percent",
            "hp_safe_regen_percent",
            "keyword_length_bonus_per_char",
            "keyword_points_per_holder",
            "kill_exp",
            "lose_protect_seconds",
            "max_radius",
            "merge_bonus_base_percent",
            "merge_bonus_decay_percent",
            "merge_bonus_min_percent",
            "merge_expire_hours",
            "merge_fail_max_percent",
            "merge_fail_per_star_percent",
            "min_radius",
            "nickname_change_minutes",
            "offline_keep_seconds",
            "plus_ttl_hours",
            "poison_max_stacks",
            "poison_tick_seconds",
            "poison_ticks",
            "quake_drop_keywords",
            "repel_reach_px",
            "root_seconds",
            "safe_zone_seconds",
            "score_cap",
            "silence_seconds",
            "skill_heal_percent",
            "slow_max_stacks",
            "slow_percent",
            "slow_seconds",
            "stun_seconds",
            "wheel_cooldown_minutes",
            "wheel_unlock_level",
            "zone_seconds",
            "zone_tick_seconds");

    @GetMapping("/guide-values")
    public Map<String, Double> guideValues() {
        Map<String, Double> out = new LinkedHashMap<>();
        for (String name : GUIDE_VALUE_NAMES) out.put(name, settings.getDouble(name));
        return out;
    }
}
