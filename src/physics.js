// 平台物理：单向平台
// 角色从上方落下时会被平台接住；从下方向上跳时可以穿过平台。

import { clamp, rectsOverlapX } from './utils.js';

/**
 * 按当前速度移动实体并处理与平台的下落碰撞。
 *
 * @param {{x:number,y:number,width:number,height:number,velocityX:number,velocityY:number}} entity
 * @param {Array<{x:number,y:number,width:number,height:number}>} platforms
 * @param {{gravity?:number, worldWidth?:number}} options
 * @returns {boolean} 本帧是否落在平台上
 */
export function moveEntityWithPlatforms(entity, platforms, options = {}) {
    const { gravity = 0.8, worldWidth = Infinity } = options;

    entity.velocityX = entity.velocityX || 0;
    entity.velocityY = entity.velocityY || 0;

    // 水平移动与边界限制
    entity.x += entity.velocityX;
    if (Number.isFinite(worldWidth)) {
        entity.x = clamp(entity.x, 0, Math.max(0, worldWidth - entity.width));
    }

    // 竖直移动
    const previousBottom = entity.y + entity.height;
    entity.velocityY += gravity;
    entity.y += entity.velocityY;

    // 只在下落时检测平台顶部，并且要求上一帧还在平台上方，
    // 防止从平台侧面或下方被“吸”到平台上。
    let landingY = null;
    if (entity.velocityY >= 0) {
        const nextBottom = entity.y + entity.height;
        for (const platform of platforms) {
            if (!rectsOverlapX(entity, platform)) continue;
            if (previousBottom <= platform.y + 0.5 && nextBottom >= platform.y) {
                if (landingY === null || platform.y < landingY) {
                    landingY = platform.y;
                }
            }
        }
    }

    if (landingY !== null) {
        entity.y = landingY - entity.height;
        entity.velocityY = 0;
        return true;
    }

    return false;
}
