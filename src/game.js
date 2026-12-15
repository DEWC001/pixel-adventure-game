// 导入素材加载模块
import { assets, loadAssets } from './assets.js';

// 导入炸弹模块
import { bombs, generateFallingBomb, updateBombs, drawBombs, checkBombCollision, clearBombs } from './bombs.js';

// 导入Boss模块
import {
    BOSS_TYPES,
    createBoss,
    updateBosses,
    drawBoss,
    checkBossCollision,
    getAllBosses,
    countAliveBosses,
    clearBoss
} from './boss.js';

// 导入UI模块
import {
    showMenu,
    showShop,
    showWelcome,
    showRankings,
    drawWelcome,
    drawMenuButton,
    drawShopButton,
    drawRankingsButton,
    drawMenu,
    drawShop,
    drawRankings,
    drawHUD,
    drawGameOver,
    handleClick,
    addNotification,
    updateNotifications,
    drawNotifications,
    handleKeyboardInput,
    closePanels,
    togglePauseMenu,
    clearNotifications,
    playerName
} from './ui.js';

// 导入绘制函数
import { drawCoin } from './drawables.js';

// 导入武器系统
import { weaponPrices, createWeapon, clearWeapons } from './weapons.js';

// 导入伤害计算
import { calculateDamage, checkAttackRange } from './damage.js';

// 导入动画效果
import { drawPlayerAttack } from './animations.js';

// 导入游戏配置
import { config, camera, initialGameState, initialKeys } from './config.js';

// 导入药水系统
import {
    generateHealingPotion,
    updatePotions,
    drawPotions,
    checkPotionCollision,
    clearPotions,
    POTION_PRICE,
    POTION_HEALING
} from './potions.js';

// 导入排行榜系统
import { addRanking, getRankings } from './rankings.js';

// 导入升级规则
import { UPGRADE_RULES, createUpgradeLevels, getUpgradeCost, isUpgradeMaxed } from './upgrades.js';

// 导入轻量特效
import { addFloatingText, updateEffects, drawEffects, clearEffects } from './effects.js';

// 导入工具
import { randomInt, clamp, rectsOverlap } from './utils.js';
import { moveEntityWithPlatforms } from './physics.js';

// 游戏变量
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const FIXED_FPS = 60;
const FIXED_STEP = 1000 / FIXED_FPS;
const INVINCIBLE_FRAMES = 60;
const HURT_FRAMES = 60;

const BASE_PLAYER_SPEED = config.playerSpeed;
const BASE_PLAYER_JUMP_POWER = config.playerJumpPower;

const MAX_ENEMIES = 2;
const BOSS_PLATFORM_MIN_WIDTH = 120;
const ENEMY_FIRST_SPAWN_DELAY = 300; // 5 秒，给玩家一点熟悉操作的时间
const ENEMY_SPAWN_INTERVAL_MIN = 420; // 7 秒
const ENEMY_SPAWN_INTERVAL_MAX = 720; // 12 秒

const BOMB_FIRST_SPAWN_DELAY = 150; // 2.5 秒
const BOMB_SPAWN_INTERVAL_MIN = 150; // 2.5 秒
const BOMB_SPAWN_INTERVAL_MAX = 240; // 4 秒

// 玩家
const player = {
    x: 100,
    y: 0,
    width: 32,
    height: 48,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
    jumpCount: 0, // 已使用的跳跃次数
    maxJumps: 2, // 二段跳：空中最多再跳一次
    facingLeft: false,
    attackPower: 0, // 来自商城的基础攻击力加成
    currentWeapon: createWeapon('fist'),
    isAttacking: false,
    attackTimer: 0,
    attackCooldownTimer: 0,
    knockbackTimer: 0,
    knockbackVelocityX: 0
};

// 平台、金币、钻石
let platforms = [];
let coins = [];
let diamonds = [];

// 游戏状态
let score = initialGameState.score;
let gameOver = initialGameState.gameOver;
let playerHealth = initialGameState.playerHealth;
let maxHealth = initialGameState.maxHealth;
let isInvincible = initialGameState.isInvincible;
let invincibleTimer = initialGameState.invincibleTimer;
let isHurt = initialGameState.isHurt;
let hurtTimer = initialGameState.hurtTimer;
let diamondsCollected = initialGameState.diamondsCollected;
let isGameWon = false;

