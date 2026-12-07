package com.trendist.setting.support;

import java.util.List;

/** settings 테이블의 이름과 기본값(13.3). 시더가 없는 행만 넣는다(11.3). */
public final class SettingKeys {
    private SettingKeys() {}

    public record Def(String name, String value, double min, double max, String description) {}

    public static final String EXTERNAL_CONFIRM_HEAT = "external_confirm_heat";
    public static final String EXP_SCORE_CAP = "exp_score_cap";
    public static final String PLUS_TTL_HOURS = "plus_ttl_hours";
    public static final String ACTIVATE_HOLDERS = "activate_holders";
    /** 키워드 점수(4.8): 🔥 키워드를 가진 사람 한 명당 더하는 점수 */
    public static final String KEYWORD_POINTS_PER_HOLDER = "keyword_points_per_holder";
    public static final String KEYWORD_LENGTH_BONUS_PER_CHAR = "keyword_length_bonus_per_char";
    public static final String MERGE_ENABLED = "merge_enabled";
    public static final String MERGE_EXPIRE_HOURS = "merge_expire_hours";
    public static final String MERGE_BONUS_BASE_PERCENT = "merge_bonus_base_percent";
    public static final String MERGE_BONUS_DECAY_PERCENT = "merge_bonus_decay_percent";
    public static final String MERGE_BONUS_MIN_PERCENT = "merge_bonus_min_percent";
    public static final String MERGE_FAIL_PER_STAR_PERCENT = "merge_fail_per_star_percent";
    public static final String MERGE_FAIL_MAX_PERCENT = "merge_fail_max_percent";
    public static final String EXP_PER_PLUS = "exp_per_plus";
    public static final String ATTACK_EXP = "attack_exp";
    public static final String KILL_EXP = "kill_exp";
    public static final String WORLD_SIZE = "world_size";
    public static final String MIN_RADIUS = "min_radius";
    public static final String EAT_MIN_REACH = "eat_min_reach";
    public static final String MAX_RADIUS = "max_radius";
    public static final String AREA_GROW_SPEED = "area_grow_speed";
    public static final String AREA_SHRINK_SPEED = "area_shrink_speed";
    public static final String OFFLINE_KEEP_SECONDS = "offline_keep_seconds";
    public static final String SCORE_CAP = "score_cap";
    public static final String MAX_SPEED = "max_speed";
    public static final String ZOOM_FACTOR = "zoom_factor";
    public static final String VIEW_RANGE_MULTIPLIER = "view_range_multiplier";
    public static final String BIG_RATIO = "collision_big_ratio";
    public static final String KNOCKBACK_CAP = "collision_knockback_cap";
    public static final String KNOCKBACK_SECONDS = "collision_knockback_seconds";
    public static final String KNOCKBACK_DISTANCE = "collision_knockback_distance";
    public static final String LOSE_PROTECT_SECONDS = "lose_protect_seconds";
    public static final String NICKNAME_CHANGE_MINUTES = "nickname_change_minutes";
    public static final String ORB_MAX = "orb_max";
    public static final String ORB_SPAWN_SECONDS = "orb_spawn_seconds";
    public static final String ORB_DENSITY = "orb_density";
    /** 한 방(나라)에 들어올 수 있는 사람 수. 0이면 제한 없음 */
    public static final String ROOM_MAX_PLAYERS = "room_max_players";
    public static final String BOT_PLAYERS = "bot_players";
    public static final String BOT_MIN_PLAYERS = "bot_min_players";
    public static final String BOT_CAP_RATIO = "bot_cap_ratio";
    public static final String ORB_SPAWN_PERCENT = "orb_spawn_percent";
    public static final String ORB_ACTIVE_PERCENT = "orb_active_percent";
    public static final String RANK_TITLE_MIN_PLAYERS = "rank_title_min_players";
    public static final String EXTERNAL_HOLD_HOURS = "external_hold_hours";
    public static final String SAFE_CENTER_RATIO = "safe_center_ratio";
    public static final String SAFE_CENTER_MIN = "safe_center_min";
    public static final String SAFE_ZONE_RATIO = "safe_zone_ratio";
    public static final String SAFE_ZONE_MIN = "safe_zone_min";
    public static final String SAFE_ZONE_DENSITY = "safe_zone_density";
    public static final String SAFE_ZONE_MAX = "safe_zone_max";
    public static final String SAFE_ZONE_SECONDS = "safe_zone_seconds";
    public static final String CUSTOMIZE_UNLOCK_LEVEL = "customize_unlock_level";
    public static final String ART_CHANGE_MINUTES = "art_change_minutes";
    public static final String DASH_SPEED_MULTIPLIER = "dash_speed_multiplier";
    public static final String DASH_SECONDS = "dash_seconds";
    public static final String REPEL_SPEED_MULTIPLIER = "repel_speed_multiplier";
    public static final String REPEL_REACH_PX = "repel_reach_px";
    public static final String REPEL_KNOCKBACK = "repel_knockback";
    public static final String HOOK_REACH_PX = "hook_reach_px";
    public static final String BOLT_REACH_PX = "bolt_reach_px";
    public static final String BOLT_SPEED_MULTIPLIER = "bolt_speed_multiplier";
    public static final String HOOK_SECONDS = "hook_seconds";
    public static final String HOOK_PULL_SECONDS = "hook_pull_seconds";
    public static final String INVINCIBILITY_SECONDS = "invincibility_seconds";
    public static final String SKILL_HEAL_PERCENT = "skill_heal_percent";
    // 스킬 수치(4.33). 방은 이름 그대로 SkillConfig로 받는다(기본값은 SkillConfig.DEFAULT_PARAMS와 같아야 한다)
    public static final String POISON_TICKS = "poison_ticks";
    public static final String POISON_TICK_SECONDS = "poison_tick_seconds";
    public static final String POISON_MAX_STACKS = "poison_max_stacks";
    public static final String DARKNESS_SECONDS = "darkness_seconds";
    public static final String CLEANSE_IMMUNE_SECONDS = "cleanse_immune_seconds";
    public static final String SLOW_SECONDS = "slow_seconds";
    public static final String SLOW_PERCENT = "slow_percent";
    public static final String SLOW_MAX_STACKS = "slow_max_stacks";
    public static final String STUN_SECONDS = "stun_seconds";
    public static final String ROOT_SECONDS = "root_seconds";
    public static final String SILENCE_SECONDS = "silence_seconds";
    public static final String CONFUSE_SECONDS = "confuse_seconds";
    public static final String AMPLIFY_SECONDS = "amplify_seconds";
    public static final String AMPLIFY_MULTIPLIER = "amplify_multiplier";
    public static final String FORTIFY_SECONDS = "fortify_seconds";
    public static final String FORTIFY_PERCENT = "fortify_percent";
    public static final String BARRIER_SECONDS = "barrier_seconds";
    public static final String BARRIER_HP_PERCENT = "barrier_hp_percent";
    public static final String BERSERK_DRAIN_PERCENT = "berserk_drain_percent";
    public static final String BERSERK_MIN_HP_PERCENT = "berserk_min_hp_percent";
    public static final String FIREBALL_COUNT = "fireball_count";
    public static final String FIREBALL_INTERVAL_SECONDS = "fireball_interval_seconds";
    public static final String QUAKE_DROP_KEYWORDS = "quake_drop_keywords";
    public static final String ABSORB_SECONDS = "absorb_seconds";
    public static final String ABSORB_TICK_SECONDS = "absorb_tick_seconds";
    public static final String ZONE_REACH_PX = "zone_reach_px";
    public static final String ZONE_SECONDS = "zone_seconds";
    public static final String ZONE_TICK_SECONDS = "zone_tick_seconds";
    public static final String BURST_FUSE_SECONDS = "burst_fuse_seconds";
    public static final String SKILL_HIT_DAMAGE_PERCENT = "skill_hit_damage_percent";
    public static final String DAILY_RESET_HOUR = "daily_reset_hour";
    public static final String DAILY_RESET_MINUTE = "daily_reset_minute";
    public static final String WHEEL_ENABLED = "wheel_enabled";
    public static final String WHEEL_UNLOCK_LEVEL = "wheel_unlock_level";
    public static final String WHEEL_COOLDOWN_MINUTES = "wheel_cooldown_minutes";
    public static final String WHEEL_WEIGHT_1 = "wheel_weight_1";
    public static final String WHEEL_WEIGHT_2 = "wheel_weight_2";
    public static final String WHEEL_WEIGHT_3 = "wheel_weight_3";
    public static final String WHEEL_WEIGHT_4 = "wheel_weight_4";
    public static final String WHEEL_WEIGHT_5 = "wheel_weight_5";
    public static final String WHEEL_WEIGHT_6 = "wheel_weight_6";
    public static final String WHEEL_WEIGHT_8 = "wheel_weight_8";
    public static final String WHEEL_WEIGHT_10 = "wheel_weight_10";
    public static final String WHEEL_WEIGHT_15 = "wheel_weight_15";
    public static final String WHEEL_WEIGHT_20 = "wheel_weight_20";
    public static final String STEALTH_SECONDS = "stealth_seconds";
    public static final String COMBO_FLAME_AT = "combo_flame_at";
    public static final String AI_COMMENT_ENABLED = "ai_comment_enabled";
    public static final String AI_COMMENT_BATCH_SIZE = "ai_comment_batch_size";
    public static final String AI_COMMENT_DAILY_MAX = "ai_comment_daily_max";
    // 어뷰징 방지(9.5): 봇·매크로 수준만 막고 사람이 할 수 있는 속도는 넉넉히 허용한다. 0이면 그 제한을 끈다
    public static final String LIMIT_PLUS_BURST = "limit_plus_burst";
    public static final String LIMIT_PLUS_HOURLY = "limit_plus_hourly";
    public static final String LIMIT_SEARCH_BURST = "limit_search_burst";
    public static final String LIMIT_SEARCH_HOURLY = "limit_search_hourly";
    public static final String LIMIT_NEW_KEYWORD_HOURLY = "limit_new_keyword_hourly";
    public static final String LIMIT_NEW_KEYWORD_DAILY = "limit_new_keyword_daily";
    public static final String LIMIT_GUEST_HOURLY_IP = "limit_guest_hourly_ip";
    public static final String LIMIT_GUEST_DAILY_IP = "limit_guest_daily_ip";
    public static final String LIMIT_COMMENT_PER_MINUTE = "limit_comment_per_minute";
    public static final String LIMIT_COMMENT_DAILY = "limit_comment_daily";
    public static final String LIMIT_REPORT_PER_MINUTE = "limit_report_per_minute";
    public static final String LIMIT_REPORT_DAILY = "limit_report_daily";
    public static final String LIMIT_CHAT_BURST = "limit_chat_burst";
    public static final String LIMIT_REPEAT_SECONDS = "limit_repeat_seconds";
    public static final String LIMIT_WS_PREAUTH_IP = "limit_ws_preauth_ip";
    public static final String AI_COMMENT_GROUNDING = "ai_comment_grounding";
    public static final String COMBO_BOT_COUNTS = "combo_bot_counts";
    public static final String COMBO_MAX_SECONDS = "combo_max_seconds";
    public static final String HP_ENABLED = "hp_enabled";
    public static final String HP_MAX = "hp_max";
    public static final String HP_HIT_SECONDS = "hp_hit_seconds";
    public static final String HP_FLAME_MULTIPLIER = "hp_flame_multiplier";
    public static final String HP_FLAME_COUNTER = "hp_flame_counter";
    public static final String HP_SAFE_REGEN_PERCENT = "hp_safe_regen_percent";
    public static final String HP_PUBLIC = "hp_public";
    public static final String HP_KILL_HEAL_PERCENT = "hp_kill_heal_percent";
    public static final String DEATH_LOSE_PERCENT = "death_lose_percent";
    public static final String FLAME_HIT_LOSE_PERCENT = "flame_hit_lose_percent";
    public static final String ARENA_BG = "arena_bg";
    public static final String ARENA_LIGHT_MODE = "arena_light_mode";
    public static final String ARENA_LIGHT_FIXED = "arena_light_fixed";
    public static final String ARENA_WEATHER_MODE = "arena_weather_mode";
    public static final String ARENA_WEATHER_FIXED = "arena_weather_fixed";
    public static final String ARENA_KR_LAT = "arena_kr_lat";
    public static final String ARENA_KR_LON = "arena_kr_lon";
    public static final String ARENA_GLOBAL_LAT = "arena_global_lat";
    public static final String ARENA_GLOBAL_LON = "arena_global_lon";
    // 트렌드 시티(시민·경찰·수배·체포·감옥)
    public static final String CITY_ENABLED = "city_enabled";
    public static final String CITY_POLICE_RATIO = "city_police_ratio";
    public static final String CITY_POLICE_MIN_LEVEL = "city_police_min_level";
    public static final String CITY_SPAWN_PROTECT_SECONDS = "city_spawn_protect_seconds";
    public static final String CITY_ARREST_SECONDS = "city_arrest_seconds";
    public static final String CITY_ARREST_MARGIN_PX = "city_arrest_margin_px";
    public static final String CITY_WANTED_CLEAR_SECONDS = "city_wanted_clear_seconds";
    public static final String CITY_ALLEY_CLEAR_PERCENT = "city_alley_clear_percent";
    public static final String CITY_JAIL_SECONDS = "city_jail_seconds";
    public static final String CITY_JAIL_MIN_SECONDS = "city_jail_min_seconds";
    public static final String CITY_WANTED_ORB_EXTRA = "city_wanted_orb_extra";
    public static final String CITY_EVENT_INTERVAL_SECONDS = "city_event_interval_seconds";
    public static final String CITY_EVENT_SECONDS = "city_event_seconds";
    public static final String CITY_TRUCK_ORBS = "city_truck_orbs";
    public static final String CITY_TRUCK_ROB_STARS = "city_truck_rob_stars";
    public static final String CITY_SALE_ORB_PERCENT = "city_sale_orb_percent";
    public static final String CITY_SHUFFLE_MINUTES = "city_shuffle_minutes";
    public static final String CITY_SHUFFLE = "city_shuffle";
    public static final String CITY_ARREST_EXP = "city_arrest_exp";
    public static final String CITY_ARREST_LOSE_PERCENT = "city_arrest_lose_percent";
    public static final String CITY_BOUNTY_PER_STAR = "city_bounty_per_star";
    public static final String CITY_PATROL_AT_3 = "city_patrol_at_3";
    public static final String CITY_PATROL_AT_5 = "city_patrol_at_5";
    public static final String CITY_PATROL_MAX = "city_patrol_max";
    public static final String CITY_PATROL_SPEED_PERCENT = "city_patrol_speed_percent";
    public static final String CITY_PATROL_DASH_SECONDS = "city_patrol_dash_seconds";
    public static final String CITY_PATROL_DASH_COOLDOWN_SECONDS = "city_patrol_dash_cooldown_seconds";
    public static final String CITY_PATROL_VIEW_PX = "city_patrol_view_px";
    public static final String CITY_BOT_POLICE = "city_bot_police";
    public static final String CITY_BOT_POLICE_VIEW_PX = "city_bot_police_view_px";
    public static final String CITY_POLICE_SHIFT_SECONDS = "city_police_shift_seconds";
    public static final String CITY_POLICE_CALL_INTERVAL_SECONDS = "city_police_call_interval_seconds";
    public static final String CITY_POLICE_COOLDOWN_SECONDS = "city_police_cooldown_seconds";
    public static final String CITY_WALLS = "city_walls";
    public static final String CITY_MAP_SIZE = "city_map_size";
    public static final String CITY_HOSPITAL_HEAL_PERCENT = "city_hospital_heal_percent";
    public static final String CITY_RESIDENTIAL_HEAL_PERCENT = "city_residential_heal_percent";
    public static final String CITY_BANK_ORB_PERCENT = "city_bank_orb_percent";
    public static final String CITY_MARKET_ORB_PERCENT = "city_market_orb_percent";
    public static final String CITY_BROADCAST_VIEW_PERCENT = "city_broadcast_view_percent";
    public static final String CITY_DOWNTOWN_VIEW_PERCENT = "city_downtown_view_percent";

