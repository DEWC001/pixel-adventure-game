// 关卡构建器：用代码搭关卡，产出 ASCII 行 + 实体元数据；校验器保证结构正确
import { T } from '../../engine/tilemap.js';

export const LEGEND = {
    '#': T.SOLID,
    '=': T.ONEWAY,
    '^': T.SPIKE,
    'S': T.SPRING,
    'B': T.BREAK
};

export const ENEMY_CHARS = { slime: '1', bat: '2', skeleton: '3', thrower: '4', plant: '5', charger: '6' };
const ENEMY_BY_CHAR = Object.fromEntries(Object.entries(ENEMY_CHARS).map(([k, v]) => [v, k]));

export function createLevelBuilder({ id, name, chapter, theme, cols, height, seed = 1, music = null }) {
    const grid = Array.from({ length: height }, () => Array(cols).fill('.'));
    const meta = { id, name, chapter, theme, cols, height, seed, music, movers: [], signs: [], elites: [], boss: null, goal: null };

    function set(x, y, ch) {
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= cols || y >= height) {
            throw new Error(`${id}: 坐标越界 (${x}, ${y})`);
        }
        grid[y][x] = ch;
    }

    const builder = {
        meta,
        grid,
        set,
        fill(x, y, w, h, ch) {
            for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, ch);
        },
        /** 从 top 行一直填到底 */
        floor(x, w, top) {
            builder.fill(x, top, w, height - top, '#');
        },
        block(x, y, w, h) {
            builder.fill(x, y, w, h, '#');
        },
        oneway(x, y, w) {
            builder.fill(x, y, w, 1, '=');
        },
        spikes(x, y, w) {
            builder.fill(x, y, w, 1, '^');
        },
        spring(x, y) {
            set(x, y, 'S');
        },
        breakable(x, y, w = 1, h = 1) {
            builder.fill(x, y, w, h, 'B');
        },
        spawn(x, y) {
            set(x, y, 'P');
        },
        checkpoint(x, y) {
            set(x, y, 'C');
        },
        goal(x, y) {
            meta.goal = { tx: x, ty: y };
            set(x, y, 'G');
        },
        coin(x, y) {
            set(x, y, 'o');
        },
        coinRow(x, y, n, step = 1) {
            for (let i = 0; i < n; i++) set(x + i * step, y, 'o');
        },
        coinArc(x, y, n) {
            for (let i = 0; i < n; i++) {
                const dy = -Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2);
                set(x + i, y + dy, 'o');
            }
        },
        crystal(x, y) {
            set(x, y, '*');
        },
        potion(x, y) {
            set(x, y, 'p');
        },
        enemy(type, x, y, options = {}) {
            if (!ENEMY_CHARS[type]) throw new Error(`${id}: 未知敌人 ${type}`);
            set(x, y, ENEMY_CHARS[type]);
            if (options.elite) meta.elites.push(`${x},${y}`);
        },
        sign(x, y, text) {
            set(x, y, '?');
            meta.signs.push({ tx: x, ty: y, text });
        },
        /** 移动平台：原点 (x,y) 格，宽 w 格，振幅 ax/ay 格，period 帧一个来回 */
        mover(x, y, w, ax, ay, period = 240) {
            meta.movers.push({ x, y, w, ax, ay, period });
        },
        /** Boss 关：type、站位格 (tx, ty=地面顶行)、竞技场左右边界（格） */
        boss(type, tx, ty, arenaLeft, arenaRight) {
            meta.boss = { type, tx, ty, arenaLeft, arenaRight };
        },
        build() {
            return { ...meta, rows: grid.map(row => row.join('')) };
        }
    };
    return builder;
}

/**
 * 校验关卡结构，返回错误列表（空数组表示通过）
 */
export function validateLevel(def, levels = null) {
    const errors = [];
    if (!def.id) errors.push('缺少 id');
    if (!Array.isArray(def.rows) || def.rows.length !== def.height) errors.push(`行数 ${def.rows?.length} 与 height ${def.height} 不一致`);
    def.rows?.forEach((row, i) => {
        if (row.length !== def.cols) errors.push(`第 ${i} 行长度 ${row.length} 与 cols ${def.cols} 不一致`);
    });
    if (errors.length) return errors;

    let spawn = null;
    const crystals = [];
    const solids = (tx, ty) => {
        const ch = def.rows[ty]?.[tx];
        return ch === '#' || ch === 'B' || ch === 'S';
    };
    for (let y = 0; y < def.height; y++) {
        for (let x = 0; x < def.cols; x++) {
            const ch = def.rows[y][x];
            if (ch === 'P') {
                if (spawn) errors.push(`出生点多于一个 (${x},${y})`);
                spawn = { x, y };
            } else if (ch === '*') crystals.push({ x, y });
            else if (ENEMY_BY_CHAR[ch]) {
                if (y + 1 >= def.height || (!solids(x, y + 1) && def.rows[y + 1][x] !== '=' && ch !== '2')) {
                    errors.push(`敌人 ${ENEMY_BY_CHAR[ch]} (${x},${y}) 脚下没有地面`);
                }
                if (solids(x, y)) errors.push(`敌人 ${ENEMY_BY_CHAR[ch]} (${x},${y}) 嵌在实心块里`);
            } else if (ch === 'C' || ch === 'o' || ch === 'p' || ch === '?' || ch === 'G') {
                if (solids(x, y)) errors.push(`${ch} (${x},${y}) 嵌在实心块里`);
            }
        }
    }
    if (!spawn) errors.push('缺少出生点 P');
    else {
        if (solids(spawn.x, spawn.y)) errors.push('出生点嵌在实心块里');
        else if (spawn.y + 1 < def.height && !solids(spawn.x, spawn.y + 1) && def.rows[spawn.y + 1][spawn.x] !== '=') errors.push('出生点脚下没有地面');
    }
    if (!def.boss && !def.goal) errors.push('既没有终点 G 也没有 Boss');
    if (def.boss) {
        if (def.boss.arenaRight <= def.boss.arenaLeft) errors.push('Boss 竞技场右边界必须大于左边界');
        if (def.boss.arenaRight > def.cols) errors.push('Boss 竞技场超出关卡右边界');
    }
    if (def.boss) {
        if (crystals.length !== 0) errors.push('Boss 关不应放水晶');
    } else if (crystals.length !== 3) errors.push(`水晶数量应为 3，实际 ${crystals.length}`);
    for (const m of def.movers) {
        if (m.x < 0 || m.x + m.w > def.cols || m.y < 0 || m.y >= def.height) errors.push(`移动平台 (${m.x},${m.y}) 越界`);
    }
    if (levels) {
        const ids = new Set();
        for (const level of levels) {
            if (ids.has(level.id)) errors.push(`关卡 id 重复: ${level.id}`);
            ids.add(level.id);
        }
    }
    return errors;
}
