package com.trendist.seed;

import java.util.List;
import java.util.Map;

/**
 * 영어판 초기 내용(GLOBAL 나라). 한국어 시드(DataSeeder)와 같은 키로 짝을 짓는다:
 * 칭호는 한국어 이름, 효과 종류·효과는 코드.
 * 게임 용어는 프론트 영어 사전과 맞춘다: keyword, orb, stash(보관함), trend score(유행도), combo flame, safe zone, dash.
 */
final class EnglishSeed {
    private EnglishSeed() {}

    record Title(String nameEn, String descriptionEn) {}

    /** 칭호 61개: 한국어 이름 → 영어 이름·설명 */
    static final Map<String, Title> TITLES = Map.ofEntries(
            t("트렌드 워처", "Trend Watcher", "Added your first keyword"),
            t("트렌드 탐험가", "Trend Explorer", "Added 30 keywords"),
            t("트렌드 수집가", "Trend Collector", "Added 100 keywords"),
            t("트렌드 사냥꾼", "Trend Hunter", "Added 500 keywords"),
            t("트렌드 장인", "Trend Artisan", "Added 2,000 keywords"),
            t("트렌드 전설", "Trend Legend", "Added 10,000 keywords"),
            t("완전체", "Fully Grown", "Your icon is fully grown (level 10)"),
            t("스타일리스트", "Stylist", "Customization unlocked (level 10)"),
            t("일취월장", "Rising Fast", "Reached level 20"),
            t("베테랑", "Veteran", "Reached level 30"),
            t("마스터", "Master", "Reached level 50"),
            t("그랜드마스터", "Grandmaster", "Reached level 70"),
            t("레전드", "Legend", "Reached level 100"),
            t("키워드 새싹", "Keyword Sprout", "Held 5 keywords at once"),
            t("알뜰 수집가", "Thrifty Collector", "Held 10 keywords at once"),
            t("멀티태스커", "Multitasker", "Held 20 keywords at once"),
            t("키워드 부자", "Keyword Rich", "Held 30 keywords at once"),
            t("키워드 달인", "Keyword Pro", "Held 40 keywords at once"),
            t("키워드 재벌", "Keyword Tycoon", "Held 50 keywords at once"),
            t("키워드 거물", "Keyword Mogul", "Held 70 keywords at once"),
            t("키워드 제왕", "Keyword Emperor", "Held 100 keywords at once"),
            t("키워드 신화", "Keyword Myth", "Held 200 keywords at once"),
            t("떠오르는 별", "Rising Star", "Your trend score reached 500"),
            t("큰손", "High Roller", "Your trend score reached 1,000"),
            t("슈퍼스타", "Superstar", "Your trend score reached 1,500"),
            t("거인", "Giant", "Reached max size (trend score 2,000)"),
            t("핫스타", "Hot Star", "Made the trend score TOP 10 (with 10 or more players online)"),
            t("시상대", "Podium", "Made the trend score TOP 3 (with 10 or more players online)"),
            t("정상", "Summit", "Reached #1 in trend score (with 10 or more players online)"),
            t("첫 마디", "First Words", "Earned 1 comment point"),
            t("해설 새싹", "Commentary Sprout", "Earned 10 comment points"),
            t("친절한 해설가", "Friendly Commentator", "Earned 100 comment points"),
            t("해설 대장", "Commentary Chief", "Earned 500 comment points"),
            t("호기심 많은", "Curious", "Searched for keywords 10 times"),
            t("탐색가", "Seeker", "Searched for keywords 100 times"),
            t("정보통", "Insider", "Searched for keywords 1,000 times"),
            t("첫 승리", "First Win", "Stole a keyword for the first time"),
            t("사냥꾼의 본능", "Hunter's Instinct", "Stole keywords 50 times"),
            t("아레나의 포식자", "Arena Predator", "Stole keywords 300 times"),
            t("봇 사냥 입문", "Bot Hunting 101", "Beat a bot 10 times"),
            t("봇 사냥꾼", "Bot Hunter", "Beat a bot 100 times"),
            t("기계 파괴자", "Machine Breaker", "Beat a bot 500 times"),
            t("첫 처치", "First Blood", "Took down an opponent for the first time"),
            t("해결사", "Closer", "Took down opponents 10 times"),
            t("저승사자", "Reaper", "Took down opponents 50 times"),
            t("아레나의 지배자", "Arena Overlord", "Took down opponents 200 times"),
            t("최후의 승자", "Last One Standing", "Took down opponents 1,000 times"),
            t("첫 패배", "First Defeat", "Died for the first time"),
            t("칠전팔기", "Never Give Up", "Got back up after dying 10 times"),
            t("백전노장", "Battle-Hardened", "Died 50 times but keep challenging"),
            t("불사조", "Phoenix", "Fell 200 times and rose again"),
            t("끝없는 도전자", "Endless Challenger", "Kept going after dying 1,000 times"),
            t("도토리 키재기", "Acorn Contest", "Bumped into equally matched opponents 10 times"),
            t("연속 타격", "Combo Starter", "Reached a combo of 3"),
            t("불꽃 점화", "Ignition", "Reached a combo of 5 and lit the flame"),
            t("연쇄 반응", "Chain Reaction", "Reached a combo of 10"),
            t("폭주 기관차", "Runaway Train", "Reached a combo of 20"),
            t("멈추지 않는 불꽃", "Unstoppable Flame", "Reached a combo of 40"),
            t("100 콤보", "100 Combo", "Reached a combo of 100"),
            t("보스 사냥 입문", "Boss Hunt Rookie", "Took part in defeating a boss for the first time"),
            t("보스 사냥꾼", "Boss Hunter", "Took part in defeating bosses 5 times"),
            t("보스 슬레이어", "Boss Slayer", "Took part in defeating bosses 25 times"),
            t("보스 정복자", "Boss Conqueror", "Took part in defeating bosses 100 times"),
            t("불 끄미", "Flame Snuffer", "Put out an opponent's flame for the first time"),
            t("소방관", "Firefighter", "Put out opponents' flames 10 times"),
            t("화재 진압 대장", "Fire Chief", "Put out opponents' flames 50 times"),
            t("행운 탐색자", "Lucky Seeker", "Ate 10 orbs"),
            t("구슬 수집가", "Orb Collector", "Ate 100 orbs"),
            t("구슬 마니아", "Orb Maniac", "Ate 1,000 orbs"),
            t("오뚝이", "Comeback Kid", "Lost 50 keywords and got back up"),
            t("불굴", "Unyielding", "Lost 300 keywords and never gave up"),
            t("새내기", "Newcomer", "Collected keywords on 3 different days"),
            t("단골", "Regular", "Collected keywords on 7 different days"),
            t("터줏대감", "Old-Timer", "Collected keywords on 30 different days"),
            t("산증인", "Living Witness", "Collected keywords on 100 different days"));

