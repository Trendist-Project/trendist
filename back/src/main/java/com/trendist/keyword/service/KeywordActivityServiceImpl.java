package com.trendist.keyword.service;

import com.trendist.common.code.CodeTables;
import com.trendist.common.exception.ApiException;
import com.trendist.keyword.dto.KeywordDtos;
import com.trendist.keyword.entity.Keyword;
import com.trendist.keyword.entity.KeywordLog24h;
import com.trendist.keyword.entity.KeywordLogDaily;
import com.trendist.keyword.repository.KeywordLog24hRepository;
import com.trendist.keyword.repository.KeywordLogDailyRepository;
import com.trendist.keyword.repository.KeywordRepository;
import com.trendist.keyword.support.SearchCounter;
import com.trendist.player.entity.Player;
import com.trendist.player.service.PlayerService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class KeywordActivityServiceImpl implements KeywordActivityService {
    private static final int KEEP_DAYS = 180;

    private final KeywordRepository keywords;
    private final com.trendist.keyword.repository.KeywordMergePartRepository mergeParts;
    private final com.trendist.keyword.memory.MergeCatalog mergeCatalog;
    private final KeywordLog24hRepository hourly;
    private final KeywordLogDailyRepository daily;
    private final com.trendist.keyword.holding.Holdings holdings;
    private final PlayerService playerService;
    private final SearchCounter searchCounter;
    private final Clock clock;

    // ---------------------------------------------------------------- 기록(매시 정각)

    @Override
    @Transactional
    public void recordHour(Instant hourStart, Map<Long, Long> searched) {
        Instant hourEnd = hourStart.plus(1, ChronoUnit.HOURS);
        // 대상: 가진 사람이 있거나, 그 시간에 바뀌었거나, 검색된 키워드. 카운터는 메모리가 원천이라 키워드 행이 갱신되지 않으므로 이 시간에 카운터가 바뀐 키워드도 넣는다
        Set<Long> extra = new HashSet<>(searched.keySet());
        var counters = com.trendist.keyword.memory.KeywordCounters.INSTANCE;
        if (counters != null) extra.addAll(counters.drainTouched());
        if (extra.isEmpty()) extra.add(-1L); // 빈 IN 목록을 피하려고 없는 번호 하나를 넣는다
        List<Keyword> targets = new ArrayList<>(new LinkedHashSet<>(keywords.findLogTargets(hourStart, extra)));
        // 키워드마다 3~6번 치던 조회를 묶음마다 2번으로: 시간별 24칸 전부와 그날의 하루 행을 한 번에 읽어 메모리에서 계산하고, 바뀐 행은 한 번에 저장한다
        for (int from = 0; from < targets.size(); from += LOG_CHUNK) {
            List<Keyword> chunk = targets.subList(from, Math.min(targets.size(), from + LOG_CHUNK));
            List<Long> ids = chunk.stream().map(Keyword::getId).toList();
            Map<Long, List<KeywordLog24h>> rowsOf = new HashMap<>();
            for (KeywordLog24h r : hourly.findByKeywordIdIn(ids)) rowsOf.computeIfAbsent(r.getKeyword().getId(), x -> new ArrayList<>()).add(r);
            Set<LocalDate> dates = new HashSet<>();
            for (Keyword k : chunk) dates.add(hourStart.atZone(ZoneId.of(k.getCountry().getTimezone())).toLocalDate());
            Map<String, KeywordLogDaily> dayOf = new HashMap<>();
            for (KeywordLogDaily d : daily.findByKeywordIdInAndRecordDateIn(ids, dates)) dayOf.put(d.getKeyword().getId() + "|" + d.getRecordDate(), d);
            for (Keyword k : chunk) {
                ZoneId zone = ZoneId.of(k.getCountry().getTimezone());
                List<KeywordLog24h> rows = rowsOf.computeIfAbsent(k.getId(), x -> new ArrayList<>());
                Base base = base(k, hourStart, rows);
                long searchInc = searched.getOrDefault(k.getId(), 0L);
                int slot = hourStart.atZone(zone).getHour();
                KeywordLog24h row = rows.stream().filter(r -> r.getHourSlot() == slot).findFirst().orElse(null);
                if (row == null) { row = new KeywordLog24h(k, slot); rows.add(row); }
                // 새 칸은 값을 채운 뒤에 저장한다(recorded_at은 NOT NULL)
                row.overwrite(hourStart, k.getSearchCount(), k.getAddCount(), k.getHolderCount(),
                        searchInc, Math.max(0, k.getAddCount() - base.plus()), k.getHolderCount() - base.holders());
                if (row.getId() == null) hourly.save(row);
                // 그 현지 날짜의 시간별 칸에서 하루 행을 다시 만든다(증분은 합, 누적값은 마지막 칸). 매번 덮어써서 중복 합산이 없다
                LocalDate date = hourStart.atZone(zone).toLocalDate();
                Instant dayStart = date.atStartOfDay(zone).toInstant();
                List<KeywordLog24h> today = rows.stream().filter(r -> !r.getRecordedAt().isBefore(dayStart) && r.getRecordedAt().isBefore(hourEnd))
                        .sorted(Comparator.comparing(KeywordLog24h::getRecordedAt)).toList();
                if (today.isEmpty()) continue;
                KeywordLog24h last = today.getLast();
                KeywordLogDaily d = dayOf.computeIfAbsent(k.getId() + "|" + date, x -> daily.save(new KeywordLogDaily(k, date)));
                d.overwrite(last.getSearchCount(), last.getAddCount(), last.getHolderCount(),
                        today.stream().mapToLong(KeywordLog24h::getSearchInc).sum(),
                        today.stream().mapToLong(KeywordLog24h::getAddInc).sum(),
                        today.stream().mapToLong(KeywordLog24h::getHolderInc).sum());
            }
            hourly.flush(); // 바뀐 칸은 묶어서 저장된다(hibernate.jdbc.batch_size)
        }
        daily.deleteOlderThan(LocalDate.now(clock).minusDays(KEEP_DAYS));
    }

    /** 기록할 때 한 번에 읽고 쓰는 키워드 수(IN 목록 길이) */
    private static final int LOG_CHUNK = 500;

    /**
     * 그 시각 직전의 추가수와 가진 사람 수(증분은 지금 값에서 이것을 뺀다): 이미 읽어 둔 그 키워드의 24칸에서 찾는다.
     * 직전 기록이 없으면(새 키워드거나 기록을 시작하기 전부터 있던 키워드) 그 시간 뒤에 +되어 남아 있는 행만 이번 증분으로 본다.
     * 옛 누적값이 한 시간에 몰려 그래프가 튀지 않게 하려는 것이다
     */
    private Base base(Keyword k, Instant since, List<KeywordLog24h> rows) {
        KeywordLog24h prev = null;
        for (KeywordLog24h r : rows) if (r.getRecordedAt() != null && r.getRecordedAt().isBefore(since) && (prev == null || r.getRecordedAt().isAfter(prev.getRecordedAt()))) prev = r;
        if (prev != null) return new Base(prev.getAddCount(), prev.getHolderCount());
        long recent = holdings.countPlusedSince(k.getId(), since);
        return new Base(Math.max(0, k.getAddCount() - recent), Math.max(0, k.getHolderCount() - recent));
    }

    /** 그 시각 직전의 추가수와 가진 사람 수. 증분은 지금 값에서 이것을 뺀다. */
    private record Base(long plus, long holders) {}

    // ---------------------------------------------------------------- 조회

    @Override
    @Transactional(readOnly = true)
    public KeywordDtos.Activity activity(long userId, long keywordId, String range) {
        Player p = playerService.requireCurrent(userId);
        Keyword k = keywords.findById(keywordId)
                .filter(x -> !x.isMerged() && x.getCountry().getId().equals(p.getCountry().getId()))
                .filter(x -> !CodeTables.KW_BANNED.equals(x.getKeywordState().getName()))
                .orElseThrow(() -> ApiException.notFound("KEYWORD_NOT_FOUND", "키워드를 찾을 수 없어요"));
        return build(k, range);
    }

    @Override
    @Transactional(readOnly = true)
    public KeywordDtos.Activity mergedActivity(long userId, long mergedKeywordId, String range) {
        Player p = playerService.requireCurrent(userId);
        Keyword m = keywords.findById(mergedKeywordId)
                .filter(x -> x.isMerged() && x.getCountry().getId().equals(p.getCountry().getId()))
                .orElseThrow(() -> ApiException.notFound("KEYWORD_NOT_FOUND", "키워드를 찾을 수 없어요"));
        // 구성 원본의 활동 그래프를 같은 구간끼리 합산한다(시작 시각이 같은 점끼리)
        Map<Instant, long[]> sum = new java.util.TreeMap<>();
        Map<Instant, Boolean> live = new HashMap<>();
        long search = 0, add = 0, holders = 0;
        String zone = null;
        List<Keyword> parts = keywords.findAllCached(mergeCatalog.partIds(m.getId())).stream()
                .filter(part -> !CodeTables.KW_BANNED.equals(part.getKeywordState().getName())).toList();
        Map<Long, Logs> logs = logsOf(parts, range); // 구성 원본 전부의 기록을 한 번에
        for (Keyword part : parts) {
            KeywordDtos.Activity a = build(part, range, logs.get(part.getId()));
            zone = a.timezone();
            search += a.searchCount(); add += a.addCount(); holders += a.holders();
            for (KeywordDtos.ActivityPoint pt : a.points()) {
                long[] v = sum.computeIfAbsent(pt.t(), t -> new long[3]);
                v[0] += pt.search(); v[1] += pt.plus(); v[2] += pt.holders();
                live.merge(pt.t(), pt.live(), Boolean::logicalOr);
            }
        }
        List<KeywordDtos.ActivityPoint> points = new ArrayList<>();
        sum.forEach((t, v) -> points.add(new KeywordDtos.ActivityPoint(t, v[0], v[1], v[2], live.get(t))));
        return new KeywordDtos.Activity(range, zone == null ? m.getCountry().getTimezone() : zone, points, search, add, holders);
    }

    @Override
    @Transactional(readOnly = true)
    public KeywordDtos.Activity publicActivity(long keywordId, String range) {
        Keyword k = keywords.findById(keywordId)
                .filter(x -> !x.isMerged() && !CodeTables.KW_BANNED.equals(x.getKeywordState().getName()))
                .orElseThrow(() -> ApiException.notFound("KEYWORD_NOT_FOUND", "키워드를 찾을 수 없어요"));
        return build(k, range);
    }

    /** 한 키워드의 기록: 시간별 24칸 전부와(키워드당 최대 24행) 필요한 구간의 하루 행 */
    private record Logs(List<KeywordLog24h> hours, List<KeywordLogDaily> days) {}

    /** 여러 키워드의 기록을 한 번에 읽는다(시간별 1번, 하루 행 1번). 예전에는 키워드마다 3번씩 읽었다 */
    private Map<Long, Logs> logsOf(List<Keyword> ks, String range) {
        Map<Long, Logs> out = new HashMap<>();
        if (ks.isEmpty()) return out;
        List<Long> ids = ks.stream().map(Keyword::getId).toList();
        Map<Long, List<KeywordLog24h>> hours = new HashMap<>();
        for (KeywordLog24h r : hourly.findByKeywordIdIn(ids)) hours.computeIfAbsent(r.getKeyword().getId(), x -> new ArrayList<>()).add(r);
        Map<Long, List<KeywordLogDaily>> days = new HashMap<>();
        int n = switch (range) { case "7d" -> 7; case "30d" -> 30; case "180d" -> 180; default -> 0; };
        if (n > 0) {
            Instant thisHour = Instant.now(clock).truncatedTo(ChronoUnit.HOURS);
            LocalDate from = null;
            for (Keyword k : ks) {
                LocalDate f = thisHour.atZone(ZoneId.of(k.getCountry().getTimezone())).toLocalDate().minusDays(n); // 구간 바로 앞날까지
                if (from == null || f.isBefore(from)) from = f;
            }
            for (KeywordLogDaily d : daily.findByKeywordIdInAndRecordDateGreaterThanEqual(ids, from)) days.computeIfAbsent(d.getKeyword().getId(), x -> new ArrayList<>()).add(d);
        }
        for (Long id : ids) out.put(id, new Logs(hours.getOrDefault(id, List.of()), days.getOrDefault(id, List.of())));
        return out;
    }

    private KeywordDtos.Activity build(Keyword k, String range) {
        return build(k, range, logsOf(List.of(k), range).get(k.getId()));
    }

    private KeywordDtos.Activity build(Keyword k, String range, Logs logs) {
        ZoneId zone = ZoneId.of(k.getCountry().getTimezone());
        Instant now = Instant.now(clock);
        Instant thisHour = now.truncatedTo(ChronoUnit.HOURS);

        // 이번 시간: 아직 정각 잡이 기록하지 않았으므로 지금 누적값과 메모리 검색 카운터로 만든다("집계 중")
        Base base = base(k, thisHour, logs.hours());
        long liveSearch = searchCounter.pending(k.getId());
        long livePlus = Math.max(0, k.getAddCount() - base.plus());

        List<KeywordDtos.ActivityPoint> points = switch (range) {
            case "24h" -> hourlyPoints(k, thisHour, liveSearch, livePlus, logs);
            case "7d" -> dailyPoints(k, zone, thisHour, 7, liveSearch, livePlus, logs);
            case "30d" -> dailyPoints(k, zone, thisHour, 30, liveSearch, livePlus, logs);
            case "180d" -> dailyPoints(k, zone, thisHour, 180, liveSearch, livePlus, logs);
            default -> throw ApiException.badRequest("ACTIVITY_RANGE", "기간은 24h, 7d, 30d, 180d 중 하나예요");
        };
        return new KeywordDtos.Activity(range, zone.getId(), points,
                k.getSearchCount() + liveSearch, k.getAddCount(), k.getHolderCount());
    }

    /** 최근 24시간: 지난 23시간의 칸(없으면 0) + 이번 시간. 가진 사람 수는 기록이 없는 시간에 직전 값을 이어 쓴다. */
    private List<KeywordDtos.ActivityPoint> hourlyPoints(Keyword k, Instant thisHour, long liveSearch, long livePlus, Logs logs) {
        Instant from = thisHour.minus(23, ChronoUnit.HOURS);
        Map<Instant, KeywordLog24h> rows = new HashMap<>();
        KeywordLog24h before = null; // 구간 바로 앞의 마지막 칸
        for (KeywordLog24h r : logs.hours()) {
            if (r.getRecordedAt() == null) continue;
            if (!r.getRecordedAt().isBefore(from) && r.getRecordedAt().isBefore(thisHour)) rows.put(r.getRecordedAt(), r);
            else if (r.getRecordedAt().isBefore(from) && (before == null || r.getRecordedAt().isAfter(before.getRecordedAt()))) before = r;
        }
        long holders = before == null ? 0L : before.getHolderCount();
        List<KeywordDtos.ActivityPoint> out = new ArrayList<>();
        for (Instant t = from; t.isBefore(thisHour); t = t.plus(1, ChronoUnit.HOURS)) {
            KeywordLog24h r = rows.get(t);
            if (r != null) holders = r.getHolderCount();
            out.add(new KeywordDtos.ActivityPoint(t, r == null ? 0 : r.getSearchInc(), r == null ? 0 : r.getAddInc(), holders, false));
        }
        out.add(new KeywordDtos.ActivityPoint(thisHour, liveSearch, livePlus, k.getHolderCount(), true));
        return out;
    }

    /** 최근 N일(현지 날짜): 지난 날은 하루 행(없으면 0), 오늘은 오늘의 시간별 칸 + 이번 시간. */
    private List<KeywordDtos.ActivityPoint> dailyPoints(Keyword k, ZoneId zone, Instant thisHour, int days, long liveSearch, long livePlus, Logs logs) {
        LocalDate today = thisHour.atZone(zone).toLocalDate();
        LocalDate from = today.minusDays(days - 1L);
        Map<LocalDate, KeywordLogDaily> rows = new HashMap<>();
        long holders = 0;
        List<KeywordLogDaily> sorted = logs.days().stream().filter(d -> !d.getRecordDate().isBefore(from.minusDays(1)))
                .sorted(Comparator.comparing(KeywordLogDaily::getRecordDate)).toList();
        for (KeywordLogDaily d : sorted) {
            if (d.getRecordDate().isBefore(from)) holders = d.getHolderCount(); // 구간 바로 앞날의 가진 사람 수
            else rows.put(d.getRecordDate(), d);
        }
        List<KeywordDtos.ActivityPoint> out = new ArrayList<>();
        for (LocalDate date = from; date.isBefore(today); date = date.plusDays(1)) {
            KeywordLogDaily d = rows.get(date);
            if (d != null) holders = d.getHolderCount();
            out.add(new KeywordDtos.ActivityPoint(date.atStartOfDay(zone).toInstant(),
                    d == null ? 0 : d.getSearchInc(), d == null ? 0 : d.getAddInc(), holders, false));
        }
        Instant todayStart = today.atStartOfDay(zone).toInstant();
        long search = liveSearch, plus = livePlus;
        for (KeywordLog24h r : logs.hours()) {
            if (r.getRecordedAt() == null || r.getRecordedAt().isBefore(todayStart) || !r.getRecordedAt().isBefore(thisHour)) continue;
            search += r.getSearchInc();
            plus += r.getAddInc();
        }
        out.add(new KeywordDtos.ActivityPoint(todayStart, search, plus, k.getHolderCount(), true));
        return out;
    }
}
