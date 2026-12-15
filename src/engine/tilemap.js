import { TILE } from '../core/constants.js';

// 瓦片类型
export const T = {
    EMPTY: 0,
    SOLID: 1,
    ONEWAY: 2, // 单向平台：只能从上方站上去
    SPIKE: 3, // 尖刺：碰到受伤并回到安全点
    SPRING: 4, // 弹簧：落上去弹起
    BREAK: 5 // 易碎墙：攻击或冲刺可打碎
};

export function createTilemap(cols, rows, fill = T.EMPTY) {
    return {
        cols,
        rows,
        data: new Uint8Array(cols * rows).fill(fill)
    };
}

/** 关卡外：左右视为墙，顶部开放，底部是深渊 */
export function getTile(map, tx, ty) {
    if (ty >= map.rows) return T.EMPTY;
    if (tx < 0 || tx >= map.cols) return T.SOLID;
    if (ty < 0) return T.EMPTY;
    return map.data[ty * map.cols + tx];
}

export function setTile(map, tx, ty, value) {
    if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return false;
    map.data[ty * map.cols + tx] = value;
    return true;
}

export function isSolidTile(value) {
    return value === T.SOLID || value === T.BREAK || value === T.SPRING;
}

/** 通用阻挡（侧向移动与顶头）：只算实心类；单向平台只在下落着地的分支里单独处理 */
export function isBlockingFor(value) {
    return isSolidTile(value);
}

/** 单向平台是否接住这次下落：从上方落下且没有在下跳 */
export function onewayCatches(value, body, prevBottom, tileTop) {
    return value === T.ONEWAY && body.dropTimer <= 0 && prevBottom <= tileTop + 0.01;
}

/** 尖刺的伤害判定框：瓦片下半部分，留出边缘容错 */
export function spikeRect(tx, ty) {
    return { x: tx * TILE + 3, y: ty * TILE + 8, w: TILE - 6, h: TILE - 8 };
}

/** 自动拼接掩码：1=上 2=下 4=左 8=右 为实心 */
export function solidMask(map, tx, ty) {
    let mask = 0;
    if (isSolidTile(getTile(map, tx, ty - 1))) mask |= 1;
    if (isSolidTile(getTile(map, tx, ty + 1))) mask |= 2;
    if (isSolidTile(getTile(map, tx - 1, ty))) mask |= 4;
    if (isSolidTile(getTile(map, tx + 1, ty))) mask |= 8;
    return mask;
}

/** 某一列瓦片在纵向 [y, y+h) 范围内是否有阻挡 */
export function columnBlocked(map, tx, y, h, body) {
    const ty0 = Math.floor(y / TILE);
    const ty1 = Math.floor((y + h - 0.001) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
        if (isBlockingFor(getTile(map, tx, ty))) return true;
    }
    return false;
}

/** 矩形是否与某类瓦片重叠（可选每格的子矩形函数） */
export function rectOverlapsTile(map, rect, type, subRect = null) {
    const tx0 = Math.floor(rect.x / TILE);
    const tx1 = Math.floor((rect.x + rect.w - 0.001) / TILE);
    const ty0 = Math.floor(rect.y / TILE);
    const ty1 = Math.floor((rect.y + rect.h - 0.001) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            if (getTile(map, tx, ty) !== type) continue;
            const r = subRect ? subRect(tx, ty) : { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE };
            if (rect.x < r.x + r.w && rect.x + rect.w > r.x && rect.y < r.y + r.h && rect.y + rect.h > r.y) return true;
        }
    }
    return false;
}

/** 矩形范围内所有指定类型瓦片的坐标 */
export function tilesInRect(map, rect, type) {
    const out = [];
    const tx0 = Math.floor(rect.x / TILE);
    const tx1 = Math.floor((rect.x + rect.w - 0.001) / TILE);
    const ty0 = Math.floor(rect.y / TILE);
    const ty1 = Math.floor((rect.y + rect.h - 0.001) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            if (getTile(map, tx, ty) === type) out.push({ tx, ty });
        }
    }
    return out;
}