    public static final List<Def> DEFAULTS = List.of(
            // 트렌드 값(4.8): 가진 비율 s = 가진 사람 / max(활동 인원, 최소 인원). s가 최고점 비율이면 최대 기준값
            new Def(EXTERNAL_CONFIRM_HEAT, "10", 0, 100, "외부 확인 관심도"),
            new Def(EXP_SCORE_CAP, "0", 0, 1000, "EXP 점수 반영 상한(기본 0 = 레벨·EXP는 원 크기와 싸움 판정에 관여하지 않고 점수는 키워드로만 정해진다)"),
            new Def(PLUS_TTL_HOURS, "24", 1, 168, "+ 삭제 시간"),
            new Def(ACTIVATE_HOLDERS, "3", 1, 1000, "🔥활성 전환 인원"),
            // 키워드 합성(4.44): 글자 수 가점과 합성 규칙. 점수에는 상한이 없다
            new Def(KEYWORD_POINTS_PER_HOLDER, "1", 0, 1000, "보유자당 점수: 🔥 키워드를 가진 사람 한 명당 키워드 점수에 더하는 점수(× 소스 가중치)"),
            new Def(KEYWORD_LENGTH_BONUS_PER_CHAR, "1", 0, 100, "키워드 글자 수 가점: 공백을 뺀 글자 하나당 🔥 키워드 점수에 더하는 점수(0이면 끔)"),
            new Def(MERGE_ENABLED, "1", 0, 1, "키워드 합성 켜기(1) / 끄기(0)"),
            new Def(MERGE_EXPIRE_HOURS, "24", 1, 720, "합성 키워드 유지 시간(합성한 시점부터, 몇 성이든 같다)"),
            new Def(MERGE_BONUS_BASE_PERCENT, "40", 0, 100, "합성 +1성 보너스 확률: 결과가 2성일 때의 확률(0이면 보너스 없음)"),
            new Def(MERGE_BONUS_MIN_PERCENT, "5", 0, 100, "합성 +1성 보너스 확률의 최소값(%): 높은 성에서 확률이 줄어도 이 값 밑으로는 내려가지 않는다(기본 확률이 0이면 보너스 자체가 없음)"),
            new Def(MERGE_FAIL_PER_STAR_PERCENT, "10", 0, 100, "합성 실패 확률: 결과 성 하나당 더해지는 %(10이면 2성 20%, 3성 30%). 실패하면 재료 중 점수가 낮은 쪽이 사라진다"),
            new Def(MERGE_FAIL_MAX_PERCENT, "90", 0, 100, "합성 실패 확률의 상한(%)"),
            new Def(MERGE_BONUS_DECAY_PERCENT, "50", 1, 99, "합성 +1성 보너스 확률 감소율: 결과 성이 1 오를 때마다 확률이 이 비율로 줄어든다(50 = 절반)"),
            new Def(EXP_PER_PLUS, "1", 0, 100, "+ 한 번의 EXP"),
            new Def(ATTACK_EXP, "1", 0, 100, "공격에 성공할 때마다 얻는 EXP(키워드를 빼앗거나 잃게 한 것마다, 봇이 상대여도, 불꽃으로 모두 잃게 해도 한 번)"),
            new Def(KILL_EXP, "5", 0, 1000, "상대를 죽였을 때 얻는 EXP(키워드가 없는 사람·봇을 쓰러뜨렸을 때)"),
            new Def(WORLD_SIZE, "48000", 1000, 50000, "기준 맵 한 변"),
            new Def(MIN_RADIUS, "50", 4, 100, "최소 반지름(고정값. 점수 0일 때의 원 크기)"),
            new Def(EAT_MIN_REACH, "64", 0, 300, "구슬 먹는 거리 최소값(원 중심에서 구슬 중심까지. 작은 원도 이만큼 떨어진 구슬은 먹는다)"),
            new Def(OFFLINE_KEEP_SECONDS, "60", 0, 3600, "연결이 끊겨도 원이 아레나에 남아 있는 시간: 끊긴 자리에 그대로 남아 공격받거나 방어하는 등 남아 있는 사람처럼 동작하다가, 이 시간이 지나면 아레나에서 뺀다(0이면 끊기는 순간 뺀다). 그 뒤 접속하면 가운데 세이프존에서 시작한다"),
            new Def(AREA_GROW_SPEED, "300", 0, 10000, "활동 영역이 커지는 속도: 한 변이 1초에 이만큼(px)씩만 커진다(0이면 바로 커짐). 사람·봇이 들어올 때 맵 벽이 갑자기 튀지 않고 부드럽게 움직이게 한다"),
            new Def(AREA_SHRINK_SPEED, "60", 0, 10000, "활동 영역이 줄어드는 속도: 한 변이 1초에 이만큼(px)씩만 줄어든다(0이면 바로 줄어듦). 사람이 한꺼번에 나가거나 서버를 다시 켜도 원이 가장자리로 한꺼번에 밀리지 않게 한다"),
            new Def(MAX_RADIUS, "300", 20, 2500, "최대 반지름(고정값. 맵 크기와 관계없다)"),
            new Def(SCORE_CAP, "2000", 1, 1000000, "크기 상한 점수(S_cap)"),
            new Def(MAX_SPEED, "1000", 50, 10000, "최대 속도(모든 플레이어 동일)"),
            new Def(ZOOM_FACTOR, "280", 1, 10000, "줌 계수"),
            new Def(VIEW_RANGE_MULTIPLIER, "2", 0.5, 6, "시야 배율: 화면이 보여 주는 영역을 가로·세로로 몇 배 넓게 할지(기본 2 = 이전보다 가로·세로 2배, 1 = 이전과 같음). 클수록 멀리 보이지만 원·구슬이 작게 보인다. 접속 중인 사람에게도 1초 안에 반영된다"),
            new Def(BIG_RATIO, "1.15", 1, 5, "큰 쪽 판정 비율"),
            new Def(KNOCKBACK_CAP, "3", 1, 10, "튕김 세기 상한. 작은 쪽은 크기 비율만큼 더 멀리 튕긴다"),
            new Def(KNOCKBACK_SECONDS, "0.5", 0.05, 5, "튕김이 멈출 때까지 걸리는 시간. 처음에 빠르고 점점 느려진다"),
            // 튕기는 거리 = 최대 속도(px/s) × 이 값 × 세기. 1이면 최대 속도로 1초 동안 가는 거리만큼 튕긴다
            new Def(KNOCKBACK_DISTANCE, "0.6", 0, 5, "튕기는 거리: 최대 속도로 몇 초 동안 가는 거리만큼인지(같은 크기끼리 기준)"),
            new Def(LOSE_PROTECT_SECONDS, "3", 0, 600, "키워드를 잃은 뒤 무적 시간. 모두의 화면에 카운트다운이 보인다"),
            new Def(NICKNAME_CHANGE_MINUTES, "5", 0, 10080, "닉네임 변경 간격(나라별)"),
            // ? 구슬 목표 개수 = 지금 활동 영역 넓이(100만 px² 단위) × 밀도. 맵이 넓어지면 같은 비율로 늘어난다(4.20).
            new Def(ORB_DENSITY, "2.2", 0, 50, "? 구슬 밀도: 1,000×1,000px 넓이마다 떠 있는 개수(0이면 끔)"),
            new Def(ORB_MAX, "300", 0, 5000, "방에 동시에 떠 있는 ? 구슬 수 상한(0이면 끔). 밀도로 정한 목표가 이보다 크면 이 값까지만"),
            new Def(ORB_SPAWN_SECONDS, "5", 0.5, 600, "? 구슬이 생기는 간격"),
            new Def(ORB_SPAWN_PERCENT, "5", 1, 100, "? 구슬이 간격마다 목표 개수의 몇 %씩 생기는지(최소 1개). 5%면 빈 아레나가 약 20번의 간격에 다 찬다"),
            // NPC 봇(4.21): 사람 + 봇이 이 수가 되도록 채운다. 봇은 키워드 없이 방 메모리의 점수만 가진다
            new Def(ROOM_MAX_PLAYERS, "0", 0, 100000, "방 인원 상한: 한 방(나라)에 동시에 들어올 수 있는 사람 수(봇 제외). 가득 차면 잠시 뒤 다시 들어온다. 0이면 제한 없음"),
            new Def(BOT_PLAYERS, "20", 0, 200, "방 인원(사람 + 봇)이 이 수보다 적으면 봇으로 채운다(기본 20: 사람 3명이면 봇 17)"),
            // 사람이 많아도 봇이 하나도 없으면 봇 이기기(보상·칭호)를 할 수 없으므로 최소 인원을 둔다. 봇을 아예 없애려면 두 값 모두 0
            new Def(BOT_MIN_PLAYERS, "1", 0, 200, "봇 최소 인원: 사람이 있으면 방 인원과 관계없이 봇을 이 수 이상 둔다(0이면 사람이 많을 때 봇 없음)"),
            new Def(BOT_CAP_RATIO, "2.0", 0.1, 10, "봇 유행도 상한: 그 방에 접속 중인 사람 유행도 평균의 이 배수(1이면 평균, 기본 2배)"),
            new Def(RANK_TITLE_MIN_PLAYERS, "10", 1, 1000, "순위 칭호(핫스타·시상대·정상) 최소 접속 인원: 지금 그 나라에 접속 중인 사람이 이 인원 이상일 때만 순위 칭호를 준다"),
            new Def(ORB_ACTIVE_PERCENT, "100", 0, 100, "? 구슬에서 🔥활성 키워드를 얻을 확률(%). 나머지는 가진 키워드 하나를 잃음(🔥·💤 무관, 없으면 꽝)"),
            // 세이프존(4.22): 안에서는 부딪히지 않고(튕김·키워드 잃기 없음) 겹쳐 있을 수 있다
            new Def(SAFE_CENTER_RATIO, "0.09", 0.01, 0.5, "가운데 고정 세이프존 한 변: 활동 영역 한 변의 이 비율"),
            new Def(SAFE_CENTER_MIN, "1800", 100, 5000, "가운데 고정 세이프존 한 변 최소"),
            new Def(SAFE_ZONE_RATIO, "0.025", 0.005, 0.2, "무작위 세이프존 한 변: 활동 영역 한 변의 이 비율"),
            new Def(SAFE_ZONE_MIN, "1200", 100, 3000, "무작위 세이프존 한 변 최소"),
            new Def(SAFE_ZONE_DENSITY, "2", 0, 100, "무작위 세이프존 수: 10,000×10,000px 넓이마다 이 개수(0이면 끔)"),
            new Def(SAFE_ZONE_MAX, "80", 0, 300, "무작위 세이프존 동시 개수 상한"),
            new Def(SAFE_ZONE_SECONDS, "180", 10, 3600, "무작위 세이프존 유지 시간"),
            new Def(CUSTOMIZE_UNLOCK_LEVEL, "10", 1, 100, "꾸미기 해금 레벨: 이 레벨부터 원의 바탕색·테두리를 바꾸고 픽셀 그림을 그릴 수 있다"),
            new Def(ART_CHANGE_MINUTES, "1", 0, 1440, "픽셀 그림 변경 간격: 그림을 저장한 뒤 이만큼 지나야 다시 바꿀 수 있다"),
            new Def(AI_COMMENT_ENABLED, "1", 0, 1, "AI 한 줄 설명: 처음 🔥가 된 키워드에 제미나이로 설명을 만들지(1이면 만듦, 0이면 멈춤). API 키가 없으면 어차피 만들지 않는다"),
            new Def(AI_COMMENT_BATCH_SIZE, "10", 1, 30, "AI 한 줄 설명을 한 번의 요청에 몇 개씩 묶어 보낼지(1분마다 한 번 요청). 많을수록 요청 수·토큰·시간이 줄지만 한 번 실패하면 같이 실패한다"),
            new Def(AI_COMMENT_DAILY_MAX, "400", 1, 5000, "AI 한 줄 설명 자동 요청의 하루 최대 횟수(요청 한 번에 여러 키워드를 묶음). 무료 한도 일일 요청 수보다 낮게. 관리자가 직접 누르는 재요청은 세지만 막지 않는다"),
            new Def(AI_COMMENT_GROUNDING, "0", 0, 1, "AI 한 줄 설명에 구글 검색 확인(그라운딩)을 쓸지(1이면 사용). 무료 등급은 검색 한도가 없어 429로 막히므로 결제를 연결한 뒤에 켠다. 끄면 최신 이슈는 모른다고 답할 수 있다"),
            new Def(DASH_SPEED_MULTIPLIER, "2", 1, 5, "대시 속도: 대시 중 최대 속도가 평소의 몇 배인지(1이면 대시가 효과 없음). 서버와 클라이언트 예측이 같은 값을 쓴다"),
            new Def(DASH_SECONDS, "3", 0.5, 30, "대시가 유지되는 시간"),
            // 스킬(반발·충격파·쇠창살·무적·은신 등): 테스트하며 조절할 값이라 모두 설정으로 둔다. 쓰는 키는 클라이언트(GameScreen)가 정한다
            new Def(REPEL_SPEED_MULTIPLIER, "4", 0.1, 20, "반발·충격파가 퍼지는 속도: 최대 속도의 몇 배인지(기본 4 = 대시 속도(기본 최대 속도의 2배)의 2배)"),
            new Def(REPEL_REACH_PX, "300", 50, 3000, "반발·충격파 범위: 내 원 가장자리에서 화면에 보이는 길이(px)로 얼마나 퍼지는지(시작은 내 원 크기, 중심은 쓴 자리). 원 크기에 따른 줌을 반영해 서버가 월드 길이로 바꾸므로 원이 작아도 커도 화면에서 같은 길이로 보인다. 쇠창살 사거리와 같은 방식이다"),
            new Def(REPEL_KNOCKBACK, "1.5", 0, 10, "반발에 맞은 원이 밀려나는 세기(튕김 세기와 같은 단위. 1이면 같은 크기끼리 부딪힐 때만큼)"),
            new Def(HOOK_REACH_PX, "300", 50, 3000, "쇠창살 사거리: 내 원 가장자리에서 화면에 보이는 길이(px)로 얼마나 뻗는지. 원 크기에 따른 줌을 반영해 서버가 월드 길이로 바꾸므로 원이 작아도 커도 화면에서 같은 길이로 보인다(기준 화면 기준, 작은 화면에서는 조금 달라질 수 있다)"),
            new Def(BOLT_REACH_PX, "600", 50, 5000, "독·암흑 투사체 사거리: 내 원 가장자리에서 화면에 보이는 길이(px). 쇠창살 사거리와 같은 방식이라 크기와 상관없이 쇠창살과의 길이 비율이 일정하다"),
            new Def(BOLT_SPEED_MULTIPLIER, "4", 0.5, 10, "투사체(독·암흑·슬로우·스턴·화염구) 속도: 쏘는 순간 쏜 사람이 실제로 움직이는 속도(대시·광폭화·감속 반영)의 몇 배인지. 서 있거나 느려도 최대 속도(max_speed)의 이 배수보다 느리지 않다. 갈고리와 무관 사거리는 쓰는 사람 화면의 끝까지다(화면 크기는 클라이언트가 알려 준다)"),
            new Def(HOOK_SECONDS, "0.2", 0.05, 5, "쇠창살이 끝까지 날아가는 데 걸리는 시간(빗나가면 같은 시간에 걸쳐 돌아온다. 상대가 피할 수 있을 만큼은 걸리게)"),
            new Def(HOOK_PULL_SECONDS, "0.3", 0.05, 5, "쇠창살에 맞은 원이 내게 끌려오는 시간(끌려오는 동안 스킬 사용·이동 불가, 다른 원과의 충돌 무효)"),
            new Def(INVINCIBILITY_SECONDS, "3", 0.5, 60, "무적 스킬이 유지되는 시간(키워드를 잃은 뒤 무적과 같이 다른 원과 충돌하지 않는다)"),
            new Def(SKILL_HEAL_PERCENT, "50", 1, 100, "회복 스킬이 한 번에 채우는 체력(최대 체력의 %). 체력(HP)이 켜져 있을 때만 쓸 수 있고 가득이면 쿨타임을 쓰지 않는다"),
            new Def(POISON_TICKS, "3", 1, 30, "독에 맞으면 키워드를 잃는 횟수(독 틱 간격마다 한 번, 겹 수만큼 잃는다). 다시 맞으면 처음부터 센다"),
            new Def(POISON_TICK_SECONDS, "3", 0.5, 30, "독이 키워드를 잃게 하는 간격(전체 지속 시간 = 횟수 × 간격, 기본 9초)"),
            new Def(POISON_MAX_STACKS, "10", 1, 50, "독이 겹칠 수 있는 최대 겹 수(한 틱에 잃는 키워드 수의 상한)"),
            new Def(DARKNESS_SECONDS, "3", 0.5, 30, "암흑에 맞으면 화면이 내 원 둘레만 보이게 어두워지는 시간(봇은 그동안 시야가 좁아진다)"),
            new Def(CLEANSE_IMMUNE_SECONDS, "0", 0, 30, "정화를 쓴 뒤 새 CC(쇠창살·투사체·충격파 등)에 걸리지 않는 시간(0이면 면역 없음)"),
            new Def(SLOW_SECONDS, "3", 0.5, 30, "슬로우에 맞으면 느려지는 시간. 다시 맞으면 처음부터 센다"),
            new Def(SLOW_PERCENT, "50", 5, 100, "슬로우 한 겹의 이동 속도(평소의 %). 겹치면 거듭 곱한다(50%가 2겹이면 25%)"),
            new Def(SLOW_MAX_STACKS, "3", 1, 10, "슬로우가 겹칠 수 있는 최대 겹 수"),
            new Def(STUN_SECONDS, "1", 0.1, 10, "스턴에 맞으면 움직이지도 스킬을 쓰지도 못하는 시간(정화는 쓸 수 있다)"),
            new Def(ROOT_SECONDS, "2", 0.2, 30, "속박에 걸리면 움직이지 못하는 시간(스킬은 쓸 수 있고 정화로 풀린다)"),
            new Def(SILENCE_SECONDS, "3", 0.5, 30, "침묵에 걸리면 스킬을 쓰지 못하는 시간(이동·대시는 된다. 정화로 풀린다)"),
            new Def(CONFUSE_SECONDS, "3", 0.5, 30, "혼란에 걸리면 조작 방향이 반대가 되는 시간(정화로 풀린다)"),
            new Def(AMPLIFY_SECONDS, "10", 1, 120, "공격 증폭이 유지되는 시간(다시 쓰면 남은 시간을 새로 센다)"),
            new Def(AMPLIFY_MULTIPLIER, "2", 1, 10, "공격 증폭 중 내가 주는 체력 피해의 배수"),
            new Def(FORTIFY_SECONDS, "10", 1, 120, "피해 감소이 유지되는 시간(다시 쓰면 남은 시간을 새로 센다)"),
            new Def(FORTIFY_PERCENT, "50", 1, 100, "피해 감소 중 내가 받는 체력 피해의 비율(50이면 절반)"),
            new Def(BARRIER_SECONDS, "10", 1, 120, "보호막이 유지되는 시간(다 닳으면 그 전에 사라진다)"),
            new Def(BARRIER_HP_PERCENT, "50", 1, 300, "보호막의 쉴드량(최대 체력의 절대 %, 체력과 별개로 위에 쌓이고 피해는 쉴드가 먼저 받는다)"),
            new Def(BERSERK_DRAIN_PERCENT, "1", 0, 20, "광폭화를 켜 둔 동안 1초마다 잃는 체력(최대 체력의 %)"),
            new Def(BERSERK_MIN_HP_PERCENT, "1", 1, 50, "광폭화로 체력이 이 % 아래로 내려가면 더 깎이기 전에 자동으로 꺼진다"),
            new Def(FIREBALL_COUNT, "3", 1, 10, "화염구 한 번에 던지는 발 수(한 발에 키워드 1개, 반드시 맞는다)"),
            new Def(FIREBALL_INTERVAL_SECONDS, "0.15", 0, 2, "화염구 한 발과 다음 발 사이의 간격"),
            new Def(QUAKE_DROP_KEYWORDS, "1", 1, 20, "충격파에 닿은 원이 잃는 키워드 수(아무도 가져가지 않는다)"),
            new Def(ABSORB_SECONDS, "3", 0.5, 30, "흡수 선이 이어지는 시간(쓰는 순간 1개, 그 뒤 빼앗는 간격마다 1개를 빼앗는다)"),
            new Def(ABSORB_TICK_SECONDS, "1", 0.1, 10, "흡수가 키워드를 하나씩 빼앗는 간격(원마다 빼앗는 수 = 유지 시간 ÷ 간격, 기본 3개)"),
            new Def(ZONE_REACH_PX, "300", 50, 2000, "장판의 범위(쓴 원의 가장자리에서 화면 기준 px). 쓴 원을 따라다니고, 쓴 순간의 원 크기로 정한 반지름이 유지된다"),
            new Def(ZONE_SECONDS, "3", 0.5, 30, "장판이 남아 있는 시간"),
            new Def(ZONE_TICK_SECONDS, "1", 0.1, 10, "장판 위의 원이 피해를 입는 간격(쓰자마자 0초부터 한 번씩. 기본은 0·1·2초에 세 번)"),
            new Def(BURST_FUSE_SECONDS, "2", 0.2, 30, "터지는 총알에 맞은 원이 터질 때까지의 시간"),
            new Def(SKILL_HIT_DAMAGE_PERCENT, "10", 0, 100, "스킬 히트 하나가 주는 체력 피해: 몸싸움이 계산하는 피해(내 유행도 ÷ (내 유행도 + 상대 유행도), 불꽃이면 배수)의 몇 %인가. 모든 스킬이 같은 값이고 히트 하나에 한 번 입힌다(독은 틱마다, 화염구는 발마다, 장판은 틱마다, 터지는 총알은 맞을 때와 터질 때). 0이면 피해 없이 콤보만 쌓인다"),
            new Def(DAILY_RESET_HOUR, "0", 0, 23, "하루에 한 번 제한(돌림판·인기도·신고)이 초기화되는 시각의 시(나라 시간대 기준). 0이면 자정(00:00)에 초기화"),
            new Def(DAILY_RESET_MINUTE, "0", 0, 59, "하루에 한 번 제한이 초기화되는 시각의 분(위 시와 함께 00:00이 기본)"),
            new Def(WHEEL_UNLOCK_LEVEL, "10", 1, 100, "돌림판을 쓸 수 있는 레벨(이 레벨부터 돌릴 수 있다)"),
            new Def(WHEEL_COOLDOWN_MINUTES, "60", 1, 1440, "돌림판을 다시 돌릴 수 있기까지 기다리는 시간(분). 마지막으로 돌린 때부터 센다"),
            new Def(WHEEL_ENABLED, "1", 0, 1, "돌림판 켜기(1) / 끄기(0): 돌려서 🔥 활성 키워드를 받는다(돌린 뒤 wheel_cooldown_minutes분이 지나야 다시 돌린다). 끄면 메뉴에서 돌릴 수 없다"),
            new Def(WHEEL_WEIGHT_1, "10", 0, 1000, "돌림판 1칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 1칸 = 활성 키워드 1개"),
            new Def(WHEEL_WEIGHT_2, "10", 0, 1000, "돌림판 2칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 2칸 = 활성 키워드 2개"),
            new Def(WHEEL_WEIGHT_3, "10", 0, 1000, "돌림판 3칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 3칸 = 활성 키워드 3개"),
            new Def(WHEEL_WEIGHT_4, "10", 0, 1000, "돌림판 4칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 4칸 = 활성 키워드 4개"),
            new Def(WHEEL_WEIGHT_5, "10", 0, 1000, "돌림판 5칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 5칸 = 활성 키워드 5개"),
            new Def(WHEEL_WEIGHT_6, "10", 0, 1000, "돌림판 6칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 6칸 = 활성 키워드 6개"),
            new Def(WHEEL_WEIGHT_8, "10", 0, 1000, "돌림판 8칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 8칸 = 활성 키워드 8개"),
            new Def(WHEEL_WEIGHT_10, "10", 0, 1000, "돌림판 10칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 10칸 = 활성 키워드 10개"),
            new Def(WHEEL_WEIGHT_15, "10", 0, 1000, "돌림판 15칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 15칸 = 활성 키워드 15개"),
            new Def(WHEEL_WEIGHT_20, "10", 0, 1000, "돌림판 20칸이 뽑힐 비중(다른 칸 비중과의 비율로 정해진다. 전체 합이 100이면 퍼센트와 같다). 20칸 = 활성 키워드 20개"),
            new Def(STEALTH_SECONDS, "5", 0.5, 60, "은신(유령)이 유지되는 시간(남에게는 원·이름·테두리·효과가 모두 배경색처럼 안 보이고 미니맵에서도 사라진다. 나에게는 반투명으로 보인다. 충격파·갈고리를 쓰면 풀린다)"),
            new Def(COMBO_FLAME_AT, "5", 1, 50, "콤보 불꽃: 키워드를 이만큼 연속으로 빼앗으면 원 둘레에 불꽃이 타오른다(한 번이라도 잃으면 꺼짐)"),
            new Def(HP_ENABLED, "1", 0, 1, "체력(HP) 켜기(1) / 끄기(0): 켜면 부딪힐 때마다(사람·봇 모두) 서로의 유행도 비율로 체력이 깎이고, 0이 되면 죽는다(몬스터와의 싸움에는 쓰이지 않는다)"),
            new Def(HP_MAX, "100", 1, 100000, "최대 체력(화면에는 항상 100%로 보인다). 한 번의 피해는 최대 100점(= 상대 유행도 비율 × 100)이라, 이 값이 클수록 오래 버틴다"),
            new Def(HP_HIT_SECONDS, "1", 0.1, 30, "같은 두 사람 사이에서 체력 피해가 들어가는 최소 간격(겹쳐 있어도 이 시간에 한 번만 깎는다)"),
            new Def(HP_FLAME_MULTIPLIER, "5", 1, 100, "불꽃이 붙은 사람이 칠 때 공격력(유행도)에 항상 곱하는 배수"),
            new Def(HP_FLAME_COUNTER, "1", 0, 1, "불꽃이 불꽃 없는 사람에게 부딪힐 때 불꽃 쪽도 상대의 일반 공격(×5 없음)을 반격으로 맞는지(1이면 맞고, 0이면 불꽃 쪽은 피해가 없다)"),
            new Def(HP_SAFE_REGEN_PERCENT, "2", 0, 100, "가운데 고정 세이프존 안에서 1초마다 회복하는 체력(최대 체력의 %, 0이면 없음). 시간제로 생기는 무작위 세이프존에서는 회복하지 않는다"),
            new Def(HP_PUBLIC, "1", 0, 1, "다른 원의 체력바를 모두에게 보여 줄지(1이면 모든 원 위에 체력바가 보이고, 0이면 내 체력만 보인다)"),
            new Def(HP_KILL_HEAL_PERCENT, "100", 0, 100, "처치했을 때 체력 회복 배율: 회복(최대 체력의 %) = 처치당한 쪽 유행도 ÷ (처치당한 쪽 + 내 유행도) × 이 배율. 비슷한 상대는 절반, 훨씬 약한 상대는 조금, 훨씬 센 상대는 거의 가득 찬다(0이면 회복 없음, 사람·봇 모두)"),
            new Def(DEATH_LOSE_PERCENT, "50", 0, 100, "체력이 0이 되어 죽을 때 잃는 키워드 비율(보유 키워드 수 × 이 %, 내림, 최소 1개. 100이면 모두)"),
            new Def(FLAME_HIT_LOSE_PERCENT, "50", 0, 100, "불꽃인 사람에게 부딪혀 잃는 키워드 비율(보유 키워드 수 × 이 %, 내림, 최소 1개. 100이면 예전처럼 모두 잃는다)"),
            new Def(COMBO_MAX_SECONDS, "300", 0, 86400, "콤보 유지시간: 마지막으로 콤보가 오른 때부터 이 시간이 지나면 연속 횟수와 불꽃이 사라진다. 콤보가 추가될 때마다 다시 시작한다(기본 300초 = 5분, 0이면 제한 없음)"),
            new Def(COMBO_BOT_COUNTS, "1", 0, 1, "봇을 이겨 키워드를 얻은 것도 콤보에 넣을지(1이면 넣음, 0이면 사람에게서 빼앗은 것만)"),
            new Def(ARENA_BG, "0", 0, 40, "아레나 배경(풍경): 0 = 기본 아레나(원래 모습) / 자연 풍경 1 = 풀밭, 2 = 벚꽃, 3 = 가을, 4 = 설원, 5 = 바다, 6 = 수영장 / 픽셀 풍경 11 = 초원, 12 = 숲, 13 = 사막, 14 = 설원, 15 = 던전 / 전투장 21 = 콜로세움, 22 = 돌 전투장, 23 = 용암 전투장 / 이벤트 31 = 네온, 32 = 우주. 목록에 없는 번호는 기본 아레나로 그린다"),
            new Def(ARENA_LIGHT_MODE, "1", 0, 2, "아레나 조명(시간대): 0 = 끔(조명 없음), 1 = 현실 시간 자동(기본)(그 나라 위치의 현실 시각으로 해·달의 위치와 색조·그림자·밝기가 바뀐다), 2 = 고정(arena_light_fixed). 어떤 배경 위에도 적용된다"),
            new Def(ARENA_LIGHT_FIXED, "1", 1, 4, "고정 조명(조명이 2일 때): 1 = 낮, 2 = 노을, 3 = 밤, 4 = 새벽"),
            new Def(ARENA_WEATHER_MODE, "1", 0, 2, "아레나 날씨: 0 = 끔, 1 = 실제 날씨(기본, 나라 기준 위치의 지금 날씨, 15분마다 갱신), 2 = 고정 날씨(arena_weather_fixed)"),
            new Def(ARENA_WEATHER_FIXED, "0", 0, 5, "고정 날씨(날씨 방식이 2일 때): 0 = 맑음, 1 = 구름, 2 = 비, 3 = 눈, 4 = 안개, 5 = 뇌우"),
            new Def(ARENA_KR_LAT, "37.5665", -90, 90, "한국 서버의 시각·날씨 기준 위도(기본 서울)"),
            new Def(ARENA_KR_LON, "126.978", -180, 180, "한국 서버의 시각·날씨 기준 경도(기본 서울)"),
            new Def(ARENA_GLOBAL_LAT, "38.9072", -90, 90, "글로벌 서버의 시각·날씨 기준 위도(기본 미국 수도 워싱턴 D.C.)"),
            new Def(ARENA_GLOBAL_LON, "-77.0369", -180, 180, "글로벌 서버의 시각·날씨 기준 경도(기본 미국 수도 워싱턴 D.C.)"),
            new Def(EXTERNAL_HOLD_HOURS, "168", 1, 2160, "목록형 외부 소스(google)에 오른 키워드의 활성 유지 시간. 목록에 보일 때마다 지금부터 다시 센다"),
            // 어뷰징 방지(9.5): 창 안의 횟수가 이 값에 이르면 그 사용자(또는 IP)는 다음 창이 지나기 전까지 429를 받는다. 사람의 최대 속도보다 넉넉하게 잡는다
            new Def(LIMIT_PLUS_BURST, "20", 0, 1000, "+ 속도 제한(짧은 창): 사용자 한 명이 10초 안에 할 수 있는 + 횟수. 사람이 빠르게 연달아 추가하는 정도는 허용하고 초당 여러 건이 이어지는 매크로만 막는다(0이면 끔)"),
            new Def(LIMIT_PLUS_HOURLY, "600", 0, 100000, "+ 속도 제한(긴 창): 사용자 한 명이 1시간 안에 할 수 있는 + 횟수(0이면 끔)"),
            new Def(LIMIT_SEARCH_BURST, "40", 0, 1000, "키워드 검색 속도 제한(짧은 창): 사용자 한 명이 10초 안에 할 수 있는 검색 횟수(0이면 끔)"),
            new Def(LIMIT_SEARCH_HOURLY, "1500", 0, 100000, "키워드 검색 속도 제한(긴 창): 사용자 한 명이 1시간 안에 할 수 있는 검색 횟수(0이면 끔)"),
            new Def(LIMIT_NEW_KEYWORD_HOURLY, "40", 0, 10000, "새 키워드 만들기 제한(시간): 사용자 한 명이 1시간 안에 새로 만들 수 있는 키워드 수. 이미 있는 키워드를 +하는 것은 세지 않는다(0이면 끔)"),
            new Def(LIMIT_NEW_KEYWORD_DAILY, "200", 0, 100000, "새 키워드 만들기 제한(하루): 사용자 한 명이 24시간 안에 새로 만들 수 있는 키워드 수(0이면 끔)"),
            new Def(LIMIT_GUEST_HOURLY_IP, "30", 0, 10000, "게스트 만들기 제한(시간): 같은 IP에서 1시간 안에 새 게스트를 만들 수 있는 수. 학교·회사처럼 IP를 같이 쓰는 곳을 생각해 넉넉하게(0이면 끔)"),
            new Def(LIMIT_GUEST_DAILY_IP, "200", 0, 100000, "게스트 만들기 제한(하루): 같은 IP에서 24시간 안에 새 게스트를 만들 수 있는 수(0이면 끔)"),
            new Def(LIMIT_COMMENT_PER_MINUTE, "10", 0, 1000, "댓글 작성 제한(분): 사용자 한 명이 1분 안에 쓸 수 있는 댓글 수(0이면 끔)"),
            new Def(LIMIT_COMMENT_DAILY, "300", 0, 100000, "댓글 작성 제한(하루): 사용자 한 명이 24시간 안에 쓸 수 있는 댓글 수(0이면 끔)"),
            new Def(LIMIT_REPORT_PER_MINUTE, "6", 0, 1000, "신고 제한(분): 사용자 한 명이 1분 안에 할 수 있는 신고 수(0이면 끔)"),
            new Def(LIMIT_REPORT_DAILY, "60", 0, 100000, "신고 제한(하루): 사용자 한 명이 24시간 안에 할 수 있는 신고 수(0이면 끔)"),
            new Def(LIMIT_CHAT_BURST, "12", 0, 1000, "채팅 제한(사용자): 사용자 한 명이 10초 안에 보낼 수 있는 채팅 수. 연결마다 있는 초당 1회 제한과 별개로, 다시 접속해도 이어진다(0이면 끔)"),
            new Def(LIMIT_REPEAT_SECONDS, "20", 0, 3600, "같은 글 반복 차단: 같은 사용자가 같은 채팅·댓글을 이 시간 안에 다시 쓰면 막는다(0이면 끔)"),
            new Def(LIMIT_WS_PREAUTH_IP, "30", 0, 100000, "인증 전 접속 제한: 같은 IP에서 아직 인증하지 않은 게임 연결을 동시에 이 수까지 받는다. 정상 접속은 곧바로 인증하므로 넉넉하게(0이면 끔)"),
            // 트렌드 시티: 아레나를 3×3 구역 도시로 보고 시민·경찰, 수배(★1~5), 체포·감옥을 더한다. 운영 안전을 위해 기본은 꺼짐
            new Def(CITY_ENABLED, "0", 0, 1, "트렌드 시티 켜기(1) / 끄기(0): 켜면 리스폰마다 시민·경찰 직업을 정하고, 시민이 남을 때리면 수배되며 경찰이 붙잡아 감옥에 보낸다"),
            new Def(CITY_POLICE_RATIO, "20", 0, 100, "경찰 : 시민 비율(방의 사람 중 경찰 목표 %, 나머지는 시민. 20이면 경찰 2 : 시민 8): 리스폰할 때 이 비율에 가까워지도록 경찰 확률을 보정하고, 모자라면 시민을 경찰로 부른다"),
            new Def(CITY_POLICE_MIN_LEVEL, "10", 1, 100, "이 레벨 미만은 리스폰해도 항상 시민이다(첫 입장도 항상 시민)"),
            new Def(CITY_SPAWN_PROTECT_SECONDS, "2.4", 0, 10, "리스폰·출소 직후 보호(무적) 시간이자 직업 추첨 연출 길이"),
            new Def(CITY_ARREST_SECONDS, "1.5", 0.2, 10, "경찰이 수배자에게 이 시간 동안 붙어 있으면 체포한다"),
            new Def(CITY_ARREST_MARGIN_PX, "30", 0, 200, "체포 접촉 여유: 두 원의 중심 거리가 두 반지름 합 + 이 값 이하면 붙어 있는 것으로 본다"),
            new Def(CITY_WANTED_CLEAR_SECONDS, "10", 1, 120, "수배 해제: 모든 경찰 화면 밖에서 별 하나당 이 시간을 버티면 수배가 모두 풀린다(들키면 처음부터)"),
            new Def(CITY_ALLEY_CLEAR_PERCENT, "50", 10, 100, "뒷골목 구역에서는 수배 해제에 드는 시간이 이 비율이다(50이면 절반)"),
            new Def(CITY_JAIL_SECONDS, "180", 10, 1800, "★5 감옥 시간. ★1은 city_jail_min_seconds이고 사이는 별 수에 비례한다. 새로고침·재접속해도 남은 시간이 이어진다"),
            new Def(CITY_JAIL_MIN_SECONDS, "60", 0, 1800, "★1 감옥 시간(0이면 별 수와 관계없이 city_jail_seconds)"),
            new Def(CITY_WANTED_ORB_EXTRA, "1", 0, 5, "수배 중에 구슬로 🔥 키워드를 얻으면 더 얻는 개수(1이면 2배, 0이면 보너스 없음)"),
            new Def(CITY_EVENT_INTERVAL_SECONDS, "150", 0, 3600, "구역 이벤트(은행가 구슬 수송차·시장 세일·방송국 생방송) 사이 쉬는 시간. 0이면 이벤트 없음"),
            new Def(CITY_EVENT_SECONDS, "60", 10, 600, "구역 이벤트 한 번의 길이(수송차는 이 시간 동안 은행가를 한 바퀴 돈다)"),
            new Def(CITY_TRUCK_ORBS, "20", 0, 60, "구슬 수송차를 털면 쏟아지는 ! 구슬 수"),
            new Def(CITY_TRUCK_ROB_STARS, "3", 1, 5, "구슬 수송차를 턴 사람의 수배 단계(이미 더 높으면 그대로)"),
            new Def(CITY_SALE_ORB_PERCENT, "300", 100, 1000, "시장 세일 동안 시장 칸 ? 구슬 수(평소 한 칸 몫 대비)"),
            new Def(CITY_SHUFFLE, "1", 0, 1, "구역 섞기 켜기(1) / 끄기(0): 켜면 city_shuffle_minutes마다 광장을 뺀 8개 구역의 자리가 무작위로 바뀐다"),
            new Def(CITY_SHUFFLE_MINUTES, "60", 0, 1440, "구역 섞기 간격(분): 이 시간마다 광장을 뺀 8개 구역의 자리를 무작위로 섞는다(1분 전에 미리 알린다, 구역 이벤트 중이면 끝난 뒤로 미룬다). 0이면 섞지 않는다"),
            new Def(CITY_ARREST_EXP, "20", 0, 1000, "수배자를 체포한 경찰이 얻는 EXP"),
            new Def(CITY_ARREST_LOSE_PERCENT, "33", 0, 100, "체포된 수배자가 잃는 키워드 비율(빼앗은 키워드를 돌려준 뒤 남은 키워드의 이 비율, 내림·최소 1개, 0이면 잃지 않음). 잃은 키워드는 체포한 경찰이 모두 가져간다(순찰 봇·경찰 봇이 잡으면 아무도 가져가지 않는다)"),
            new Def(CITY_BOUNTY_PER_STAR, "1", 0, 5, "체포한 경찰에게 별 하나당 주는 🔥 키워드 수(현상금)"),
            new Def(CITY_PATROL_AT_3, "2", 0, 8, "★3·★4 수배자 한 명에게 붙는 순찰 봇 수(수배자 화면 밖에서 나타나 쫓는다)"),
            new Def(CITY_PATROL_AT_5, "4", 0, 8, "★5 수배자 한 명에게 붙는 순찰 봇 수"),
            new Def(CITY_PATROL_MAX, "12", 0, 40, "방 하나의 순찰 봇 최대 수(넘으면 더 만들지 않는다)"),
            new Def(CITY_PATROL_SPEED_PERCENT, "100", 50, 200, "순찰 봇 기본 이동 속도(사람 최대 속도 대비)"),
            new Def(CITY_PATROL_DASH_SECONDS, "1.5", 0, 5, "순찰 봇 대시 지속 시간(배수는 대시 설정과 같다, 0이면 대시하지 않는다)"),
            new Def(CITY_PATROL_DASH_COOLDOWN_SECONDS, "4", 1, 30, "순찰 봇 대시 쿨타임(사람보다 짧다)"),
            new Def(CITY_PATROL_VIEW_PX, "700", 200, 3000, "순찰 봇의 화면 범위(가로·세로 절반). 이 안에 있는 수배자는 목격된 것으로 보고 수배 해제 시간이 흐르지 않는다"),
            new Def(CITY_BOT_POLICE, "1", 0, 1, "일반 봇도 직업 추첨·경찰 호출 대상(1) / 봇은 항상 시민(0). 경찰 봇은 시야 안의 수배자를 쫓아 체포한다"),
            new Def(CITY_BOT_POLICE_VIEW_PX, "900", 200, 3000, "경찰 봇의 화면 범위(가로·세로 절반). 이 안의 수배자를 쫓고, 목격 판정에도 쓴다"),
            new Def(CITY_POLICE_SHIFT_SECONDS, "300", 0, 3600, "경찰 근무 시간: 지나면 그 자리에서 시민이 된다(체포 중이면 끝날 때까지 미룬다). 0이면 교대하지 않는다"),
            new Def(CITY_POLICE_CALL_INTERVAL_SECONDS, "10", 0, 600, "경찰 호출 최소 간격: 경찰이 목표 비율보다 적으면 이 간격마다 시민 한 명을 그 자리에서 경찰로 만든다. 0이면 호출하지 않는다"),
            new Def(CITY_POLICE_COOLDOWN_SECONDS, "300", 0, 3600, "근무가 끝난 뒤(교대·경찰로 죽음) 다시 경찰로 호출될 수 있기까지의 시간"),
            new Def(CITY_WALLS, "1", 0, 1, "도시 건물 벽(1) / 없음(0): 켜면 구역마다 건물이 서고 원은 건물을 지나가지 못하며(통로로 다닌다) 건물이 경찰 시야를 가린다. 스킬은 건물 위로 지나간다"),
            new Def(CITY_MAP_SIZE, "30000", 6000, 120000, "트렌드 시티가 켜진 동안 맵 한 변(px). 인원과 상관없이 고정이라 사람이 들고 나도 맵이 커졌다 작아지지 않는다. 구역 한 칸은 이것의 1/3"),
            new Def(CITY_HOSPITAL_HEAL_PERCENT, "3", 0, 20, "병원 구역에 있으면 1초마다 최대 체력의 이 비율만큼 회복한다"),
            new Def(CITY_RESIDENTIAL_HEAL_PERCENT, "1", 0, 20, "주택가 구역에 있으면 1초마다 최대 체력의 이 비율만큼 회복한다"),
            new Def(CITY_BANK_ORB_PERCENT, "200", 100, 500, "은행가 구역에 ? 구슬이 생기는 빈도(다른 구역 대비)"),
            new Def(CITY_MARKET_ORB_PERCENT, "150", 100, 500, "시장 구역에 ? 구슬이 생기는 빈도(다른 구역 대비)"),
            new Def(CITY_BROADCAST_VIEW_PERCENT, "150", 100, 300, "방송국 구역(CCTV)에 있는 시민을 경찰이 보는 화면 범위 배수. 크면 폭행이 잘 들키고 수배가 잘 안 풀린다"),
            new Def(CITY_DOWNTOWN_VIEW_PERCENT, "200", 100, 300, "번화가 구역(사람이 많다)에 있는 시민을 경찰이 보는 화면 범위 배수"));

