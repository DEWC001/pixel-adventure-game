import { rectsOverlap } from '../core/math.js';

/**
 * 攻击判定盒：以攻击者中心为原点，x 向前为正、y 向下为正。
 * facing 为 -1 时水平镜像。
 */
export function makeHitbox(cx, cy, facing, box) {
    const x0 = facing > 0 ? cx + box.x : cx - box.x - box.w;
    return { x: x0, y: cy + box.y, w: box.w, h: box.h };
}

export function hurtboxOf(body) {
    return { x: body.x, y: body.y, w: body.w, h: body.h };
}

/** 同一次攻击对同一目标只命中一次 */
export function registerHit(tracker, targetId, hitbox, hurtbox) {
    if (tracker.has(targetId)) return false;
    if (!rectsOverlap(hitbox, hurtbox)) return false;
    tracker.add(targetId);
    return true;
}

/** 两个矩形重叠区域的中心，用作打击火花的位置 */
export function contactPoint(hitbox, hurtbox) {
    const x0 = Math.max(hitbox.x, hurtbox.x);
    const x1 = Math.min(hitbox.x + hitbox.w, hurtbox.x + hurtbox.w);
    const y0 = Math.max(hitbox.y, hurtbox.y);
    const y1 = Math.min(hitbox.y + hitbox.h, hurtbox.y + hurtbox.h);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
