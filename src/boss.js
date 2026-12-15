// Boss / 敌人模块

import { drawBossEntity } from './animations.js';
import { moveEntityWithPlatforms } from './physics.js';
import { clamp, randomInt, rectsOverlap } from './utils.js';

// 敌人类型定义
const BOSS_TYPES = {
    boss1: {
        name: '赤焰守卫',
        health: 5,
        speed: 2,
        jumpPower: 12,
        jumpIntervalMin: 100,
        jumpIntervalMax: 180,
        contactDamage: 2,
        coinReward: 30,
        potionDropChance: 0.5
    },
    boss2: {
        name: '暗影巨像',
        health: 7,
        speed: 1.2,
        jumpPower: 10,
        jumpIntervalMin: 140,
        jumpIntervalMax: 220,
        contactDamage: 2,
        coinReward: 50,
        potionDropChance: 0.75
    }
};

let bosses = []; // boss1
let boss2s = []; // boss2

const DEATH_ANIMATION_FRAMES = 60;

/**
 * 在指定平台上创建 Boss。
 * @param {'boss1'|'boss2'} kind
 * @param {{x:number,y:number,width:number,height:number}} platform
 * @param {number} x 期望出生横坐标
 * @param {object} config
 * @returns {object|null}
 */
function createBoss(kind, platform, x, config) {
    const def = BOSS_TYPES[kind];
    if (!def || !platform) return null;

    const width = 80;
    const height = 80;
    const minX = platform.x + 6;
    const maxX = Math.max(minX, platform.x + platform.width - width - 6);

    const boss = {
        kind,
        name: def.name,
        x: clamp(x, minX, maxX),
        y: platform.y - height,
        width,
        height,
        velocityX: 0,
        velocityY: 0,
        onGround: true,
        direction: 1,
        facingLeft: false,
        moveTimer: 0,
        moveInterval: randomInt(80, 160),
        jumpTimer: 0,
        jumpInterval: randomInt(def.jumpIntervalMin, def.jumpIntervalMax),
        health: def.health,
        maxHealth: def.health,
        isDying: false,
        deathTimer: 0,
        hitFlash: 0,
        age: 0,
        homePlatform: platform
    };

    if (kind === 'boss2') {
        boss2s.push(boss);
    } else {
        bosses.push(boss);
    }

    return boss;
}

function updateBossList(list, platforms, config, player) {
    for (let i = list.length - 1; i >= 0; i--) {
        const boss = list[i];

        // 死亡动画
        if (boss.isDying) {
            boss.deathTimer++;
            if (boss.deathTimer >= DEATH_ANIMATION_FRAMES) {
                list.splice(i, 1);
            }
            continue;
        }

        boss.age++;
        if (boss.hitFlash > 0) boss.hitFlash--;

        // 玩家已经远远爬到上方，回收落在下方的敌人，给新敌人腾出名额
        if (boss.y > player.y + 900 || boss.y > config.gameWorldHeight + 200 || !boss.homePlatform) {
            list.splice(i, 1);
            continue;
        }

        const def = BOSS_TYPES[boss.kind];
        const platform = boss.homePlatform;
        const minX = platform.x + 6;
        const maxX = Math.max(minX, platform.x + platform.width - boss.width - 6);

        // 玩家站在同一块平台上时，Boss 会转身追向玩家
        const playerOnSamePlatform =
            Math.abs((player.y + player.height) - platform.y) < 12 &&
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width;

        if (playerOnSamePlatform) {
            const dx = (player.x + player.width / 2) - (boss.x + boss.width / 2);
            if (Math.abs(dx) > 8) {
                boss.direction = dx > 0 ? 1 : -1;
            }
            boss.facingLeft = boss.direction < 0;
        } else {
            boss.moveTimer++;
            if (boss.moveTimer >= boss.moveInterval) {
                boss.direction *= -1;
                boss.moveTimer = 0;
                boss.moveInterval = randomInt(80, 160);
            }
            boss.facingLeft = boss.direction < 0;
        }

        // 始终限制在出生平台范围内，不会自己走下平台摔死
        if (boss.x <= minX) {
            boss.x = minX;
            boss.direction = 1;
        } else if (boss.x >= maxX) {
            boss.x = maxX;
            boss.direction = -1;
        }

        boss.velocityX = boss.direction * def.speed;

        // 周期性跳跃
        if (boss.onGround) {
            boss.jumpTimer++;
            if (boss.jumpTimer >= boss.jumpInterval) {
                boss.velocityY = -def.jumpPower;
                boss.onGround = false;
                boss.jumpTimer = 0;
                boss.jumpInterval = randomInt(def.jumpIntervalMin, def.jumpIntervalMax);
            }
        }

        boss.onGround = moveEntityWithPlatforms(boss, platforms, {
            gravity: config.gravity,
            worldWidth: config.gameWorldWidth
        });

        // 物理移动后再次兜底限制在平台内
        if (boss.x < minX) {
            boss.x = minX;
            boss.direction = 1;
            boss.velocityX = 0;
        } else if (boss.x > maxX) {
            boss.x = maxX;
            boss.direction = -1;
            boss.velocityX = 0;
        }
    }
}

function updateBosses(platforms, config, player) {
    updateBossList(bosses, platforms, config, player);
    updateBossList(boss2s, platforms, config, player);
}

function drawBoss(ctx, camera, assets) {
    for (const boss of bosses) {
        drawBossEntity(ctx, boss, camera, assets);
    }
    for (const boss2 of boss2s) {
        drawBossEntity(ctx, boss2, camera, assets);
    }
}

/**
 * 检测玩家与存活 Boss 的碰撞。
 * @returns {object|null} 碰撞到的 Boss
 */
function checkBossCollision(player) {
    const all = bosses.concat(boss2s);
    for (const boss of all) {
        if (boss.isDying) continue;
        if (rectsOverlap(player, boss)) {
            return boss;
        }
    }
    return null;
}

function getAllBosses() {
    return bosses.concat(boss2s);
}

function countAliveBosses() {
    let count = 0;
    for (const boss of bosses) {
        if (!boss.isDying) count++;
    }
    for (const boss of boss2s) {
        if (!boss.isDying) count++;
    }
    return count;
}

function clearBoss() {
    bosses = [];
    boss2s = [];
}

export {
    BOSS_TYPES,
    bosses,
    boss2s,
    createBoss,
    updateBosses,
    drawBoss,
    checkBossCollision,
    getAllBosses,
    countAliveBosses,
    clearBoss
};