    private static final java.util.Set<String> KNOWN = new java.util.HashSet<>();
    static { for (Def d : DEFAULTS) KNOWN.add(d.name()); }
    /** 코드에 정의된 설정 이름인지(가이드의 {{설정이름}} 자리 등) */
    public static boolean isKnown(String name) { return KNOWN.contains(name); }
    /** 설정의 기본값(코드에 없으면 예외) */
    public static double defaultOf(String name) {
        return DEFAULTS.stream().filter(d -> d.name().equals(name)).findFirst().map(d -> Double.parseDouble(d.value())).orElseThrow(() -> new IllegalArgumentException(name));
    }

    // ---------------------------------------------------------------- 관리자 화면 그룹(13.3)

    /** 관리자 설정 화면의 그룹 순서. 새 설정을 만들면 아래 GROUP_OF에서 그룹을 정한다(없으면 "기타"). */
    public static final List<String> GROUP_ORDER = List.of("트렌드·키워드", "합성", "성장·경험치·칭호", "맵·크기", "이동·충돌", "보호·접속",
            "세이프존", "? 구슬", "NPC 봇", "스킬", "일일 제한·돌림판", "콤보·불꽃", "체력(HP)", "아레나 배경·연출", "꾸미기·계정", "AI 설명", "어뷰징 방지", "트렌드 시티", "기타");

