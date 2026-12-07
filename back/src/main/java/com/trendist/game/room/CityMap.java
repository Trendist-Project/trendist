package com.trendist.game.room;

import java.util.ArrayList;
import java.util.List;

/**
 * 트렌드 시티 지도: 구역마다 정해 둔 건물(벽)과 그 사이 통로. 좌표는 모두 활동 영역 절반(half)에 대한 비율이라 영역이 커지고 줄면 함께 바뀐다.
 * <ul>
 *   <li>건물은 축에 맞춘 사각형이다. 원은 건물을 지나갈 수 없고(중심이 건물 밖으로 밀려난다), 감옥 칸도 감옥에 있지 않은 원에게는 벽이다.</li>
 *   <li>통로 폭은 칸 한 변의 8% 이상이다. 벽 충돌에 쓰는 반지름은 {@link #wallRadius}로 자른다: 큰 원은 벽에 조금 겹쳐 지나가고 통로에 끼지 않는다.</li>
 *   <li>건물은 경찰의 시야를 가린다({@link #lineClear}). 감옥 칸은 철창이라 가리지 않는다.</li>
 *   <li>스킬·투사체·보스는 건물을 무시한다(지붕 위로 지나간다).</li>
 * </ul>
 * 클라이언트는 layout 메시지로 같은 목록을 받아 그리고, 내 원의 예측 이동에도 같은 충돌을 쓴다.
 */
final class CityMap {
    /** 건물: 종류(그림·구역 규칙용 코드)와 영역 절반 비율의 사각형 */
    record Block(String kind, double x0, double y0, double x1, double y1) {
        List<Object> wire() { return List.of(kind, r4(x0), r4(y0), r4(x1), r4(y1)); }
    }

    /** 통로의 최소 폭(칸 한 변 비율). 벽 충돌 반지름 상한은 이것의 45%다 */
    static final double MIN_GAP_CELL = 0.08;

    /** 구역 칸 안의 건물(칸 비율 0~1, 왼쪽 위 기준) */
    private static final java.util.Map<String, double[][]> CELL_BLOCKS = java.util.Map.of(
            "residential", grid3(0.08, 0.22, 0.09),
            "bank", new double[][]{{0.14, 0.08, 0.86, 0.26}, {0.14, 0.26, 0.30, 0.60}, {0.70, 0.26, 0.86, 0.60},
                    {0.08, 0.72, 0.28, 0.92}, {0.40, 0.76, 0.60, 0.86}, {0.72, 0.72, 0.92, 0.92}},
            "broadcast", new double[][]{{0.08, 0.08, 0.36, 0.30}, {0.64, 0.70, 0.92, 0.92}, {0.46, 0.46, 0.54, 0.54}, {0.66, 0.08, 0.92, 0.28},
                    {0.08, 0.66, 0.32, 0.92}, {0.72, 0.42, 0.86, 0.56}, {0.16, 0.42, 0.30, 0.54}},
            "police", new double[][]{{0.10, 0.08, 0.90, 0.22}, {0.08, 0.80, 0.30, 0.92}, {0.70, 0.84, 0.92, 0.92}, {0.08, 0.34, 0.20, 0.46}},
            "plaza", new double[][]{{0.10, 0.10, 0.22, 0.22}, {0.78, 0.10, 0.90, 0.22}, {0.10, 0.78, 0.22, 0.90}, {0.78, 0.78, 0.90, 0.90},
                    {0.45, 0.08, 0.55, 0.14}, {0.45, 0.86, 0.55, 0.92}, {0.08, 0.45, 0.14, 0.55}, {0.86, 0.45, 0.92, 0.55}},
            "downtown", downtown(),
            "hospital", new double[][]{{0.08, 0.08, 0.60, 0.26}, {0.08, 0.26, 0.26, 0.56}, {0.72, 0.08, 0.92, 0.30}, {0.72, 0.70, 0.92, 0.92}, {0.08, 0.70, 0.40, 0.92}},
            "market", stalls(),
            "alley", new double[][]{{0.08, 0.08, 0.26, 0.40}, {0.36, 0.08, 0.62, 0.22}, {0.72, 0.08, 0.92, 0.30}, {0.36, 0.32, 0.50, 0.58},
                    {0.60, 0.40, 0.92, 0.50}, {0.08, 0.50, 0.26, 0.70}, {0.60, 0.60, 0.76, 0.92}, {0.84, 0.60, 0.92, 0.92}, {0.08, 0.80, 0.50, 0.92}});