// 游戏时间（只在实际游玩时推进，暂停不计时）
let gameTime = 0;
let gameTimeTicks = 0;

// 升级与生成节奏
let upgradeLevels = createUpgradeLevels();
let bombSpawnTimer = 0;
let nextBombSpawn = BOMB_FIRST_SPAWN_DELAY;
let enemySpawnTimer = 0;
let nextEnemySpawn = ENEMY_FIRST_SPAWN_DELAY;
let enemiesSpawned = 0;

// 仅在 ?debug=1 时启用，供自动化测试读取状态；正常游戏不会暴露
let debugGodMode = false;

// 按键状态
const keys = { ...initialKeys };

function resetKeys() {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.space = false;
    keys.upPressed = false;
    keys.spacePressed = false;
}

// ---------- 平台与收集物生成 ----------

// 在某一高度上铺一层平台，至少生成一块，避免出现无法跨越的空层
function addPlatformTier(y) {
    const minWidth = config.platformWidthMin;
    const maxWidth = config.platformWidthMax;
    const margin = config.platformMargin;
    const rightEdge = config.gameWorldWidth - margin;

    let x = randomInt(margin, margin + 120);
    let placed = 0;

    while (x + minWidth <= rightEdge) {
        const maxAllowedWidth = Math.min(maxWidth, rightEdge - x);
        const width = randomInt(minWidth, maxAllowedWidth);
        platforms.push({
            x,
            y,
            width,
            height: config.platformHeight
        });
        placed++;
        x += width + randomInt(config.platformGapMin, config.platformGapMax);
    }

    if (placed === 0) {
        const width = Math.min(minWidth, rightEdge - margin);
        platforms.push({
            x: margin,
            y,
            width,
            height: config.platformHeight
        });
    }
}

// 生成初始平台
function generatePlatforms() {
    const groundTop = config.gameWorldHeight - config.platformHeight;

    // 地面平台
    platforms = [{
        x: 0,
        y: groundTop,
        width: config.gameWorldWidth,
        height: config.platformHeight
    }];

    // 第一层尽量在二段跳范围内
    const firstTierHeight = randomInt(
        Math.floor(config.firstPlatformMaxHeight * 0.7),
        config.firstPlatformMaxHeight
    );
    let y = groundTop - firstTierHeight;

    while (y > 100) {
        addPlatformTier(y);
        y -= randomInt(config.platformSpacingMin, config.platformSpacingMax);
    }
}

function getItemX(platform, itemWidth) {
    const left = platform.x + 10;
    const right = Math.max(left, platform.x + platform.width - itemWidth - 10);
    return randomInt(left, right);
}

function getItemY(platform) {
    return platform.y - randomInt(10, config.coinHeightRange);
}

function createCoinOnPlatform(platform) {
    return {
        x: getItemX(platform, 32),
        y: getItemY(platform),
        width: 32,
        height: 32,
        collected: false
    };
}

function spawnCoinsForPlatform(platform) {
    const coinCount = randomInt(1, 3);
    for (let i = 0; i < coinCount; i++) {
        coins.push(createCoinOnPlatform(platform));
    }
}

// 生成金币（只刷新金币，不影响钻石）
function generateCoins() {
    coins = [];
    for (const platform of platforms) {
        spawnCoinsForPlatform(platform);
    }

    while (coins.length < config.coinCount) {
        const platform = platforms[randomInt(0, platforms.length - 1)];
        coins.push(createCoinOnPlatform(platform));
    }
}

