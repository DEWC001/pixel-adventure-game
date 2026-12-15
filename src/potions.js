// 药水系统模块

import { moveEntityWithPlatforms } from './physics.js';
import { rectsOverlap } from './utils.js';

// 药水列表
let potions = [];

// 商城恢复药水价格（与 UI 共用）
const POTION_PRICE = 100;

const POTION_LIFETIME = 1800; // 30 秒（60 帧/秒）
const POTION_HEALING = 3;

/**
 * 生成恢复药水
 * @param {number} x - 药水x坐标
 * @param {number} y - 药水y坐标
 */
export function generateHealingPotion(x, y) {
    const potion = {
        x: x,
        y: y,
        width: 32,
        height: 32,
        type: 'healing',
        healingAmount: POTION_HEALING,
        velocityX: 0,
        velocityY: 0,
        onGround: false,
        life: POTION_LIFETIME,
        maxLife: POTION_LIFETIME
    };
    potions.push(potion);
    return potion;
}

/**
 * 更新药水：下落到平台并停留，过期后消失。
 */
export function updatePotions(platforms = [], config = null) {
    const gravity = config?.gravity ?? 0.8;
    const worldWidth = config?.gameWorldWidth ?? Infinity;
    const worldHeight = config?.gameWorldHeight ?? Infinity;

    for (let i = potions.length - 1; i >= 0; i--) {
        const potion = potions[i];
        potion.life--;

        if (potion.life <= 0) {
            potions.splice(i, 1);
            continue;
        }

        potion.onGround = moveEntityWithPlatforms(potion, platforms, { gravity, worldWidth });

        if (potion.y > worldHeight + 100) {
            potions.splice(i, 1);
        }
    }
}

/**
 * 绘制药水
 * @param {CanvasRenderingContext2D} ctx - 画布上下文
 * @param {Object} camera - 相机对象
 * @param {Object} assets - 素材对象
 */
export function drawPotions(ctx, camera, assets) {
    for (const potion of potions) {
        // 快过期时闪烁提醒
        if (potion.life < 300 && Math.floor(potion.life / 8) % 2 === 0) {
            continue;
        }

        const bob = Math.sin(potion.life * 0.12) * 2;
        if (assets.loaded && assets.healingPotion) {
            ctx.drawImage(
                assets.healingPotion,
                potion.x - camera.x,
                potion.y - camera.y + bob,
                potion.width,
                potion.height
            );
        } else {
            // 默认药水绘制
            ctx.fillStyle = '#00FF00';
            ctx.fillRect(potion.x - camera.x, potion.y - camera.y + bob, potion.width, potion.height);
        }
    }
}

/**
 * 检测药水碰撞
 * @param {Object} player - 玩家对象
 * @returns {Object|null} - 碰撞到的药水对象，没有碰撞则返回null
 */
export function checkPotionCollision(player) {
    for (let i = potions.length - 1; i >= 0; i--) {
        const potion = potions[i];
        if (rectsOverlap(player, potion)) {
            // 移除药水
            return potions.splice(i, 1)[0];
        }
    }
    return null;
}

/**
 * 清空药水
 */
export function clearPotions() {
    potions = [];
}

export { potions, POTION_PRICE, POTION_HEALING };