    private static final java.util.Map<String, String> GROUP_OF = new java.util.HashMap<>();
    private static final java.util.Map<String, List<String>> NAMES_OF_GROUP = new java.util.HashMap<>();
    private static void group(String group, String... names) {
        for (String n : names) GROUP_OF.put(n, group);
        NAMES_OF_GROUP.computeIfAbsent(group, k -> new java.util.ArrayList<>()).addAll(List.of(names));
    }
    static {
        // 각 그룹 안의 나열 순서가 관리자 화면에 보이는 순서다(settings.sort_order). 비슷한 설정끼리 붙여 적는다
        group("트렌드·키워드", KEYWORD_POINTS_PER_HOLDER, KEYWORD_LENGTH_BONUS_PER_CHAR,                           // 키워드 점수 식
                ACTIVATE_HOLDERS, PLUS_TTL_HOURS,                                                                           // 키워드 상태·수명
                EXTERNAL_CONFIRM_HEAT, EXTERNAL_HOLD_HOURS);                                                                // 외부 소스
        group("합성", MERGE_ENABLED, MERGE_EXPIRE_HOURS, MERGE_BONUS_BASE_PERCENT, MERGE_BONUS_DECAY_PERCENT, MERGE_BONUS_MIN_PERCENT, MERGE_FAIL_PER_STAR_PERCENT, MERGE_FAIL_MAX_PERCENT);
        group("성장·경험치·칭호", EXP_PER_PLUS, ATTACK_EXP, KILL_EXP, EXP_SCORE_CAP, RANK_TITLE_MIN_PLAYERS);
        group("맵·크기", WORLD_SIZE, AREA_GROW_SPEED, AREA_SHRINK_SPEED,           // 활동 영역
                MIN_RADIUS, MAX_RADIUS, EAT_MIN_REACH, SCORE_CAP, ZOOM_FACTOR, VIEW_RANGE_MULTIPLIER);                // 원 크기
        group("이동·충돌", MAX_SPEED, BIG_RATIO, KNOCKBACK_CAP, KNOCKBACK_SECONDS, KNOCKBACK_DISTANCE);
        group("보호·접속", LOSE_PROTECT_SECONDS, OFFLINE_KEEP_SECONDS, ROOM_MAX_PLAYERS);
        group("세이프존", SAFE_CENTER_RATIO, SAFE_CENTER_MIN, SAFE_ZONE_RATIO, SAFE_ZONE_MIN, SAFE_ZONE_DENSITY, SAFE_ZONE_MAX, SAFE_ZONE_SECONDS);
        group("? 구슬", ORB_DENSITY, ORB_MAX, ORB_SPAWN_SECONDS, ORB_SPAWN_PERCENT, ORB_ACTIVE_PERCENT);
        group("NPC 봇", BOT_PLAYERS, BOT_MIN_PLAYERS, BOT_CAP_RATIO);
        group("스킬", DASH_SPEED_MULTIPLIER, DASH_SECONDS,                                  // 대시
                REPEL_SPEED_MULTIPLIER, REPEL_REACH_PX, REPEL_KNOCKBACK,
                HOOK_REACH_PX, BOLT_REACH_PX, BOLT_SPEED_MULTIPLIER, HOOK_SECONDS, HOOK_PULL_SECONDS,
                INVINCIBILITY_SECONDS, SKILL_HEAL_PERCENT, STEALTH_SECONDS,
                POISON_TICKS, POISON_TICK_SECONDS, POISON_MAX_STACKS,                       // 독
                DARKNESS_SECONDS, CLEANSE_IMMUNE_SECONDS,                                   // 암흑·정화
                SLOW_SECONDS, SLOW_PERCENT, SLOW_MAX_STACKS, STUN_SECONDS,                  // 슬로우·스턴
                FIREBALL_COUNT, FIREBALL_INTERVAL_SECONDS, QUAKE_DROP_KEYWORDS,                   // 화염구·충격파
                ABSORB_SECONDS, ABSORB_TICK_SECONDS,                                        // 흡수
                ZONE_REACH_PX, ZONE_SECONDS, ZONE_TICK_SECONDS,                                                          // 장판
                BURST_FUSE_SECONDS,                                                                                        // 터지는 총알
                SKILL_HIT_DAMAGE_PERCENT,                                                                                  // 스킬 히트의 체력 피해(모든 스킬 공통)
                ROOT_SECONDS, SILENCE_SECONDS, CONFUSE_SECONDS,                             // 속박·침묵·혼란
                AMPLIFY_SECONDS, AMPLIFY_MULTIPLIER, FORTIFY_SECONDS, FORTIFY_PERCENT,      // 공격 증폭·피해 감소
                BARRIER_SECONDS, BARRIER_HP_PERCENT,                                        // 보호막
                BERSERK_DRAIN_PERCENT, BERSERK_MIN_HP_PERCENT);                             // 광폭화
        group("일일 제한·돌림판", DAILY_RESET_HOUR, DAILY_RESET_MINUTE, WHEEL_ENABLED, WHEEL_UNLOCK_LEVEL, WHEEL_COOLDOWN_MINUTES, WHEEL_WEIGHT_1, WHEEL_WEIGHT_2, WHEEL_WEIGHT_3, WHEEL_WEIGHT_4, WHEEL_WEIGHT_5, WHEEL_WEIGHT_6, WHEEL_WEIGHT_8, WHEEL_WEIGHT_10, WHEEL_WEIGHT_15, WHEEL_WEIGHT_20);
        group("콤보·불꽃", COMBO_FLAME_AT, COMBO_MAX_SECONDS, COMBO_BOT_COUNTS);
        group("체력(HP)", HP_ENABLED, HP_MAX, HP_HIT_SECONDS, HP_FLAME_MULTIPLIER, HP_FLAME_COUNTER,
                DEATH_LOSE_PERCENT, FLAME_HIT_LOSE_PERCENT, HP_SAFE_REGEN_PERCENT, HP_KILL_HEAL_PERCENT, HP_PUBLIC);
        group("아레나 배경·연출", ARENA_BG, ARENA_LIGHT_MODE, ARENA_LIGHT_FIXED, ARENA_WEATHER_MODE, ARENA_WEATHER_FIXED,
                ARENA_KR_LAT, ARENA_KR_LON, ARENA_GLOBAL_LAT, ARENA_GLOBAL_LON);
        group("꾸미기·계정", CUSTOMIZE_UNLOCK_LEVEL, ART_CHANGE_MINUTES, NICKNAME_CHANGE_MINUTES);
        group("AI 설명", AI_COMMENT_ENABLED, AI_COMMENT_GROUNDING, AI_COMMENT_BATCH_SIZE, AI_COMMENT_DAILY_MAX);
        group("어뷰징 방지", LIMIT_PLUS_BURST, LIMIT_PLUS_HOURLY, LIMIT_SEARCH_BURST, LIMIT_SEARCH_HOURLY, LIMIT_NEW_KEYWORD_HOURLY, LIMIT_NEW_KEYWORD_DAILY,
                LIMIT_GUEST_HOURLY_IP, LIMIT_GUEST_DAILY_IP, LIMIT_COMMENT_PER_MINUTE, LIMIT_COMMENT_DAILY, LIMIT_REPORT_PER_MINUTE, LIMIT_REPORT_DAILY,
                LIMIT_CHAT_BURST, LIMIT_REPEAT_SECONDS, LIMIT_WS_PREAUTH_IP);
        group("트렌드 시티", CITY_ENABLED, CITY_POLICE_RATIO, CITY_POLICE_MIN_LEVEL, CITY_SPAWN_PROTECT_SECONDS,
                CITY_ARREST_SECONDS, CITY_ARREST_MARGIN_PX, CITY_WANTED_CLEAR_SECONDS, CITY_ALLEY_CLEAR_PERCENT, CITY_JAIL_SECONDS, CITY_JAIL_MIN_SECONDS, CITY_WANTED_ORB_EXTRA,
                CITY_EVENT_INTERVAL_SECONDS, CITY_EVENT_SECONDS, CITY_TRUCK_ORBS, CITY_TRUCK_ROB_STARS, CITY_SALE_ORB_PERCENT, CITY_SHUFFLE, CITY_SHUFFLE_MINUTES,
                CITY_ARREST_EXP, CITY_ARREST_LOSE_PERCENT, CITY_BOUNTY_PER_STAR, CITY_PATROL_AT_3, CITY_PATROL_AT_5, CITY_PATROL_MAX, CITY_PATROL_SPEED_PERCENT,
                CITY_PATROL_DASH_SECONDS, CITY_PATROL_DASH_COOLDOWN_SECONDS, CITY_PATROL_VIEW_PX,
                CITY_BOT_POLICE, CITY_BOT_POLICE_VIEW_PX, CITY_POLICE_SHIFT_SECONDS, CITY_POLICE_CALL_INTERVAL_SECONDS, CITY_POLICE_COOLDOWN_SECONDS,
                CITY_WALLS, CITY_MAP_SIZE, CITY_HOSPITAL_HEAL_PERCENT, CITY_RESIDENTIAL_HEAL_PERCENT, CITY_BANK_ORB_PERCENT, CITY_MARKET_ORB_PERCENT,
                CITY_BROADCAST_VIEW_PERCENT, CITY_DOWNTOWN_VIEW_PERCENT);
    }