// 生成固定数量的钻石，并尽量放在不同平台上
function generateDiamonds() {
    diamonds = [];
    if (platforms.length === 0) return;

    const pool = platforms.slice();
    for (let i = pool.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    for (let i = 0; i < config.diamondCount; i++) {
        const platform = pool[i % pool.length];
        diamonds.push({
            x: getItemX(platform, 32),
            y: getItemY(platform),
            width: 32,
            height: 32,
            collected: false
        });
    }
}

// 无限高度：当玩家接近当前最高平台时，继续向上生成平台与金币
function generateMorePlatforms() {
    let highestY = platforms[0].y;
    for (const platform of platforms) {
        if (platform.y < highestY) {
            highestY = platform.y;
        }
    }

    if (player.y >= highestY + 500) return;

    const previousCount = platforms.length;
    let platformY = highestY;

    for (let tier = 0; tier < 3; tier++) {
        platformY -= randomInt(config.platformSpacingMin, config.platformSpacingMax);
        addPlatformTier(platformY);
    }

    for (let i = previousCount; i < platforms.length; i++) {
        spawnCoinsForPlatform(platforms[i]);
    }
}

// ---------- 玩家与游戏流程 ----------

// 重置玩家位置与状态
function resetPlayer() {
    player.x = 100;
    player.y = config.gameWorldHeight - config.platformHeight - player.height;
    player.velocityX = 0;
    player.velocityY = 0;
    player.onGround = true;
    player.jumpCount = 0;
    player.facingLeft = false;
    player.isAttacking = false;
    player.attackTimer = 0;
    player.attackCooldownTimer = 0;
    player.knockbackTimer = 0;
    player.knockbackVelocityX = 0;
}

// 结束游戏
function endGame() {
    if (gameOver) return;
    gameOver = true;
    isGameWon = false;
    closePanels();
}

// 获胜：只记录一次排行榜
function winGame() {
    if (gameOver) return;
    gameOver = true;
    isGameWon = true;
    addRanking(playerName, gameTime, score);
    closePanels();
}

// 重新开始游戏
function restartGame() {
    closePanels();
    clearNotifications();
    resetKeys();

    gameOver = false;
    isGameWon = false;
    score = 0;
    playerHealth = initialGameState.playerHealth;
    maxHealth = initialGameState.maxHealth;
    player.attackPower = 0;
    player.currentWeapon = createWeapon('fist');
    diamondsCollected = 0;
    gameTime = 0;
    gameTimeTicks = 0;

    isInvincible = false;
    invincibleTimer = 0;
    isHurt = false;
    hurtTimer = 0;

    config.playerSpeed = BASE_PLAYER_SPEED;
    config.playerJumpPower = BASE_PLAYER_JUMP_POWER;
    upgradeLevels = createUpgradeLevels();

    clearBombs();
    clearBoss();
    clearWeapons();
    clearPotions();
    clearEffects();

    bombSpawnTimer = 0;
    nextBombSpawn = randomInt(BOMB_FIRST_SPAWN_DELAY, BOMB_SPAWN_INTERVAL_MAX);
    enemySpawnTimer = 0;
    nextEnemySpawn = ENEMY_FIRST_SPAWN_DELAY;
    enemiesSpawned = 0;

    generatePlatforms();
    generateCoins();
    generateDiamonds();
    resetPlayer();
}

// ---------- 商城 ----------

function applyUpgrade(type) {
    const rule = UPGRADE_RULES[type];
    if (!rule) return;

    if (isUpgradeMaxed(type, upgradeLevels)) {
        addNotification(`${rule.label} 已达到最高等级`);
        return;
    }

    const cost = getUpgradeCost(type, upgradeLevels);
    if (score < cost) {
        addNotification(`金币不足，需要 ${cost} 金币`);
        return;
    }

    score -= cost;
    upgradeLevels[type]++;

    switch (type) {
        case 'speed':
            config.playerSpeed += 2;
            addNotification(`移动速度提升至 ${config.playerSpeed}`);
            break;
        case 'jump':
            config.playerJumpPower += 1;
            addNotification(`跳跃高度提升至 ${config.playerJumpPower}`);
            break;
        case 'attack':
            player.attackPower += 1;
            addNotification(`攻击力提升至 ${(player.currentWeapon?.damage || 0) + player.attackPower}`);
            break;
        case 'maxHealth':
            maxHealth += 1;
            playerHealth = Math.min(maxHealth, playerHealth + 1);
            addNotification(`最大生命值提升至 ${maxHealth}`);
            break;
    }
}

function applyWeaponPurchase(type) {
    const cost = weaponPrices[type];
    if (!cost) return;

    if (score < cost) {
        addNotification(`金币不足，需要 ${cost} 金币`);
        return;
    }

    score -= cost;
    player.currentWeapon = createWeapon(type);
    player.isAttacking = false;
    player.attackTimer = 0;
    player.attackCooldownTimer = 0;
    const durability = Number.isFinite(player.currentWeapon.durability)
        ? player.currentWeapon.durability
        : '∞';
    addNotification(`购买了${player.currentWeapon.name}（耐久 ${durability}）`);
}

function applyPotionPurchase() {
    if (playerHealth >= maxHealth) {
        addNotification('生命值已满，不需要恢复药水');
        return;
    }

    if (score < POTION_PRICE) {
        addNotification(`金币不足，需要 ${POTION_PRICE} 金币`);
        return;
    }

    score -= POTION_PRICE;
    const healed = Math.min(POTION_HEALING, maxHealth - playerHealth);
    playerHealth += healed;
    addNotification(`恢复了 ${healed} 点生命值`);
}

// ---------- 战斗 ----------

// 玩家挥击：只有命中时才消耗武器耐久
function performAttack() {
    const weapon = player.currentWeapon;
    if (!weapon) return;

    player.isAttacking = true;
    player.attackTimer = 0;
    player.attackCooldownTimer = weapon.cooldown;

    let hitSomething = false;

    for (const boss of getAllBosses()) {
        if (boss.isDying) continue;
        if (!checkAttackRange(player, boss, weapon)) continue;

        const damage = calculateDamage(player, boss, weapon);
        boss.health = Math.max(0, boss.health - damage);
        boss.hitFlash = 8;
        hitSomething = true;
        addFloatingText(damage, boss.x + boss.width / 2, boss.y - 4, '#fff36b');

        if (boss.health <= 0) {
            const def = BOSS_TYPES[boss.kind];
            boss.isDying = true;
            boss.deathTimer = 0;
            boss.velocityX = 0;

            score += def.coinReward;
            addFloatingText(`+${def.coinReward}`, boss.x + boss.width / 2, boss.y - 28, '#FFE066');
            addNotification(`击败 ${boss.name}，获得 ${def.coinReward} 金币`);

            if (Math.random() < def.potionDropChance) {
                generateHealingPotion(
                    boss.x + boss.width / 2 - 16,
                    boss.y + boss.height - 32
                );
            }
        }
    }

    if (hitSomething && Number.isFinite(weapon.durability)) {
        weapon.durability -= 1;
        if (weapon.durability <= 0) {
            addNotification(`${weapon.name} 耐久耗尽，已损坏`);
            player.currentWeapon = createWeapon('fist');
            player.isAttacking = false;
            player.attackTimer = 0;
        }
    }
}

// 对玩家造成伤害并进入短暂无敌
function damagePlayer(amount) {
    if (gameOver || isInvincible || debugGodMode) return false;

    playerHealth = Math.max(0, playerHealth - amount);
    isInvincible = true;
    invincibleTimer = 0;
    isHurt = true;
    hurtTimer = 0;
    addFloatingText(`-${amount}`, player.x + player.width / 2, player.y - 8, '#ff6b6b');

    if (playerHealth <= 0) {
        endGame();
    }
    return true;
}

// 在当前视野附近选择一块平台生成敌人
function pickEnemySpawn() {
    const occupiedPlatforms = new Set();
    for (const boss of getAllBosses()) {
        if (!boss.isDying) {
            occupiedPlatforms.add(boss.homePlatform);
        }
    }

    const candidates = [];
    const playerCenterX = player.x + player.width / 2;

    for (const platform of platforms) {
        if (platform.width < BOSS_PLATFORM_MIN_WIDTH) continue;
        if (occupiedPlatforms.has(platform)) continue;

        // 只选择当前视野附近的平台
        if (platform.y < camera.y - 60 || platform.y > camera.y + camera.height + 80) continue;
        if (platform.x + platform.width < camera.x + 20 || platform.x > camera.x + camera.width - 20) continue;

        const viewLeft = Math.max(platform.x, camera.x) + 16;
        const viewRight = Math.min(platform.x + platform.width, camera.x + camera.width) - 16;
        if (viewRight - viewLeft < 80) continue;

        const bossWidth = 80;
        const minX = platform.x + 6;
        const maxX = Math.max(minX, platform.x + platform.width - bossWidth - 6);

        // 尽量从玩家远离的一侧、屏幕边缘出现
        let spawnX = playerCenterX < (viewLeft + viewRight) / 2
            ? viewRight - bossWidth
            : viewLeft;
        spawnX = clamp(spawnX, minX, maxX);

        if (Math.abs(spawnX + bossWidth / 2 - playerCenterX) < 170) continue;

        candidates.push({ platform, x: spawnX });
    }

    if (candidates.length === 0) return null;

    // 优先选择玩家没有站着的平台，避免 Boss 直接贴脸
    const safeCandidates = candidates.filter(candidate => {
        const platform = candidate.platform;
        const playerOnPlatform =
            Math.abs((player.y + player.height) - platform.y) < 12 &&
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width;
        return !playerOnPlatform;
    });
    const pool = safeCandidates.length > 0 ? safeCandidates : candidates;
    return pool[randomInt(0, pool.length - 1)];
}

// 相机跟随并限制在世界范围内
function updateCamera() {
    const maxCameraX = Math.max(0, config.gameWorldWidth - camera.width);
    const maxCameraY = Math.max(0, config.gameWorldHeight - camera.height);
    camera.x = clamp(player.x + player.width / 2 - camera.width / 2, 0, maxCameraX);
    camera.y = Math.min(maxCameraY, player.y + player.height / 2 - camera.height / 2);
}

// ---------- 输入 ----------

function isLeftKey(code) {
    return code === 'ArrowLeft' || code === 'KeyA';
}

function isRightKey(code) {
    return code === 'ArrowRight' || code === 'KeyD';
}

function isJumpKey(code) {
    return code === 'ArrowUp' || code === 'KeyW';
}

window.addEventListener('keydown', (event) => {
    // 欢迎页面的名称输入由 ui.js 处理
    if (showWelcome) return;

    if (event.code === 'Escape' || event.code === 'KeyP') {
        if (!gameOver) {
            togglePauseMenu();
            keys.upPressed = false;
            keys.spacePressed = false;
        }
        event.preventDefault();
        return;
    }

    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'ArrowDown' ||
        event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
        event.preventDefault();
    }

    // 面板打开时忽略游戏输入，避免回来时突然攻击或跳跃
    if (showMenu || showShop || showRankings) return;

    if (isLeftKey(event.code)) {
        keys.left = true;
    } else if (isRightKey(event.code)) {
        keys.right = true;
    } else if (isJumpKey(event.code)) {
        keys.up = true;
        if (!event.repeat) keys.upPressed = true;
    } else if (event.code === 'Space') {
        keys.space = true;
        if (!event.repeat) keys.spacePressed = true;
    }
});

