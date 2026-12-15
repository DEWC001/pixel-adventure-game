// 炸弹生成模块

// 导入绘制函数
import { drawBomb } from './drawables.js';
import { clamp, rectsOverlap } from './utils.js';

// 炸弹数组
let bombs = [];

// 最大同时存在的炸弹数量
const MAX_BOMBS = 4;

/**
 * 在当前视口上方生成一个炸弹。
 * 生成位置围绕玩家，避免把炸弹浪费在玩家永远看不到的世界另一头。
 *
 * @param {number} worldWidth 游戏世界宽度
 * @param {number} nearX 炸弹落点参考位置（通常是玩家横坐标）
 * @param {number} spawnY 炸弹出生高度（通常是相机顶部上方）
 * @returns {boolean} 是否成功生成
 */
function generateFallingBomb(worldWidth, nearX = worldWidth / 2, spawnY = -32) {
    if (bombs.length >= MAX_BOMBS) return false;

    const spread = 320;
    const rawX = nearX + (Math.random() * 2 - 1) * spread - 16;
    const bombX = clamp(rawX, 0, Math.max(0, worldWidth - 32));

    bombs.push({
        x: bombX,
        y: spawnY,
        width: 32,
        height: 32,
        velocityY: 4.5
    });
    return true;
}

// 更新炸弹，cullY 以下的炸弹会被回收（由游戏按当前视口传入）
function updateBombs(cullY = Infinity) {
    for (let i = bombs.length - 1; i >= 0; i--) {
        const bomb = bombs[i];
        bomb.y += bomb.velocityY;

        if (bomb.y > cullY) {
            bombs.splice(i, 1);
        }
    }
}

// 绘制炸弹
function drawBombs(ctx, camera, assets) {
    for (const bomb of bombs) {
        if (assets.loaded && assets.bomb) {
            ctx.drawImage(assets.bomb, bomb.x - camera.x, bomb.y - camera.y, bomb.width, bomb.height);
        } else {
            // 默认炸弹
            drawBomb(ctx, bomb.x - camera.x, bomb.y - camera.y, bomb.width);
        }
    }
}

/**
 * 检测炸弹碰撞；命中后移除该炸弹（相当于引爆）。
 * @returns {object|null} 命中的炸弹，没有命中返回 null
 */
function checkBombCollision(player) {
    for (let i = bombs.length - 1; i >= 0; i--) {
        if (rectsOverlap(player, bombs[i])) {
            return bombs.splice(i, 1)[0];
        }
    }
    return null;
}

// 清空炸弹
function clearBombs() {
    bombs = [];
}

export { bombs, generateFallingBomb, updateBombs, drawBombs, checkBombCollision, clearBombs };