    /** 설정의 화면 순서(settings.sort_order, 1부터 이어지는 번호): 그룹 순서대로, 그룹 안에서는 위 group(...)에 적은 순서대로. 그룹을 정하지 않은 설정은 맨 뒤(DEFAULTS 순서). */
    private static final java.util.Map<String, Long> SORT_ORDER_OF = new java.util.HashMap<>();
    static {
        long next = 1;
        for (String g : GROUP_ORDER) for (String n : NAMES_OF_GROUP.getOrDefault(g, List.of())) SORT_ORDER_OF.put(n, next++);
        for (Def d : DEFAULTS) if (!SORT_ORDER_OF.containsKey(d.name())) SORT_ORDER_OF.put(d.name(), next++);
    }

    /** 설정의 화면 순서(작을수록 위). 코드에 없는 설정은 0. */
    public static long sortOrderOf(String name) { return SORT_ORDER_OF.getOrDefault(name, 0L); }

    /** 설정이 속한 그룹(관리자 화면에서 묶어 보여 준다). 그룹을 정하지 않은 설정은 "기타". */
    public static String groupOf(String name) { return GROUP_OF.getOrDefault(name, "기타"); }

    // ---------------------------------------------------------------- 단위(13.3)

    /** settings.unit 칸(최대 길이). 관리자 화면에서 값 입력칸 뒤에 붙여 보여 준다. */
    public static final int UNIT_MAX_LENGTH = 20;