window.addEventListener('keyup', (event) => {
    if (isLeftKey(event.code)) keys.left = false;
    if (isRightKey(event.code)) keys.right = false;
    if (isJumpKey(event.code)) keys.up = false;
    if (event.code === 'Space') keys.space = false;
});

window.addEventListener('blur', resetKeys);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetKeys();
});

// 键盘事件处理（名称输入）
window.addEventListener('keydown', handleKeyboardInput);

// 点击事件处理
canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    // 画布可以随窗口缩放，需要把 CSS 坐标换算回 800x600 的画布坐标
    const mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    const mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);

    const result = handleClick(mouseX, mouseY, canvas, {
        gameOver,
        isGameWon,
        score,
        playerHealth,
        maxHealth,
        upgradeLevels
    });

    if (!result) return;

    switch (result.action) {
        case 'restart':
            restartGame();
            break;
        case 'upgrade':
            applyUpgrade(result.upgradeType);
            break;
        case 'buyWeapon':
            applyWeaponPurchase(result.weaponType);
            break;
        case 'buyPotion':
            applyPotionPurchase();
            break;
    }
});

// ---------- 更新 ----------

function update() {
    if (gameOver || showWelcome || showMenu || showShop || showRankings) {
        keys.upPressed = false;
        keys.spacePressed = false;
        return;
    }

    // 游戏时间只在实际游玩时推进
    gameTimeTicks++;
    gameTime = Math.floor(gameTimeTicks / FIXED_FPS);

    updateNotifications();
    updateEffects();

    // 攻击冷却与输入
    if (player.isAttacking) {
        player.attackTimer++;
        if (player.attackTimer >= player.currentWeapon.swingDuration) {
            player.isAttacking = false;
        }
    }
    if (player.attackCooldownTimer > 0) {
        player.attackCooldownTimer--;
    }
    if ((keys.spacePressed || keys.space) && player.attackCooldownTimer <= 0) {
        performAttack();
    }
    keys.spacePressed = false;

    // 水平移动（受伤击退期间除外）
    if (player.knockbackTimer > 0) {
        player.knockbackTimer--;
        player.velocityX = player.knockbackVelocityX;
    } else {
        let moveDirection = 0;
        if (keys.left) moveDirection -= 1;
        if (keys.right) moveDirection += 1;

        if (moveDirection !== 0) {
            player.velocityX = moveDirection * config.playerSpeed;
            player.facingLeft = moveDirection < 0;
        } else {
            player.velocityX = 0;
        }
    }

    // 跳跃（二段跳）
    const wasOnGround = player.onGround;
    if (keys.upPressed) {
        if (player.onGround) {
            player.velocityY = -config.playerJumpPower;
            player.onGround = false;
            player.jumpCount = 1;
        } else if (player.jumpCount < player.maxJumps) {
            player.velocityY = -config.playerJumpPower;
            player.jumpCount++;
        }
        keys.upPressed = false;
    }

    // 平台物理（单向平台，可从下方跳上来）
    const landed = moveEntityWithPlatforms(player, platforms, {
        gravity: config.gravity,
        worldWidth: config.gameWorldWidth
    });

    if (landed) {
        player.jumpCount = 0;
    } else if (wasOnGround) {
        // 从平台边缘走出去时保留一次空中跳跃机会
        player.jumpCount = Math.max(player.jumpCount, 1);
    }
    player.onGround = landed;

    // 掉出世界时回到出生点
    if (player.y > config.gameWorldHeight + 200) {
        resetPlayer();
    }

    // 收集金币
    for (const coin of coins) {
        if (!coin.collected && rectsOverlap(player, coin)) {
            coin.collected = true;
            score += 10;
        }
    }

    // 所有金币都收集完后只刷新金币，不重置钻石
    if (coins.length > 0 && coins.every(coin => coin.collected)) {
        generateCoins();
        addNotification('金币已刷新');
    }

    // 收集钻石
    for (const diamond of diamonds) {
        if (diamond.collected || !rectsOverlap(player, diamond)) continue;

        diamond.collected = true;
        diamondsCollected++;
        addFloatingText(
            `钻石 ${diamondsCollected}/${config.diamondCount}`,
            diamond.x + 16,
            diamond.y - 8,
            '#7ff7ff'
        );

        if (diamondsCollected >= config.diamondCount) {
            winGame();
            return;
        }
    }

    // 无敌与受伤效果计时
    if (isInvincible) {
        invincibleTimer++;
        if (invincibleTimer >= INVINCIBLE_FRAMES) {
            isInvincible = false;
            invincibleTimer = 0;
        }
    }
    if (isHurt) {
        hurtTimer++;
        if (hurtTimer >= HURT_FRAMES) {
            isHurt = false;
            hurtTimer = 0;
        }
    }

    // 更新敌人与药水
    updateBosses(platforms, config, player);
    updatePotions(platforms, config);

    // 定时生成炸弹（围绕玩家当前位置，而不是全世界随机）
    bombSpawnTimer++;
    if (bombSpawnTimer >= nextBombSpawn) {
        const spawned = generateFallingBomb(
            config.gameWorldWidth,
            player.x + player.width / 2,
            camera.y - 32
        );
        if (spawned) {
            bombSpawnTimer = 0;
            nextBombSpawn = randomInt(BOMB_SPAWN_INTERVAL_MIN, BOMB_SPAWN_INTERVAL_MAX);
        } else {
            bombSpawnTimer = nextBombSpawn - 30;
        }
    }

    // 回收落到当前视野下方的炸弹
    const bombCullY = Math.min(config.gameWorldHeight + 100, camera.y + camera.height + 200);
    updateBombs(bombCullY);

    // 定时生成敌人
    enemySpawnTimer++;
    if (enemySpawnTimer >= nextEnemySpawn) {
        if (countAliveBosses() >= MAX_ENEMIES) {
            // 敌人已满，等有位置时再生成
            enemySpawnTimer = nextEnemySpawn;
        } else {
            const spawn = pickEnemySpawn();
            if (spawn) {
                const kind = enemiesSpawned % 2 === 0 ? 'boss1' : 'boss2';
                if (createBoss(kind, spawn.platform, spawn.x, config)) {
                    enemiesSpawned++;
                    enemySpawnTimer = 0;
                    nextEnemySpawn = randomInt(ENEMY_SPAWN_INTERVAL_MIN, ENEMY_SPAWN_INTERVAL_MAX);
                } else {
                    enemySpawnTimer = nextEnemySpawn - 60;
                }
            } else {
                enemySpawnTimer = nextEnemySpawn - 60;
            }
        }
    }

    // 炸弹碰撞（命中后炸弹消失）
    if (!isInvincible && !debugGodMode) {
        const bomb = checkBombCollision(player);
        if (bomb) {
            damagePlayer(1);
        }
    }

    // Boss 碰撞
    if (!isInvincible && !debugGodMode) {
        const hitBoss = checkBossCollision(player);
        if (hitBoss) {
            const applied = damagePlayer(BOSS_TYPES[hitBoss.kind].contactDamage);
            if (applied) {
                const direction = (player.x + player.width / 2) < (hitBoss.x + hitBoss.width / 2) ? -1 : 1;
                player.knockbackTimer = 10;
                player.knockbackVelocityX = direction * 6;
                player.velocityY = -5;
                player.onGround = false;
            }
        }
    }

    // 满血时不捡药水，避免浪费
    if (playerHealth < maxHealth) {
        const potion = checkPotionCollision(player);
        if (potion) {
            const healed = Math.min(potion.healingAmount, maxHealth - playerHealth);
            if (healed > 0) {
                playerHealth += healed;
                addFloatingText(`+${healed}`, player.x + player.width / 2, player.y - 10, '#7dff8f');
            }
        }
    }

    // 继续向上生成平台
    generateMorePlatforms();

    // 更新相机
    updateCamera();
}