    private static Map.Entry<String, Title> t(String ko, String nameEn, String descriptionEn) {
        return Map.entry(ko, new Title(nameEn, descriptionEn));
    }

    /** 효과 종류 코드 → 영어 이름 */
    static final Map<String, String> EFFECT_TYPES = Map.of("TRAIL", "Trail effect", "BORDER", "Border effect");

    /** 효과: "종류코드/효과코드" → 영어 이름 */
    static final Map<String, String> EFFECTS = Map.ofEntries(
            Map.entry("TRAIL/afterimage", "Afterimage"),
            Map.entry("TRAIL/sparkle", "Stardust"),
            Map.entry("TRAIL/flame", "Flame"),
            Map.entry("TRAIL/bubble", "Bubbles"),
            Map.entry("TRAIL/rainbow", "Rainbow"),
            Map.entry("TRAIL/footprint", "Footprints"),
            Map.entry("TRAIL/petal", "Petals"),
            Map.entry("TRAIL/heart", "Hearts"),
            Map.entry("TRAIL/note", "Music notes"),
            Map.entry("TRAIL/bolt", "Lightning"),
            Map.entry("TRAIL/smoke", "Smoke"),
            Map.entry("TRAIL/snow", "Snowflakes"),
            Map.entry("TRAIL/pawprint", "Cat and dog paws"),
            Map.entry("TRAIL/birdprint", "Bird tracks"),
            Map.entry("TRAIL/bearprint", "Bear prints"),
            Map.entry("TRAIL/rabbitprint", "Rabbit prints"),
            Map.entry("BORDER/glow", "Soft glow"),
            Map.entry("BORDER/dash", "Rotating dashes"),
            Map.entry("BORDER/gradient", "Gradient"),
            Map.entry("BORDER/pulse", "Pulse"),
            Map.entry("BORDER/rainbow", "Rainbow"));
}