    /** 구역별 건물 종류(그림용). 같은 구역 안에서 다른 것은 순서로 고른다 */
    private static final java.util.Map<String, String[]> KINDS = java.util.Map.of(
            "residential", new String[]{"house"}, "bank", new String[]{"bank", "bank", "bank", "office", "atm", "office"},
            "broadcast", new String[]{"studio", "studio", "mast", "dish", "studio", "dish", "shed"}, "police", new String[]{"station", "garage", "garage", "booth"},
            "plaza", new String[]{"planter", "planter", "planter", "planter", "kiosk"}, "downtown", new String[]{"tower"},
            "hospital", new String[]{"hospital", "hospital", "clinic", "garage", "hospital"},
            "market", new String[]{"stall"}, "alley", new String[]{"block"});

    /** 3×3 같은 크기 건물(시작 비율, 한 변, 사이 간격) */
    private static double[][] grid3(double start, double size, double gap) {
        List<double[]> out = new ArrayList<>();
        for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
            double x = start + i * (size + gap), y = start + j * (size + gap);
            out.add(new double[]{x, y, x + size, y + size});
        }
        return out.toArray(new double[0][]);
    }

    /** 번화가: 3×3 빌딩 중 가운데를 비워 교차로 광장으로 */
    private static double[][] downtown() {
        List<double[]> out = new ArrayList<>();
        for (double[] b : grid3(0.08, 0.20, 0.12)) if (Math.abs(b[0] - 0.40) > 1e-9 || Math.abs(b[1] - 0.40) > 1e-9) out.add(b);
        return out.toArray(new double[0][]);
    }

    private static double[][] stalls() {
        List<double[]> out = new ArrayList<>();
        for (double y : new double[]{0.10, 0.32, 0.54, 0.76}) for (double x : new double[]{0.08, 0.31, 0.54, 0.77}) out.add(new double[]{x, y, x + 0.15, y + 0.10});
        return out.toArray(new double[0][]);
    }

    /**
     * 구역 배치 하나(트렌드 시티는 정해진 시간마다 광장을 뺀 구역을 섞는다): 3×3 구역 표(행 북→남, 열 서→동), 건물(감옥 칸 제외), 감옥 칸 중심(경찰서 칸 가운데, half 비율).
     * 구역마다 건물은 칸 안의 비율로 정해져 있어 칸이 옮겨 가면 건물도 함께 옮겨 간다(통로 규칙은 칸 안에서 지켜지므로 어느 배치든 같다)
     */
    record Layout(List<List<String>> grid, List<Block> blocks, double jailCx, double jailCy) {
        static Layout of(List<List<String>> grid) {
            double cx = -2.0 / 3, cy = 0;
            for (int row = 0; row < 3; row++) for (int col = 0; col < 3; col++)
                if (grid.get(row).get(col).equals("police")) { cx = -1 + (col + 0.5) * 2 / 3; cy = -1 + (row + 0.5) * 2 / 3; }
            return new Layout(List.copyOf(grid.stream().map(List::copyOf).toList()), build(grid), cx, cy);
        }

        /** (x, y)가 속한 구역 코드(칸 = 활동 영역 한 변의 1/3, 영역 밖은 가장자리 칸으로) */
        String at(double x, double y, double half) {
            double cell = 2 * half / 3;
            int col = (int) Room.clamp(Math.floor((x + half) / cell), 0, 2), row = (int) Room.clamp(Math.floor((y + half) / cell), 0, 2);
            return grid.get(row).get(col);
        }

        /** 그 구역 칸의 {열, 행} */
        int[] cellOf(String kind) {
            for (int row = 0; row < 3; row++) for (int col = 0; col < 3; col++) if (grid.get(row).get(col).equals(kind)) return new int[]{col, row};
            throw new IllegalArgumentException(kind);
        }

        List<List<Object>> wire() { return blocks.stream().map(Block::wire).toList(); }
    }

    /** 처음 배치(City.GRID). 섞기 전의 방과 테스트가 쓴다 */
    static final Layout DEFAULT = Layout.of(City.GRID);
    static final List<Block> BLOCKS = DEFAULT.blocks();

    private static List<Block> build(List<List<String>> grid) {
        List<Block> out = new ArrayList<>();
        double cell = 2.0 / 3;
        for (int row = 0; row < 3; row++) for (int col = 0; col < 3; col++) {
            String d = grid.get(row).get(col);
            double[][] bs = CELL_BLOCKS.getOrDefault(d, new double[0][]);
            String[] kinds = KINDS.get(d);
            for (int i = 0; i < bs.length; i++) {
                double[] b = bs[i];
                out.add(new Block(kinds[Math.min(i, kinds.length - 1)], -1 + (col + b[0]) * cell, -1 + (row + b[1]) * cell, -1 + (col + b[2]) * cell, -1 + (row + b[3]) * cell));
            }
        }
        return List.copyOf(out);
    }

    static List<List<Object>> wire() { return DEFAULT.wire(); }

    private static double r4(double v) { return Math.round(v * 10000) / 10000.0; }

    /** 벽 충돌에 쓰는 반지름: 실제 반지름과 통로 폭의 45% 중 작은 것(큰 원도 통로를 지나갈 수 있다) */
    static double wallRadius(double r, double half) {
        return Math.min(r, MIN_GAP_CELL * (2 * half / 3) * 0.45);
    }

    /**
     * 원을 건물 밖으로 민다(jail이면 감옥 칸도 벽). 밀었으면 그 건물 번호(감옥은 -2), 아니면 -1.
     * 중심이 건물 안이면 가장 가까운 면으로, 걸쳐 있으면 가장 가까운 점에서 바깥으로. 벽을 향한 속도는 지운다(예측과 같은 식)
     */
    static int push(Room.Member m, double half, boolean jailWall) { return push(DEFAULT, m, half, jailWall); }

    static int push(Layout L, Room.Member m, double half, boolean jailWall) {
        double r = wallRadius(m.displayRadius, half);
        int hit = -1;
        for (int i = 0; i < L.blocks().size(); i++) {
            Block b = L.blocks().get(i);
            if (pushOut(m, b.x0 * half, b.y0 * half, b.x1 * half, b.y1 * half, r)) hit = i;
        }
        if (jailWall) {
            double jh = City.JAIL_H * half, cx = L.jailCx() * half, cy = L.jailCy() * half;
            if (pushOut(m, cx - jh, cy - jh, cx + jh, cy + jh, r)) hit = -2;
        }
        return hit;
    }

    private static boolean pushOut(Room.Member m, double x0, double y0, double x1, double y1, double r) {
        if (m.x < x0 - r || m.x > x1 + r || m.y < y0 - r || m.y > y1 + r) return false;
        double nx, ny, depth;
        if (m.x >= x0 && m.x <= x1 && m.y >= y0 && m.y <= y1) {
            // 중심이 안: 가장 가까운 면으로 내보낸다
            double l = m.x - x0, rr = x1 - m.x, t = m.y - y0, bt = y1 - m.y, min = Math.min(Math.min(l, rr), Math.min(t, bt));
            if (min == l) { nx = -1; ny = 0; } else if (min == rr) { nx = 1; ny = 0; } else if (min == t) { nx = 0; ny = -1; } else { nx = 0; ny = 1; }
            depth = min + r;
        } else {
            double qx = Room.clamp(m.x, x0, x1), qy = Room.clamp(m.y, y0, y1), dx = m.x - qx, dy = m.y - qy, d = Math.hypot(dx, dy);
            if (d >= r || d <= 1e-9) return false;
            nx = dx / d; ny = dy / d; depth = r - d;
        }
        m.x += nx * depth; m.y += ny * depth;
        double vn = m.vx * nx + m.vy * ny;
        if (vn < 0) { m.vx -= vn * nx; m.vy -= vn * ny; }
        return true;
    }

    /** 점 (x, y)에 반지름 r인 원을 놓을 때 건물·감옥 칸 밖으로 민 자리(스폰 자리 고르기) */
    static double[] free(double x, double y, double r, double half) { return free(DEFAULT, x, y, r, half); }

    static double[] free(Layout L, double x, double y, double r, double half) {
        Room.Member tmp = new Room.Member(0, 0, null);
        tmp.x = x; tmp.y = y;
        for (int k = 0; k < 3; k++) {
            tmp.displayRadius = r;
            if (push(L, tmp, half, true) == -1) break;
        }
        return new double[]{tmp.x, tmp.y};
    }

    /** (x, y)가 건물 안인지(가장자리에서 margin만큼 안쪽까지). 구슬이 건물 속에 생기거나 남지 않게 한다 */
    static boolean inside(double x, double y, double half, double margin) { return inside(DEFAULT, x, y, half, margin); }

    static boolean inside(Layout L, double x, double y, double half, double margin) {
        for (Block b : L.blocks()) {
            if (x > b.x0 * half - margin && x < b.x1 * half + margin && y > b.y0 * half - margin && y < b.y1 * half + margin) return true;
        }
        return false;
    }

    /** (ax, ay)에서 (bx, by)까지 건물에 막히지 않았는지(감옥 칸은 철창이라 보인다) */
    static boolean lineClear(double ax, double ay, double bx, double by, double half) { return lineClear(DEFAULT, ax, ay, bx, by, half); }

    static boolean lineClear(Layout L, double ax, double ay, double bx, double by, double half) {
        for (Block b : L.blocks()) if (segHits(ax, ay, bx, by, b.x0 * half, b.y0 * half, b.x1 * half, b.y1 * half)) return false;
        return true;
    }

    /** 선분이 사각형을 지나는지(슬래브 방식) */
    static boolean segHits(double ax, double ay, double bx, double by, double x0, double y0, double x1, double y1) {
        double t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay;
        double[] p = {-dx, dx, -dy, dy}, q = {ax - x0, x1 - ax, ay - y0, y1 - ay};
        for (int i = 0; i < 4; i++) {
            if (Math.abs(p[i]) < 1e-12) { if (q[i] < 0) return false; continue; }
            double t = q[i] / p[i];
            if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
            else { if (t < t0) return false; if (t < t1) t1 = t; }
        }
        return t0 <= t1;
    }

    /**
     * 막힌 봇이 돌아갈 지점: 부딪힌 건물의 네 모서리(반지름 + 여유만큼 바깥) 중 봇 → 모서리 → 목표 길이가 가장 짧고 봇에서 바로 보이는 곳.
     * 보이는 모서리가 없으면 가장 가까운 모서리
     */
    static double[] detour(Layout L, int idx, double x, double y, double tx, double ty, double r, double half) {
        double x0, y0, x1, y1;
        if (idx == -2) {
            double jh = City.JAIL_H * half, cx = L.jailCx() * half, cy = L.jailCy() * half;
            x0 = cx - jh; y0 = cy - jh; x1 = cx + jh; y1 = cy + jh;
        } else {
            if (idx >= L.blocks().size()) return null; // 배치가 바뀌어 없는 건물
            Block b = L.blocks().get(idx);
            x0 = b.x0 * half; y0 = b.y0 * half; x1 = b.x1 * half; y1 = b.y1 * half;
        }
        double m = r + 40;
        double[][] cs = {{x0 - m, y0 - m}, {x1 + m, y0 - m}, {x0 - m, y1 + m}, {x1 + m, y1 + m}};
        double[] best = null, near = null;
        double bestD = Double.MAX_VALUE, nearD = Double.MAX_VALUE;
        for (double[] c : cs) {
            double d0 = Math.hypot(c[0] - x, c[1] - y);
            if (d0 < nearD) { nearD = d0; near = c; }
            if (!lineClear(L, x, y, c[0], c[1], half)) continue;
            double d = d0 + Math.hypot(tx - c[0], ty - c[1]);
            if (d < bestD) { bestD = d; best = c; }
        }
        return best != null ? best : near;
    }
}
