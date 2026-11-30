package com.trendist.info;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.trendist.info.controller.GameInfoController;
import com.trendist.player.service.LevelService;
import com.trendist.setting.service.SettingService;
import org.junit.jupiter.api.Test;

class GameInfoGuideValuesTest {
    @Test
    void exposesOnlyTheGuideSettingsWithTheirCurrentValues() {
        SettingService settings = mock(SettingService.class);
        when(settings.getDouble("slow_percent")).thenReturn(40.0);
        var values = new GameInfoController(settings, mock(LevelService.class)).guideValues();
        assertThat(values).containsEntry("slow_percent", 40.0).containsKeys("wheel_cooldown_minutes", "fireball_count", "merge_expire_hours", "merge_fail_per_star_percent",
                        "merge_fail_max_percent", "merge_bonus_base_percent", "merge_bonus_decay_percent", "merge_bonus_min_percent", "plus_ttl_hours");
        assertThat(values).doesNotContainKeys("jwt_secret", "room_max_players");
    }
}
