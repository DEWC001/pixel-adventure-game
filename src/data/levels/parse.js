// 关卡解析：ASCII 行 → 瓦片地图 + 实体坐标（像素）
import { createTilemap, T } from '../../engine/tilemap.js';
import { TILE } from '../../core/constants.js';
import { LEGEND, ENEMY_CHARS } from './builder.js';

const ENEMY_BY_CHAR = Object.fromEntries(Object.entries(ENEMY_CHARS).map(([k, v]) => [v, k]));

export function parseLevel(def) {
    const map = createTilemap(def.cols, def.height);
    const out = {
        def,
        map,
        spawn: { x: TILE * 2, y: 0 },
        checkpoints: [],
        goal: def.goal ? { x: def.goal.tx * TILE, y: (def.goal.ty + 1) * TILE, tx: def.goal.tx, ty: def.goal.ty } : null,
        coins: [],
        crystals: [],
        potions: [],
        enemies: [],
        signs: def.signs || [],
        movers: (def.movers || []).map(m => ({
            x: m.x * TILE,
            y: m.y * TILE,
            w: m.w * TILE,
            h: 6,
            originX: m.x * TILE,
            originY: m.y * TILE,
            ax: m.ax * TILE,
            ay: m.ay * TILE,
            period: m.period,
            dx: 0,
            dy: 0,
            t: 0,
            px: m.x * TILE,
            py: m.y * TILE
        })),
        boss: def.boss ? { ...def.boss, arenaLeftPx: def.boss.arenaLeft * TILE, arenaRightPx: def.boss.arenaRight * TILE } : null
    };
    const eliteSet = new Set(def.elites || []);

    for (let ty = 0; ty < def.height; ty++) {
        const row = def.rows[ty];
        for (let tx = 0; tx < def.cols; tx++) {
            const ch = row[tx];
            if (LEGEND[ch] !== undefined) {
                map.data[ty * def.cols + tx] = LEGEND[ch];
                continue;
            }
            const cx = tx * TILE + TILE / 2;
            const foot = (ty + 1) * TILE;
            switch (ch) {
                case 'P': out.spawn = { x: cx - 5, y: foot - 24, tx, ty }; break;
                case 'C': out.checkpoints.push({ x: cx, y: foot, tx, ty }); break;
                case 'o': out.coins.push({ x: cx - 4, y: ty * TILE + 4 }); break;
                case '*': out.crystals.push({ x: cx - 5, y: ty * TILE + 1 }); break;
                case 'p': out.potions.push({ x: cx - 4, y: ty * TILE + 3 }); break;
                default: {
                    const type = ENEMY_BY_CHAR[ch];
                    if (type) out.enemies.push({ type, x: cx, y: foot, elite: eliteSet.has(`${tx},${ty}`) });
                }
            }
        }
    }
    return out;
}
