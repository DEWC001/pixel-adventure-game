import test from 'node:test';
import assert from 'node:assert/strict';
import {
    createBoss,
    updateBosses,
    clearBoss,
    getAllBosses,
    countAliveBosses,
    checkBossCollision
} from '../src/boss.js';
import { config } from '../src/config.js';

function makePlatform() {
    return { x: 400, y: 1000, width: 300, height: 20 };
}

function makePlayer(x = 100) {
    return { x, y: 1000 - 48, width: 32, height: 48 };
}

test('Boss 出生在平台上，并在巡逻时始终留在平台范围内', () => {
    clearBoss();
    const platform = makePlatform();
    const boss = createBoss('boss1', platform, 500, config);
    const player = makePlayer();

    assert.ok(boss);
    assert.equal(boss.health, 5);
    assert.equal(boss.maxHealth, 5);
    assert.equal(getAllBosses().length, 1);

    for (let i = 0; i < 600; i++) {
        updateBosses([platform], config, player);
        assert.ok(boss.x >= platform.x + 6);
        assert.ok(boss.x + boss.width <= platform.x + platform.width - 6);
    }

    assert.equal(boss.isDying, false);
    assert.equal(countAliveBosses(), 1);
    clearBoss();
});

test('玩家站在同一平台时，Boss 会朝玩家所在方向移动', () => {
    clearBoss();
    const platform = makePlatform();
    const boss = createBoss('boss2', platform, 450, config);
    const player = makePlayer(650);

    updateBosses([platform], config, player);

    assert.equal(boss.direction, 1);
    assert.ok(boss.velocityX > 0);
    clearBoss();
});

test('死亡动画结束后 Boss 从数组中移除', () => {
    clearBoss();
    const platform = makePlatform();
    const boss = createBoss('boss1', platform, 500, config);
    boss.isDying = true;
    boss.deathTimer = 0;

    for (let i = 0; i < 59; i++) {
        updateBosses([platform], config, makePlayer());
    }
    assert.equal(getAllBosses().length, 1);

    updateBosses([platform], config, makePlayer());
    assert.equal(getAllBosses().length, 0);
    clearBoss();
});

test('Boss 掉到玩家下方太远时会被回收', () => {
    clearBoss();
    const platform = makePlatform();
    createBoss('boss1', platform, 500, config);
    const playerAbove = { x: 100, y: -2000, width: 32, height: 48 };

    updateBosses([platform], config, playerAbove);

    assert.equal(getAllBosses().length, 0);
    clearBoss();
});

test('与存活 Boss 重叠时会检测到碰撞，死亡中的 Boss 不参与碰撞', () => {
    clearBoss();
    const platform = makePlatform();
    const boss = createBoss('boss1', platform, 500, config);
    const player = { x: boss.x, y: boss.y, width: 32, height: 48 };

    assert.equal(checkBossCollision(player), boss);

    boss.isDying = true;
    assert.equal(checkBossCollision(player), null);
    clearBoss();
});
