package com.trendist.player.service;

import com.trendist.common.code.CodeTables;
import com.trendist.common.exception.ApiException;
import com.trendist.country.entity.Country;
import com.trendist.country.service.CountryService;
import com.trendist.game.event.GameEvents;
import com.trendist.game.room.Room;
import com.trendist.keyword.support.TrendFormula;
import com.trendist.player.dto.PlayerDtos;
import com.trendist.player.entity.Player;
import com.trendist.player.repository.PlayerRepository;
import com.trendist.player.support.NicknameValidator;
import com.trendist.setting.service.SettingService;
import com.trendist.setting.support.SettingKeys;
import com.trendist.title.entity.Title;
import com.trendist.title.repository.TitleRepository;
import com.trendist.user.entity.User;
import com.trendist.user.repository.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PlayerServiceImpl implements PlayerService {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(PlayerServiceImpl.class);
    private final PlayerRepository players;
    private final UserRepository users;
    private final CountryService countries;
    private final com.trendist.keyword.holding.Holdings holdings;
    private final LevelService levels;
    private final TrendFormula formula;
    private final CodeTables codes;
    private final ApplicationEventPublisher events;
    private final SettingService settings;
    private final TitleRepository titles;
    private final com.trendist.profile.support.ProfileLooks looks;
    private final Clock clock;
    private final com.trendist.stats.support.ActivityCounter activity;
    private final com.trendist.player.memory.PlayerCounterBuffer counterBuffer;
    private final org.springframework.transaction.support.TransactionTemplate tx;

    @Override
    @Transactional(readOnly = true)
    public Optional<Player> findCurrent(long userId) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("NO_USER"));
        Long countryId = u.getCountry() != null ? u.getCountry().getId()
                : countries.requireOpen(CountryService.DEFAULT_COUNTRY).getId();
        // (사용자, 나라) → 플레이어 번호는 바뀌지 않는다(플레이어 행을 지우지 않는다): 번호를 기억해 두고 엔티티는 2차 캐시로 읽는다
        Long known = playerIdOf.getIfPresent(userId + ":" + countryId);
        if (known != null) {
            Optional<Player> p = players.findById(known);
            if (p.isPresent()) return p;
        }
        Optional<Player> found = players.findByUserIdAndCountryId(userId, countryId);
        found.ifPresent(p -> playerIdOf.put(userId + ":" + countryId, p.getId()));
        return found;
    }

    /** (사용자 번호:나라 번호) → 플레이어 번호 */
    private final com.github.benmanes.caffeine.cache.Cache<String, Long> playerIdOf = com.github.benmanes.caffeine.cache.Caffeine.newBuilder().maximumSize(500_000).build();

    @Override
    @Transactional
    public Optional<Player> selectCountry(long userId, String countryCode) {
        Country c = countries.requireOpen(countryCode);
        User u = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("NO_USER"));
        if (u.getCountry() == null || !u.getCountry().getId().equals(c.getId())) u.setCountry(c); // 마지막으로 플레이한 지역
        return players.findByUserIdAndCountryId(userId, c.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<JoinInfo> joinInfo(long userId) {
        return findCurrent(userId).map(p -> {
            String title = p.getTitleId() == null ? null
                    : titles.findById(p.getTitleId()).filter(Title::isEnabled).map(t -> t.name(com.trendist.common.support.Lang.ofLocale(p.getCountry().getDefaultLocale()))).orElse(null);
            // 장착한 꾸미기 프로필(4.9). 효과·그림은 로그인 사용자만 그린다
            var look = looks.equippedLook(p);
            return new JoinInfo(p.getId(), p.getCountry().getId(), p.getNickname(), Math.toIntExact(p.getLevel()), p.getCurrentScore(),
                    title, look.toSkin(), look.trailEffect());
        });
    }


    @Override
    @Transactional(readOnly = true)
    public boolean isGuest(long userId) {
        return users.findById(userId).map(com.trendist.user.entity.User::isGuest).orElse(true);
    }

    @Override
    public Player requireCurrent(long userId) {
        return findCurrent(userId).orElseThrow(() -> ApiException.notFound("NO_PLAYER", "닉네임을 먼저 정해 주세요"));
    }

    @Override
    @Transactional
    public Player create(long userId, String rawNickname, String countryCode) {
        String nickname = NicknameValidator.clean(rawNickname);
        Country c = countries.requireOpen(countryCode);
        User u = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("NO_USER"));
        if (players.findByUserIdAndCountryId(userId, c.getId()).isPresent()) {
            throw ApiException.conflict("PLAYER_EXISTS", "이미 이 나라의 닉네임이 있어요");
        }
        u.setCountry(c);
        Player p = players.save(new Player(u, c, nickname, levels.rowFor(0)));
        activity.add(c.getId(), com.trendist.stats.support.ActivityCounter.Kind.NEW_PLAYER); // 사이트 통계(13.9)
        p.touchPlayed(Instant.now(clock), ZoneId.of(c.getTimezone()));
        return p;
    }

    @Override
    @Transactional
    public Player changeNickname(long userId, String rawNickname) {
        String nickname = NicknameValidator.clean(rawNickname);
        Player p = requireCurrent(userId);
        if (nickname.equals(p.getNickname())) throw ApiException.badRequest("NICKNAME_SAME", "지금 닉네임과 같아요");
        Instant now = Instant.now(clock);
        Instant changeableAt = changeableAt(p);
        if (changeableAt != null && now.isBefore(changeableAt)) {
            long minutes = Math.max(1, (Duration.between(now, changeableAt).getSeconds() + 59) / 60);
            throw ApiException.conflict("NICKNAME_TOO_SOON", "닉네임은 " + minutes + "분 뒤에 바꿀 수 있어요");
        }
        p.changeNickname(nickname, now);
        events.publishEvent(new GameEvents.NicknameChanged(p.getCountry().getId(), p.getId(), nickname));
        return p;
    }

    /** 다음에 닉네임을 바꿀 수 있는 시각. 처음 정한 뒤 한 번도 바꾸지 않았으면 null(바로 가능). */
    private Instant changeableAt(Player p) {
        if (p.getNicknameChangedAt() == null) return null;
        return p.getNicknameChangedAt().plus(Duration.ofMinutes(settings.getInt(SettingKeys.NICKNAME_CHANGE_MINUTES)));
    }

    /**
     * 킬(4.31). 메모리 버퍼가 켜져 있으면 행을 잠그지 않고 버퍼에만 쌓는다(1분마다 applyBufferedCounters가 반영).
     * 꺼져 있으면 지금까지처럼 행을 잠그고 바로 반영한다. 트랜잭션은 DB를 쓸 때만 연다.
     */
    @Override
    public void recordKill(long playerId) {
        if (counterBuffer.enabled()) {
            counterBuffer.addKill(playerId, settings.getInt(SettingKeys.KILL_EXP));
            return;
        }
        tx.executeWithoutResult(s -> players.findByIdForUpdate(playerId).ifPresent(this::awardKill));
    }

    /** 공격 성공(4.3). 킬과 같은 방식으로 버퍼를 쓴다. */
    @Override
    public void recordSteal(long playerId) {
        if (counterBuffer.enabled()) {
            counterBuffer.addSteal(playerId, settings.getInt(SettingKeys.ATTACK_EXP));
            return;
        }
        tx.executeWithoutResult(s -> players.findByIdForUpdate(playerId).ifPresent(this::awardAttack));
    }

    /** 플러시: 모아 둔 값을 행 하나에 한 번에 더하고, 점수·레벨을 한 번만 다시 정한다. 행이 없으면(탈퇴 등) 버린다. */
    @Override
    @Transactional
    public void applyBufferedCounters(long playerId, long kills, long steals, long exp) {
        players.findByIdForUpdate(playerId).ifPresent(p -> {
            p.addKills(kills);
            p.addSteals(steals);
            if (exp > 0) p.addExp(exp);
            recompute(p);
        });
    }

    // 콤보·불꽃 끄기·무승부·사망은 메모리 수치만 고친다(DB는 1분마다 저장). 예전에는 건마다 UPDATE를 쳐서, 같은 순간 그 플레이어를 잠근 잃기·빼앗기가 끝나기를 기다렸다

    @Override
    public void recordCombo(long playerId, int combo) {
        var mem = com.trendist.player.memory.PlayerCounters.INSTANCE;
        int r = mem == null ? -1 : mem.raiseIfLoaded(playerId, com.trendist.player.memory.PlayerCounters.MAX_COMBO, combo);
        boolean raised = r >= 0 ? r == 1 : players.findById(playerId).map(p -> p.raiseMaxCombo(combo)).orElse(false);
        if (raised) events.publishEvent(new GameEvents.TitleCheck(playerId)); // 칭호(4.10)
    }

    @Override
    public void recordFlameOut(long playerId) { addCounter(playerId, com.trendist.player.memory.PlayerCounters.FLAME_OUT, Player::incFlameOut); } // 칭호(4.10)

    @Override
    public void recordTie(long playerId) { addCounter(playerId, com.trendist.player.memory.PlayerCounters.TIE, Player::incTie); } // 칭호(4.10)

    @Override
    public void recordDefeat(long playerId) { addCounter(playerId, com.trendist.player.memory.PlayerCounters.DEATH, Player::incDeath); } // 칭호(4.31)

    /** 누적 수치 +1: 메모리에 있으면 바로, 없으면 플레이어를 한 번 읽어(메모리를 채우며) 더한다. 그리고 칭호를 검사한다 */
    private void addCounter(long playerId, int field, java.util.function.Consumer<Player> viaEntity) {
        var mem = com.trendist.player.memory.PlayerCounters.INSTANCE;
        boolean done = mem != null && mem.addIfLoaded(playerId, field, 1);
        if (!done) {
            Optional<Player> p = players.findById(playerId);
            if (p.isEmpty()) return;
            viaEntity.accept(p.get());
        }
        events.publishEvent(new GameEvents.TitleCheck(playerId));
    }

    @Override
    public void awardAttack(Player p) {
        p.incSteal(); // 칭호(4.10)
        p.addExp(settings.getInt(SettingKeys.ATTACK_EXP)); // 공격에 성공할 때마다 EXP(관리자 설정 attack_exp)
        recompute(p); // 레벨·점수를 다시 정하고 방과 칭호 검사에 알린다
    }

    @Override
    @Transactional
    public long awardMonster(long playerId, long exp, double levelPercent, boolean cleared) {
        return players.findByIdForUpdate(playerId).map(p -> {
            if (cleared) p.incBossKill(); // 칭호(4.35)
            // 기준은 받는 사람 자신의 **현재 레벨의 폭**(그 레벨에 오를 때 필요했던 EXP). 사람마다 달라 같은 %도 EXP는 다르다. 1레벨은 폭이 0이라 다음 레벨로 가는 폭을 쓴다
            long base = levels.row(p.getLevel()).getRequiredExp();
            if (base <= 0) base = Math.max(0, levels.nextRequired(p.getLevel()));
            long total = exp + (levelPercent > 0 ? Math.round(base * levelPercent / 100.0) : 0);
            if (total > 0) p.addExp(total);
            recompute(p);
            return Math.max(0, total);
        }).orElse(0L);
    }

    @Override
    public void awardKill(Player p) {
        p.incKill(); // 칭호(4.31)
        p.addExp(settings.getInt(SettingKeys.KILL_EXP)); // 죽였을 때 EXP(관리자 설정 kill_exp)
        recompute(p);
    }

    @Override
    public PlayerDtos.PlayerSummary summary(Player p) {
        return new PlayerDtos.PlayerSummary(p.getId(), p.getNickname(), p.getCountry().getCode(), p.getLevel(), p.getExp(),
                levels.nextRequired(p.getLevel()), p.getCurrentScore(), p.getHoldCount(), p.getAddCount(),
                p.getCommentScore(), p.getSearchCount(), changeableAt(p), p.getStealCount(), p.getBotWinCount(), p.getActiveDays(), p.getKillCount(), p.getDeathCount(),
                p.getPopularity(), p.getCreatedAt());
    }

    @Override
    public long recompute(Player p) {
        Instant now = Instant.now(clock);
        // 키워드 점수가 모두 정수라 합도 정수다(4.8)
        long sum = holdings.sumActiveTrendValue(p.getId(), now, codes.keywordStateId(CodeTables.KW_ACTIVE));
        var progress = levels.advance(p.getLevel(), p.getExp()); // 레벨이 오르면 필요한 EXP를 빼고 남은 EXP를 이어 가진다
        p.setLevel(progress.row());
        p.setExp(progress.exp());
        long score = formula.expScore(levels.totalExp(p.getLevel(), p.getExp())) + sum + p.getLevel(); // 레벨 값이 유행도에 1:1로 더해진다(4.8)
        p.setCurrentScore(score);
        events.publishEvent(new GameEvents.PlayerScoreChanged(p.getCountry().getId(), p.getId(), score, p.getExp(),
                p.getLevel(), p.getHoldCount()));
        events.publishEvent(new GameEvents.TitleCheck(p.getId())); // 추가·레벨·보유 수·점수가 바뀌었을 수 있다(4.10)
        return score;
    }

    @Override
    public void recomputeLockedAll(java.util.Collection<Long> playerIds, boolean fixHoldCount) {
        List<Long> sorted = new java.util.ArrayList<>(new java.util.TreeSet<>(playerIds)); // 번호 순으로 잠근다(교착 방지)
        for (int i = 0; i < sorted.size(); i += RECOMPUTE_CHUNK) {
            List<Long> part = sorted.subList(i, Math.min(sorted.size(), i + RECOMPUTE_CHUNK));
            try {
                // 수치와 보관함이 메모리라 재합산은 DB를 거의 치지 않는다: 플레이어마다 트랜잭션을 열던 것을 묶음마다 하나로
                tx.executeWithoutResult(s -> { for (Long id : part) lockedRecompute(id, fixHoldCount); });
            } catch (RuntimeException e) {
                log.warn("recompute chunk failed; retrying one by one", e);
                for (Long id : part) {
                    try { tx.executeWithoutResult(s -> lockedRecompute(id, fixHoldCount)); } catch (RuntimeException ex) { log.warn("recompute {} failed", id, ex); }
                }
            }
        }
    }

    private static final int RECOMPUTE_CHUNK = 20; // 묶음이 크면 그동안 그 플레이어들의 게임 작업이 잠금을 기다린다(작게 나눠 짧게 잡는다)

    private void lockedRecompute(long playerId, boolean fixHoldCount) {
        players.findByIdForUpdate(playerId).ifPresent(p -> {
            if (fixHoldCount) p.setHoldCount((int) holdings.countUnexpired(p.getId(), Instant.now(clock)));
            recompute(p);
        });
    }

    @Override
    @Transactional
    public void recomputeLocked(long playerId, boolean fixHoldCount) {
        players.findByIdForUpdate(playerId).ifPresent(p -> {
            if (fixHoldCount) p.setHoldCount((int) holdings.countUnexpired(p.getId(), Instant.now(clock)));
            recompute(p);
        });
    }
}