// ---------- 绘制 ----------

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 欢迎页面
    if (drawWelcome(ctx, canvas)) {
        return;
    }

    // 背景
    if (isHurt && assets.loaded && assets.hurt && Math.floor(hurtTimer / 5) % 2 === 0) {
        ctx.drawImage(assets.hurt, 0, 0, canvas.width, canvas.height);
    } else if (assets.loaded && assets.bg) {
        ctx.drawImage(assets.bg, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // 平台
    if (assets.loaded && assets.platform) {
        for (const platform of platforms) {
            ctx.drawImage(
                assets.platform,
                platform.x - camera.x,
                platform.y - camera.y,
                platform.width,
                platform.height
            );
        }
    } else {
        ctx.fillStyle = '#8B4513';
        for (const platform of platforms) {
            ctx.fillRect(platform.x - camera.x, platform.y - camera.y, platform.width, platform.height);
        }
    }

    // 金币
    for (const coin of coins) {
        if (coin.collected) continue;
        if (assets.loaded && assets.coin) {
            ctx.drawImage(assets.coin, coin.x - camera.x, coin.y - camera.y, coin.width, coin.height);
        } else {
            drawCoin(ctx, coin.x - camera.x, coin.y - camera.y, coin.width);
        }
    }

    // 钻石
    for (const diamond of diamonds) {
        if (diamond.collected) continue;
        if (assets.loaded && assets.diamond) {
            ctx.drawImage(
                assets.diamond,
                diamond.x - camera.x,
                diamond.y - camera.y,
                diamond.width,
                diamond.height
            );
        } else {
            ctx.fillStyle = '#00FFFF';
            ctx.fillRect(diamond.x - camera.x, diamond.y - camera.y, diamond.width, diamond.height);
        }
    }

    // 炸弹、Boss、药水
    drawBombs(ctx, camera, assets);
    drawBoss(ctx, camera, assets);
    drawPotions(ctx, camera, assets);

    // 玩家
    if (assets.loaded && assets.player) {
        ctx.save();
        // 无敌时间闪烁
        if (isInvincible && Math.floor(invincibleTimer / 4) % 2 === 0) {
            ctx.globalAlpha = 0.45;
        }

        const drawX = player.x - camera.x;
        const drawY = player.y - camera.y;

        if (player.facingLeft) {
            ctx.translate(drawX + player.width, drawY);
            ctx.scale(-1, 1);
            ctx.drawImage(assets.player, 0, 0, player.width, player.height);
        } else {
            ctx.drawImage(assets.player, drawX, drawY, player.width, player.height);
        }
        ctx.restore();
    } else {
        ctx.fillStyle = '#00FFFF';
        ctx.fillRect(player.x - camera.x, player.y - camera.y, player.width, player.height);
    }

    // 攻击动画与飘字
    drawPlayerAttack(ctx, player, camera, assets);
    drawEffects(ctx, camera);

    // HUD（打开菜单、商城或排行榜时隐藏，避免与面板内容重叠）
    if (!showMenu && !showShop && !showRankings) {
        const totalAttackPower = (player.currentWeapon ? player.currentWeapon.damage : 0) + player.attackPower;
        drawHUD(
            ctx,
            canvas,
            score,
            playerHealth,
            maxHealth,
            totalAttackPower,
            player.currentWeapon,
            assets,
            diamondsCollected
        );
    }

    // 导航按钮与面板
    drawMenuButton(ctx, canvas);
    drawShopButton(ctx, canvas);
    drawRankingsButton(ctx, canvas);
    drawMenu(ctx, canvas);
    drawShop(ctx, canvas, score, upgradeLevels);
    drawRankings(ctx, canvas, getRankings());

    // 结算界面
    if (gameOver) {
        drawGameOver(ctx, canvas, score, isGameWon, gameTime, getRankings(), diamondsCollected);
    }

    // 提示（结算界面不再叠加提示）
    if (!gameOver) {
        drawNotifications(ctx, canvas);
    }
}

// ---------- 调试接口（仅 ?debug=1 时启用） ----------

if (new URLSearchParams(window.location.search).has('debug')) {
    window.__pixelAdventure = {
        getState() {
            return {
                showWelcome,
                showMenu,
                showShop,
                showRankings,
                score,
                playerHealth,
                maxHealth,
                gameOver,
                isGameWon,
                gameTime,
                diamondsCollected,
                upgradeLevels: { ...upgradeLevels },
                playerSpeed: config.playerSpeed,
                playerJumpPower: config.playerJumpPower,
                attackPower: player.attackPower,
                weapon: { ...player.currentWeapon },
                player: {
                    x: player.x,
                    y: player.y,
                    velocityX: player.velocityX,
                    velocityY: player.velocityY,
                    onGround: player.onGround,
                    jumpCount: player.jumpCount,
                    facingLeft: player.facingLeft
                },
                camera: { x: camera.x, y: camera.y },
                platformCount: platforms.length,
                coinCount: coins.length,
                diamondsRemaining: diamonds.filter(diamond => !diamond.collected).length,
                bombCount: bombs.length,
                bosses: getAllBosses().map(boss => ({
                    kind: boss.kind,
                    x: boss.x,
                    y: boss.y,
                    health: boss.health,
                    maxHealth: boss.maxHealth,
                    isDying: boss.isDying
                })),
                rankings: getRankings().map(entry => ({ ...entry })),
                godMode: debugGodMode
            };
        },
        addCoins(amount) {
            if (Number.isFinite(amount)) score += amount;
            return score;
        },
        teleportToNextDiamond() {
            if (gameOver) return false;
            const diamond = diamonds.find(item => !item.collected);
            if (!diamond) return false;
            player.x = diamond.x;
            player.y = diamond.y;
            player.velocityX = 0;
            player.velocityY = 0;
            return true;
        },
        teleportToBoss(index = 0) {
            if (gameOver) return false;
            const alive = getAllBosses().filter(boss => !boss.isDying);
            const boss = alive[index];
            if (!boss) return false;
            player.x = boss.x - player.width - 6;
            player.y = boss.y + boss.height - player.height;
            player.velocityX = 0;
            player.velocityY = 0;
            player.onGround = true;
            player.facingLeft = false;
            return true;
        },
        spawnBoss(kind = 'boss1') {
            const spawn = pickEnemySpawn();
            if (!spawn) return false;
            return Boolean(createBoss(kind, spawn.platform, spawn.x, config));
        },
        setGodMode(enabled = true) {
            debugGodMode = Boolean(enabled);
            return debugGodMode;
        },
        hurt(amount = 1) {
            debugGodMode = false;
            isInvincible = false;
            return damagePlayer(amount);
        }
    };
}

// ---------- 主循环 ----------

let lastFrameTime = 0;
let accumulator = 0;

function gameLoop(timestamp) {
    if (!lastFrameTime) {
        lastFrameTime = timestamp;
    }

    // 切到后台再回来时不追加大段时间，避免角色瞬移
    const delta = Math.min(timestamp - lastFrameTime, 100);
    lastFrameTime = timestamp;
    accumulator += delta;

    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < 5) {
        update();
        accumulator -= FIXED_STEP;
        steps++;
    }
    if (steps === 5) {
        accumulator = 0;
    }

    draw();
    requestAnimationFrame(gameLoop);
}

// 加载素材并开始游戏
loadAssets().then(() => {
    restartGame();
    requestAnimationFrame(gameLoop);
});
