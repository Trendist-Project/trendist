package com.trendist.player.entity;

import com.trendist.common.entity.BaseTimeEntity;
import com.trendist.country.entity.Country;
import com.trendist.player.memory.PlayerCounters;
import com.trendist.user.entity.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 플레이어 = 사용자 × 나라. current_score는 실시간 점수의 DB 값(4.8). */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@jakarta.persistence.Cacheable
@org.hibernate.annotations.Cache(usage = org.hibernate.annotations.CacheConcurrencyStrategy.READ_WRITE) // 엔티티 2차 캐시: 게임 작업마다 플레이어 행을 다시 읽지 않는다(수치는 메모리 PlayerCounters가 원천)
@org.hibernate.annotations.DynamicUpdate // 바뀐 칸만 UPDATE한다: 메모리가 원천인 수치(PlayerCounters)를 옛 필드 값으로 덮어쓰지 않게
@Table(name = "players",
        uniqueConstraints = @UniqueConstraint(name = "uk_players", columnNames = {"user_id", "country_id"}),
        indexes = @Index(name = "idx_players_ranking", columnList = "country_id, current_score"))
public class Player extends BaseTimeEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false) private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "country_id", nullable = false) private Country country;
    @Column(name = "title_id") private Long titleId;
    @Column(nullable = false, length = 40) private String nickname;
    @Column(name = "nickname_changed_at", columnDefinition = "DATETIME(6)") private Instant nicknameChangedAt;
    /** 지금 레벨에서 모은 EXP. 레벨이 오를 때마다 그 레벨에 필요한 만큼 빼고 남은 만큼을 이어 가진다(누적하지 않는다, 4.9) */
    @Column(nullable = false) private long exp;
    /** 레벨(levels 참조). 누적 EXP로 레벨표에서 정한 행을 가리킨다(4.9). 숫자는 getLevel()로 읽는다 */
    @ManyToOne(optional = false)
    @JoinColumn(name = "level_id", nullable = false, foreignKey = @ForeignKey(name = "fk_players_level"))
    private Level level;
    @Column(name = "current_score", nullable = false) private long currentScore; // 정수 점수(4.8)
    @Column(name = "hold_count", nullable = false) private long holdCount;
    @Column(name = "add_count", nullable = false) private long addCount;
    @Column(name = "comment_score", nullable = false) private long commentScore;
    /** 검색수(4.4). 검색할 때마다 +1. 줄지 않는다. */
    @Column(name = "search_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long searchCount;
    /** 마지막으로 방에 접속해 있던 시각(1분 단위로 고친다). 관리자 통계의 7일·30일 활동 인원과 사용자 관리에 쓴다(13.9, 13.10) */
    @Column(name = "last_seen_at", columnDefinition = "DATETIME(6)") private Instant lastSeenAt;
    /** 마지막으로 키워드를 얻은 시각(처음 만든 시각 포함). 활동한 날을 셀 때 하루에 한 번만 세는 기준이다 */
    @Column(name = "last_played_at", columnDefinition = "DATETIME(6)") private Instant lastPlayedAt;
    // 칭호용 누적 수치(4.10). 모두 줄지 않는다. 컬럼을 추가할 때 기존 행에도 0이 들어가게 DEFAULT를 둔다
    /** 공격에 성공한 횟수(키워드를 빼앗거나 잃게 했을 때, 사람·봇 모두, 4.3) */
    @Column(name = "steal_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long stealCount;
    /** 봇을 이겨 보상을 받은 횟수(4.21) */
    @Column(name = "bot_win_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long botWinCount;
    /** 구슬(? 구슬·! 구슬)을 먹은 횟수(꽝 포함, 보스 보상은 제외, 4.20) */
    @Column(name = "orb_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long orbCount;
    /** 충돌로 키워드를 잃은 횟수(4.3) */
    @Column(name = "lose_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long loseCount;
    /** 죽인 횟수: 키워드가 없는 사람·봇을 쓰러뜨린 횟수(4.31) */
    @Column(name = "kill_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long killCount;
    /** 사망한 횟수: 져서 죽은 모든 경우(키워드 없이·체력 0·보스 즉사, 사람만, 4.31) */
    @Column(name = "death_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long deathCount;
    /** 현재 유행도가 같은 원과 부딪힌 횟수(사람만, 같은 상대와는 1초에 한 번만 센다, 4.3) */
    @Column(name = "tie_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long tieCount;
    /** 보스 처치에 참여해 보상을 받은 횟수(4.35) */
    @Column(name = "boss_kill_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long bossKillCount;
    /** 가장 높았던 연속 빼앗기 콤보(최고 기록, 줄지 않는다, 4.25) */
    @Column(name = "max_combo", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long maxCombo;
    /** 상대의 콤보 불꽃을 꺼뜨린 횟수(사람·봇의 불꽃 모두, 4.25) */
    @Column(name = "flame_out_count", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long flameOutCount;
    /** 인기도(4.34): 다른 플레이어가 올리면 +1, 내리면 -1. 음수도 된다 */
    @Column(nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long popularity;
    /** 키워드를 얻은 날의 수(나라 시간대 기준으로 서로 다른 날, 처음 만든 날 포함) */
    @Column(name = "active_days", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0") private long activeDays;

    public Player(User user, Country country, String nickname, Level level) {
        this.user = user; this.country = country; this.nickname = nickname; this.level = level;
        this.currentScore = level.getLevel(); // 처음부터 레벨 값이 유행도에 1:1로 더해진다(4.8). 키워드가 없어도 1레벨이면 1이다
    }

    // ---------------------------------------------------------------- 메모리가 원천인 수치(PlayerCounters)
    // 메모리 저장소가 있고(PlayerCounters.INSTANCE) 이미 저장된 플레이어면 아래 값은 메모리가 원천이다(DB는 1분마다 저장). 없으면 지금까지처럼 필드를 쓴다.
    // 메모리를 쓸 때는 필드를 고치지 않아 이 값만 바뀐 트랜잭션은 players UPDATE를 만들지 않는다

    private PlayerCounters mem() { var s = PlayerCounters.INSTANCE; return s != null && id != null ? s : null; }
    private long field(int f) {
        return switch (f) {
            case PlayerCounters.EXP -> exp; case PlayerCounters.SCORE -> currentScore; case PlayerCounters.HOLD -> holdCount;
            case PlayerCounters.ADD -> addCount; case PlayerCounters.ACTIVE_DAYS -> activeDays; case PlayerCounters.STEAL -> stealCount;
            case PlayerCounters.BOT_WIN -> botWinCount; case PlayerCounters.ORB -> orbCount; case PlayerCounters.LOSE -> loseCount;
            case PlayerCounters.KILL -> killCount; case PlayerCounters.DEATH -> deathCount; case PlayerCounters.TIE -> tieCount;
            case PlayerCounters.BOSS_KILL -> bossKillCount; case PlayerCounters.MAX_COMBO -> maxCombo; case PlayerCounters.FLAME_OUT -> flameOutCount;
            case PlayerCounters.SEARCH -> searchCount;
            default -> throw new IllegalArgumentException("field " + f);
        };
    }
    private void setField(int f, long v) {
        switch (f) {
            case PlayerCounters.EXP -> exp = v; case PlayerCounters.SCORE -> currentScore = v; case PlayerCounters.HOLD -> holdCount = v;
            case PlayerCounters.ADD -> addCount = v; case PlayerCounters.ACTIVE_DAYS -> activeDays = v; case PlayerCounters.STEAL -> stealCount = v;
            case PlayerCounters.BOT_WIN -> botWinCount = v; case PlayerCounters.ORB -> orbCount = v; case PlayerCounters.LOSE -> loseCount = v;
            case PlayerCounters.KILL -> killCount = v; case PlayerCounters.DEATH -> deathCount = v; case PlayerCounters.TIE -> tieCount = v;
            case PlayerCounters.BOSS_KILL -> bossKillCount = v; case PlayerCounters.MAX_COMBO -> maxCombo = v; case PlayerCounters.FLAME_OUT -> flameOutCount = v;
            case PlayerCounters.SEARCH -> searchCount = v;
            default -> throw new IllegalArgumentException("field " + f);
        }
    }
    private long read(int f) { var m = mem(); return m != null ? m.get(this, f) : field(f); }
    private void write(int f, long v) { var m = mem(); if (m != null) m.set(this, f, v); else setField(f, v); }
    private void plus(int f, long d) { var m = mem(); if (m != null) m.add(this, f, d); else setField(f, field(f) + d); }

    /** DB에서 읽은(필드의) 값들: 메모리 저장소가 처음 만질 때 채우는 데만 쓴다 */
    public long[] rawCounters() { long[] v = new long[PlayerCounters.SIZE]; for (int f = 0; f < v.length; f++) v[f] = field(f); return v; }
    public Level rawLevel() { return level; }
    public Instant rawLastPlayedAt() { return lastPlayedAt; }

    /** 레벨 숫자(1~100) */
    public long getLevel() { return getLevelRow().getLevel(); }
    /** 레벨표 행 */
    public Level getLevelRow() { var m = mem(); return m != null ? m.level(this) : level; }

    public long getExp() { return read(PlayerCounters.EXP); }
    public long getCurrentScore() { return read(PlayerCounters.SCORE); }
    public long getHoldCount() { return read(PlayerCounters.HOLD); }
    public long getAddCount() { return read(PlayerCounters.ADD); }
    public long getActiveDays() { return read(PlayerCounters.ACTIVE_DAYS); }
    public long getStealCount() { return read(PlayerCounters.STEAL); }
    public long getBotWinCount() { return read(PlayerCounters.BOT_WIN); }
    public long getOrbCount() { return read(PlayerCounters.ORB); }
    public long getLoseCount() { return read(PlayerCounters.LOSE); }
    public long getKillCount() { return read(PlayerCounters.KILL); }
    public long getDeathCount() { return read(PlayerCounters.DEATH); }
    public long getTieCount() { return read(PlayerCounters.TIE); }
    public long getBossKillCount() { return read(PlayerCounters.BOSS_KILL); }
    public long getMaxCombo() { return read(PlayerCounters.MAX_COMBO); }
    public long getFlameOutCount() { return read(PlayerCounters.FLAME_OUT); }
    public long getSearchCount() { return read(PlayerCounters.SEARCH); }
    public Instant getLastPlayedAt() { var m = mem(); return m != null ? m.lastPlayedAt(this) : lastPlayedAt; }

    public void addExp(long amount) { write(PlayerCounters.EXP, getExp() + amount); }
    /** 지금 레벨에서 모은 EXP로 바꾼다(레벨이 오르며 남은 EXP, LevelService.advance) */
    public void setExp(long exp) { write(PlayerCounters.EXP, exp); }
    public void setLevel(Level level) { var m = mem(); if (m != null) m.setLevel(this, level); else this.level = level; }
    public void setCurrentScore(long score) { write(PlayerCounters.SCORE, score); }
    public void incAdd() { plus(PlayerCounters.ADD, 1); }
    public void incHold() { write(PlayerCounters.HOLD, getHoldCount() + 1); }
    public void decHold() { write(PlayerCounters.HOLD, Math.max(0, getHoldCount() - 1)); }
    public void setHoldCount(long holdCount) { write(PlayerCounters.HOLD, Math.max(0, holdCount)); }
    /** 플레이했다(만들기·키워드 얻기). 직전 플레이와 그 나라 시간대로 다른 날이면 활동한 날 +1(4.10) */
    public void touchPlayed(Instant now, ZoneId zone) {
        Instant last = getLastPlayedAt();
        if (last == null || !LocalDate.ofInstant(last, zone).equals(LocalDate.ofInstant(now, zone))) write(PlayerCounters.ACTIVE_DAYS, getActiveDays() + 1);
        var m = mem();
        if (m != null) m.setLastPlayedAt(this, now); else this.lastPlayedAt = now;
    }
    public void incSteal() { plus(PlayerCounters.STEAL, 1); }
    public void incBotWin() { plus(PlayerCounters.BOT_WIN, 1); }
    public void incOrb() { plus(PlayerCounters.ORB, 1); }
    public void incLose() { plus(PlayerCounters.LOSE, 1); }
    public void incKill() { plus(PlayerCounters.KILL, 1); }
    /** 메모리에 모은 킬·빼앗기 수를 한꺼번에 더한다(player/memory 플러시, 정확히 한 번만 호출) */
    public void addKills(long n) { plus(PlayerCounters.KILL, n); }
    public void addSteals(long n) { plus(PlayerCounters.STEAL, n); }
    public void incBossKill() { plus(PlayerCounters.BOSS_KILL, 1); }
    public void incDeath() { plus(PlayerCounters.DEATH, 1); }
    public void incTie() { plus(PlayerCounters.TIE, 1); }
    public void incFlameOut() { plus(PlayerCounters.FLAME_OUT, 1); }
    public void incSearch() { plus(PlayerCounters.SEARCH, 1); }
    /** 최고 콤보를 올린다(더 클 때만). 올랐으면 true */
    public boolean raiseMaxCombo(long combo) {
        var m = mem();
        if (m != null) return m.raise(this, PlayerCounters.MAX_COMBO, combo);
        if (maxCombo >= combo) return false;
        maxCombo = combo;
        return true;
    }
    /** 활성 칭호(4.10). null이면 숨김. 가진 칭호인지는 서비스가 확인한다. */
    public void changeTitle(Long titleId) { this.titleId = titleId; }

    /** 관리자가 바꾼 닉네임(13.10). 사용자의 변경 간격에는 넣지 않는다. */
    public void adminRename(String nickname) { this.nickname = nickname; }

    /** 닉네임 변경. 변경 간격 검사는 서비스가 하고, 여기서는 변경 시각을 함께 남긴다(4.1). */
    public void changeNickname(String nickname, Instant now) {
        this.nickname = nickname;
        this.nicknameChangedAt = now;
    }
}