    private static final java.util.Map<String, String> UNIT_OF = new java.util.HashMap<>();
    private static void unit(String unit, String... names) { for (String n : names) UNIT_OF.put(n, unit); }
    static {
        unit("초", LIMIT_REPEAT_SECONDS, ZONE_SECONDS, ZONE_TICK_SECONDS, BURST_FUSE_SECONDS, OFFLINE_KEEP_SECONDS, KNOCKBACK_SECONDS, KNOCKBACK_DISTANCE, LOSE_PROTECT_SECONDS,
                ORB_SPAWN_SECONDS, SAFE_ZONE_SECONDS, DASH_SECONDS, COMBO_MAX_SECONDS,
                HOOK_SECONDS, HOOK_PULL_SECONDS, INVINCIBILITY_SECONDS, STEALTH_SECONDS, HP_HIT_SECONDS,
                POISON_TICK_SECONDS, DARKNESS_SECONDS, CLEANSE_IMMUNE_SECONDS, SLOW_SECONDS, STUN_SECONDS, FIREBALL_INTERVAL_SECONDS,
                ABSORB_SECONDS, ABSORB_TICK_SECONDS, ROOT_SECONDS, SILENCE_SECONDS, CONFUSE_SECONDS, AMPLIFY_SECONDS, FORTIFY_SECONDS, BARRIER_SECONDS);
        unit("분", WHEEL_COOLDOWN_MINUTES, NICKNAME_CHANGE_MINUTES, ART_CHANGE_MINUTES, DAILY_RESET_MINUTE, CITY_SHUFFLE_MINUTES);
        unit("시", DAILY_RESET_HOUR);
        unit("시간", PLUS_TTL_HOURS, EXTERNAL_HOLD_HOURS, MERGE_EXPIRE_HOURS);
        unit("px", ZONE_REACH_PX, HOOK_REACH_PX, BOLT_REACH_PX, REPEL_REACH_PX, WORLD_SIZE, CITY_MAP_SIZE, MIN_RADIUS, EAT_MIN_REACH, MAX_RADIUS, SAFE_CENTER_MIN, SAFE_ZONE_MIN);
        unit("px/s", MAX_SPEED, AREA_GROW_SPEED, AREA_SHRINK_SPEED);
        unit("배", VIEW_RANGE_MULTIPLIER, AMPLIFY_MULTIPLIER, HP_FLAME_MULTIPLIER, BIG_RATIO, KNOCKBACK_CAP, BOT_CAP_RATIO, DASH_SPEED_MULTIPLIER, REPEL_SPEED_MULTIPLIER,
                REPEL_KNOCKBACK, BOLT_SPEED_MULTIPLIER);
        unit("%", MERGE_BONUS_BASE_PERCENT, MERGE_BONUS_DECAY_PERCENT, MERGE_BONUS_MIN_PERCENT, MERGE_FAIL_PER_STAR_PERCENT, MERGE_FAIL_MAX_PERCENT, SKILL_HIT_DAMAGE_PERCENT, FORTIFY_PERCENT, BARRIER_HP_PERCENT, BERSERK_DRAIN_PERCENT, BERSERK_MIN_HP_PERCENT, SKILL_HEAL_PERCENT, SLOW_PERCENT, ORB_SPAWN_PERCENT, ORB_ACTIVE_PERCENT, HP_SAFE_REGEN_PERCENT, HP_KILL_HEAL_PERCENT, DEATH_LOSE_PERCENT, FLAME_HIT_LOSE_PERCENT);
        unit("명", ACTIVATE_HOLDERS, ROOM_MAX_PLAYERS, BOT_PLAYERS, BOT_MIN_PLAYERS, RANK_TITLE_MIN_PLAYERS);
        unit("개", ORB_MAX, SAFE_ZONE_MAX, AI_COMMENT_BATCH_SIZE, FIREBALL_COUNT, QUAKE_DROP_KEYWORDS);
        unit("겹", POISON_MAX_STACKS, SLOW_MAX_STACKS);
        unit("개/1000×1000px", ORB_DENSITY);
        unit("개/10000×10000px", SAFE_ZONE_DENSITY);
        unit("점", KEYWORD_LENGTH_BONUS_PER_CHAR, KEYWORD_POINTS_PER_HOLDER, EXP_SCORE_CAP, SCORE_CAP);
        unit("EXP", EXP_PER_PLUS, ATTACK_EXP, KILL_EXP);
        unit("레벨", CUSTOMIZE_UNLOCK_LEVEL);
        unit("콤보", COMBO_FLAME_AT);
        unit("°", ARENA_KR_LAT, ARENA_KR_LON, ARENA_GLOBAL_LAT, ARENA_GLOBAL_LON);
        unit("회", AI_COMMENT_DAILY_MAX, POISON_TICKS);
        unit("회/10초", LIMIT_PLUS_BURST, LIMIT_SEARCH_BURST, LIMIT_CHAT_BURST);
        unit("회/시간", LIMIT_PLUS_HOURLY, LIMIT_SEARCH_HOURLY, LIMIT_GUEST_HOURLY_IP);
        unit("회/분", LIMIT_COMMENT_PER_MINUTE, LIMIT_REPORT_PER_MINUTE);
        unit("회/일", LIMIT_COMMENT_DAILY, LIMIT_REPORT_DAILY, LIMIT_GUEST_DAILY_IP);
        unit("개/시간", LIMIT_NEW_KEYWORD_HOURLY);
        unit("개/일", LIMIT_NEW_KEYWORD_DAILY);
        unit("개", LIMIT_WS_PREAUTH_IP);
        unit("초", CITY_SPAWN_PROTECT_SECONDS, CITY_ARREST_SECONDS, CITY_WANTED_CLEAR_SECONDS, CITY_JAIL_SECONDS, CITY_JAIL_MIN_SECONDS, CITY_EVENT_INTERVAL_SECONDS, CITY_EVENT_SECONDS, CITY_PATROL_DASH_SECONDS, CITY_PATROL_DASH_COOLDOWN_SECONDS,
                CITY_POLICE_SHIFT_SECONDS, CITY_POLICE_CALL_INTERVAL_SECONDS, CITY_POLICE_COOLDOWN_SECONDS);
        unit("px", CITY_ARREST_MARGIN_PX, CITY_PATROL_VIEW_PX, CITY_BOT_POLICE_VIEW_PX);
        unit("%", CITY_POLICE_RATIO, CITY_ALLEY_CLEAR_PERCENT, CITY_PATROL_SPEED_PERCENT, CITY_ARREST_LOSE_PERCENT, CITY_SALE_ORB_PERCENT, CITY_HOSPITAL_HEAL_PERCENT, CITY_RESIDENTIAL_HEAL_PERCENT,
                CITY_BANK_ORB_PERCENT, CITY_MARKET_ORB_PERCENT, CITY_BROADCAST_VIEW_PERCENT, CITY_DOWNTOWN_VIEW_PERCENT);
        unit("대", CITY_PATROL_AT_3, CITY_PATROL_AT_5, CITY_PATROL_MAX);
        unit("레벨", CITY_POLICE_MIN_LEVEL);
        unit("EXP", CITY_ARREST_EXP);
        unit("개", CITY_BOUNTY_PER_STAR);
    }

    /** 설정 값 뒤에 붙일 단위(예: "초", "px"). 비율·배수 같은 단위 없는 값과 켜기/끄기(0·1) 값은 null. */
    public static String unitOf(String name) { return UNIT_OF.get(name); }
}
