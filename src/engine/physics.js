import { TILE } from '../core/constants.js';
import { getTile, isBlockingFor, onewayCatches, T } from './tilemap.js';

/**
 * 刚体：x/y 为碰撞盒左上角，px/py 为上一帧位置（渲染插值用）
 */
export function createBody(x, y, w, h) {
    return {
        x, y, w, h,
        vx: 0,
        vy: 0,
        px: x,
        py: y,
        onGround: false,
        wasOnGround: false,
        landed: false,
        leftGround: false,
        hitWall: 0, // 本帧撞墙方向：1 右 -1 左 0 无
        hitCeil: false,
        groundMover: null,
        groundTile: 0,
        dropTimer: 0 // >0 时可穿过单向平台
    };
}

export function syncPrev(body) {
    body.px = body.x;
    body.py = body.y;
}

/**
 * 按速度移动物体并与瓦片 / 移动平台碰撞。
 * 分轴处理：先水平后垂直；速度大于半格时细分为子步，防止穿透。
 * @param {object} body
 * @param {object} map 瓦片地图
 * @param {Array<{x:number,y:number,w:number,h:number,dx:number,dy:number}>} movers 移动平台（单向）
 */
export function moveBody(body, map, movers = []) {
    body.px = body.x;
    body.py = body.y;
    body.wasOnGround = body.onGround;
    body.landed = false;
    body.leftGround = false;
    body.hitWall = 0;
    body.hitCeil = false;
    if (body.dropTimer > 0) body.dropTimer--;

    // 站在移动平台上时被平台带着走
    // startBottom 必须是"跟随平台移动之前"的脚底位置：
    // 这样对正在下降的平台（dy > 0），骑乘者 startBottom 恰好等于平台上一帧顶面，
    // 落脚判定不会被这段 dy 顶掉；对新落下的人则等于本帧起始时的脚底。
    const startBottom = body.py + body.h;
    const mover = body.groundMover;
    if (mover) {
        body.x += mover.dx || 0;
        body.y += mover.dy || 0;
    }

    const speed = Math.max(Math.abs(body.vx), Math.abs(body.vy));
    const steps = Math.max(1, Math.ceil(speed / 8));
    const sx = body.vx / steps;
    const sy = body.vy / steps;
    let onGround = false;
    let groundMover = null;
    let groundTile = 0;

    for (let i = 0; i < steps; i++) {
        // ---------- 水平 ----------
        if (sx !== 0) {
            body.x += sx;
            if (sx > 0) {
                const tx = Math.floor((body.x + body.w) / TILE);
                if (columnBlocked(map, tx, body.y, body.h, body)) {
                    body.x = tx * TILE - body.w - 0.001;
                    body.vx = 0;
                    body.hitWall = 1;
                }
            } else {
                const tx = Math.floor(body.x / TILE);
                if (columnBlocked(map, tx, body.y, body.h, body)) {
                    body.x = (tx + 1) * TILE + 0.001;
                    body.vx = 0;
                    body.hitWall = -1;
                }
            }
        }

        // ---------- 垂直 ----------
        const prevBottom = body.y + body.h;
        if (sy !== 0) body.y += sy;

        if (body.vy >= 0) {
            const nextBottom = body.y + body.h;
            const ty = Math.floor(nextBottom / TILE);
            const tx0 = Math.floor(body.x / TILE);
            const tx1 = Math.floor((body.x + body.w - 0.001) / TILE);
            let landedY = null;

            for (let tx = tx0; tx <= tx1; tx++) {
                const value = getTile(map, tx, ty);
                // 实心类永远接住；单向平台只在上一帧仍位于平台上方（或正在下跳）时接住
                if (!isBlockingFor(value) && !onewayCatches(value, body, prevBottom, ty * TILE)) continue;
                if (landedY === null || ty * TILE < landedY) {
                    landedY = ty * TILE;
                    groundTile = value;
                }
            }

            if (landedY !== null) {
                body.y = landedY - body.h;
                body.vy = 0;
                onGround = true;
            } else if (movers.length > 0) {
                // 移动平台：同样只能从上方落上去。
                // 判定用本帧起始脚底 startBottom 对平台上一帧顶面 oldTop，
                // 而不是子步里的 prevBottom（骑乘时它已经被平台位移带走了）。
                for (const m of movers) {
                    if (body.x + body.w <= m.x + 0.01 || body.x >= m.x + m.w - 0.01) continue;
                    const top = m.y;
                    const oldTop = top - (m.dy || 0);
                    if (startBottom <= oldTop + 0.01 && nextBottom >= top) {
                        body.y = top - body.h;
                        body.vy = 0;
                        onGround = true;
                        groundMover = m;
                        groundTile = T.ONEWAY;
                    }
                }
            }
        } else {
            const ty = Math.floor(body.y / TILE);
            if (rowBlocked(map, ty, body.x, body.w, body)) {
                body.y = (ty + 1) * TILE + 0.001;
                body.vy = 0;
                body.hitCeil = true;
            }
        }
    }

    body.onGround = onGround;
    body.groundMover = groundMover;
    body.groundTile = groundTile;
    body.landed = onGround && !body.wasOnGround;
    body.leftGround = !onGround && body.wasOnGround;
}

function columnBlocked(map, tx, y, h, body) {
    const ty0 = Math.floor(y / TILE);
    const ty1 = Math.floor((y + h - 0.001) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
        if (isBlockingFor(getTile(map, tx, ty))) return true;
    }
    return false;
}

/** 某一行瓦片在横向 [x, x+w) 范围内是否有阻挡 */
function rowBlocked(map, ty, x, w, body) {
    const tx0 = Math.floor(x / TILE);
    const tx1 = Math.floor((x + w - 0.001) / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
        if (isBlockingFor(getTile(map, tx, ty))) return true;
    }
    return false;
}

/** 矩形是否嵌在实心瓦片里（出生点校验等） */
export function rectInSolid(map, rect) {
    const tx0 = Math.floor(rect.x / TILE);
    const tx1 = Math.floor((rect.x + rect.w - 0.001) / TILE);
    const ty0 = Math.floor(rect.y / TILE);
    const ty1 = Math.floor((rect.y + rect.h - 0.001) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            const v = getTile(map, tx, ty);
            if (v === T.SOLID || v === T.BREAK) return true;
        }
    }
    return false;
}

/** 更新移动平台位置，并记录本帧位移 dx/dy 供载具携带 */
export function updateMover(mover) {
    mover.px = mover.x;
    mover.py = mover.y;
    mover.t = (mover.t || 0) + 1;
    const phase = Math.sin((mover.t / mover.period) * Math.PI * 2);
    const nx = mover.originX + mover.ax * phase;
    const ny = mover.originY + mover.ay * phase;
    mover.dx = nx - mover.x;
    mover.dy = ny - mover.y;
    mover.x = nx;
    mover.y = ny;
}
