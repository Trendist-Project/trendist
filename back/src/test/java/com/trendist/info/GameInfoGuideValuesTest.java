package com.trendist.info;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.trendist.info.controller.GameInfoController;
import com.trendist.player.service.LevelService;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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

    private static Set<String> exposed() {
        SettingService settings = mock(SettingService.class);
        return new GameInfoController(settings, mock(LevelService.class)).guideValues().keySet();
    }

    @Test
    void everyExposedNameIsARealSetting() {
        Set<String> real = new HashSet<>();
        SettingKeys.DEFAULTS.forEach((d) -> real.add(d.name()));
        assertThat(exposed()).allMatch(real::contains);
    }

    /** 가이드 글(front/src/guide/data)의 {{설정이름}}이 모두 노출 목록에 있어야 페이지가 값을 채울 수 있다 */
    @Test
    void everyPlaceholderInTheGuideIsExposed() throws Exception {
        Pattern slot = Pattern.compile("\\{\\{([^}]*)}}");
        Pattern name = Pattern.compile("[a-z_][a-z0-9_]*");
        Set<String> used = new HashSet<>();
        for (String file : new String[] {"ko.json", "en.json"}) {
            Matcher m = slot.matcher(Files.readString(Path.of("../front/src/guide/data", file)));
            while (m.find()) {
                Matcher n = name.matcher(m.group(1).replace("|floor", ""));
                while (n.find()) used.add(n.group());
            }
        }
        assertThat(used).isNotEmpty();
        assertThat(exposed()).containsAll(used);
    }
}
