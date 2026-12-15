import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultProgress, loadProgress, saveProgress, recordLevelClear, buyUpgrade, buyWeapon, buyPotion, crystalCount, SAVE_KEY, MAX_POTIONS } from '../src/game/progress.js';
import { createInput } from '../src/core/input.js';
import { createEnemy, hitEnemy } from '../src/game/enemies.js';
import { createBoss, hitBoss, BOSSES } from '../src/game/bosses.js';
import { createVfx, spawnAttackVfx, spawnHitVfx } from '../src/game/vfx.js';
import { createParticles } from '../src/engine/particles.js';
import { createCamera } from '../src/core/camera.js';
import { createLoop } from '../src/core/loop.js';
import { WEAPONS } from '../src/data/weapons.js';
import { CAMERA } from '../src/data/tuning.js';

function memoryStorage() {
    const map = new Map();
    return {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: k => map.delete(k)
    };
}

test('进度：默认值、保存与读取', () => {
    const store = memoryStorage();
    const p = loadProgress(store);
    assert.equal(p.unlocked, 1);
    assert.equal(p.weapon, 'fist');
    p.coins = 500;
    p.name = '陈文';
    assert.equal(saveProgress(p, store), true);
    const again = loadProgress(store);
    assert.equal(again.coins, 500);
    assert.equal(again.name, '陈文');
    // 损坏的数据回退到默认
    store.setItem(SAVE_KEY, '{broken');
    assert.equal(loadProgress(store).coins, 0);
    assert.deepEqual(defaultProgress().settings, { shake: true, sfx: true, bgm: true });
});

test('通关记录：最佳时间、解锁、排行榜名次', () => {
    const p = defaultProgress();
    const r1 = recordLevelClear(p, { levelId: '1-1', time: 95.4, coins: 120, crystals: [true, false, true], deaths: 2, levelIndex: 0, name: 'A' });
    assert.equal(r1.newBest, true);
    assert.equal(p.unlocked, 2);
    assert.equal(p.coins, 120);
    assert.equal(r1.rank, 1);
    assert.deepEqual(p.crystals['1-1'], [true, false, true]);
    const r2 = recordLevelClear(p, { levelId: '1-1', time: 80.0, coins: 50, crystals: [false, true, false], deaths: 0, levelIndex: 0, name: 'B' });
    assert.equal(r2.newBest, true);
    assert.equal(p.best['1-1'], 80);
    assert.equal(r2.rank, 1);
    assert.deepEqual(p.crystals['1-1'], [true, true, true]);
    assert.equal(crystalCount(p), 3);
    const r3 = recordLevelClear(p, { levelId: '1-1', time: 99, coins: 0, crystals: [], deaths: 0, levelIndex: 0, name: 'C' });
    assert.equal(r3.newBest, false);
    assert.equal(r3.rank, 3);
    assert.equal(p.boards['1-1'].length, 3);
});

test('商店：金币不足 / 已拥有 / 药水上限', () => {
    const p = defaultProgress();
    assert.equal(buyUpgrade(p, 'speed', 100).ok, false);
    p.coins = 1000;
    assert.equal(buyUpgrade(p, 'speed', 100).ok, true);
    assert.equal(p.upgrades.speed, 1);
    assert.equal(buyWeapon(p, 'knife', 200).ok, true);
    assert.equal(p.weapon, 'knife');
    assert.equal(buyWeapon(p, 'knife', 200).ok, false);
    for (let i = 0; i < MAX_POTIONS; i++) assert.equal(buyPotion(p, 100).ok, true);
    assert.equal(buyPotion(p, 100).ok, false);
    assert.equal(p.potions, MAX_POTIONS);
});

test('输入缓冲：按下后若干帧内可消费一次', () => {
    const input = createInput(null);
    input.keydown('KeyK');
    assert.equal(input.buffer.jump, 6);
    for (let i = 0; i < 5; i++) input.tick();
    assert.equal(input.consume('jump'), true);
    assert.equal(input.consume('jump'), false);
    input.keydown('Space');
    for (let i = 0; i < 10; i++) input.tick();
    assert.equal(input.consume('attack'), false, '缓冲过期后应失效');
    assert.equal(input.axisX(), 0);
    input.keydown('KeyD');
    assert.equal(input.axisX(), 1);
    input.keyup('KeyD');
    assert.equal(input.axisX(), 0);
    input.setTextMode(true);
    input.keydown('KeyD');
    assert.equal(input.held.right, false, '文本模式下不响应游戏按键');
    input.setTextMode(false);
});

test('敌人：格挡、破盾、击杀', () => {
    const sk = createEnemy('skeleton', 100, 200);
    sk.facing = 1;
    sk.shieldUp = true;
    const fromFront = { damage: 1, kbX: 1, kbY: 0, stun: 5, sourceX: 120, dir: -1 };
    assert.equal(hitEnemy(sk, fromFront), 'blocked');
    assert.equal(sk.hp, sk.maxHp);
    assert.equal(hitEnemy(sk, { ...fromFront, guardBreak: true }), 'hit', '重攻击应破盾');
    assert.equal(sk.shieldUp, false);
    const slime = createEnemy('slime', 100, 200);
    slime.hitstun = 0;
    assert.equal(hitEnemy(slime, { damage: 1, kbX: 1, kbY: 0, stun: 5, sourceX: 0, dir: 1 }), 'hit');
    assert.equal(hitEnemy(slime, { damage: 5, kbX: 1, kbY: 0, stun: 5, sourceX: 0, dir: 1 }), 'kill');
    assert.equal(slime.dead, true);
});

test('Boss：半血进入二阶段，血量归零死亡', () => {
    const b = createBoss('golem', 200, 300);
    b.active = true;
    b.state = 'idle';
    const hit = { damage: 5, kbX: 0, kbY: 0, stun: 0, sourceX: 0, dir: 1, def: {} };
    for (let i = 0; i < 3; i++) hitBoss(b, hit);
    assert.equal(b.phase, 1);
    hitBoss(b, hit);
    assert.equal(b.hp, BOSSES.golem.hp - 20);
    assert.equal(b.phase, 2);
    b.hp = 5;
    assert.equal(hitBoss(b, hit), 'kill');
    assert.equal(b.dead, true);
});

test('每种攻击特效都能生成且不报错', () => {
    const vfx = createVfx();
    const particles = createParticles(50);
    const player = { body: { x: 10, y: 10, w: 10, h: 24, onGround: true }, facing: 1, poseFrame: 'strike' };
    const names = new Set();
    for (const w of Object.values(WEAPONS)) {
        for (const def of [...w.combo, w.up, w.down]) {
            names.add(def.vfx);
            spawnAttackVfx(vfx, particles, player, { def, weapon: w, dir: 'side' });
        }
    }
    assert.ok(names.size >= 15, `应有至少 15 种不同特效，实际 ${names.size}`);
    assert.ok(vfx.list.length > 0);
    const w = WEAPONS.knife;
    spawnHitVfx(vfx, particles, { x: 20, y: 20 }, { def: w.combo[0], weapon: w, dir: 'side' }, 'hit', 1);
    spawnHitVfx(vfx, particles, { x: 20, y: 20 }, { def: w.combo[0], weapon: w, dir: 'side' }, 'blocked', 1);
    for (let i = 0; i < 40; i++) vfx.update();
    assert.equal(vfx.list.length, 0, '特效应在寿命结束后移除');
});

test('相机：跟随、前瞻、边界与震屏衰减', () => {
    const cam = createCamera(480, 272, CAMERA);
    cam.setBounds(0, 0, 2000, 272);
    cam.update({ x: 1000, y: 100, w: 10, h: 24, facing: 1 }, { snap: true });
    assert.ok(Math.abs(cam.x - (1005 - 240)) < 1);
    for (let i = 0; i < 120; i++) cam.update({ x: 1000, y: 100, w: 10, h: 24, facing: 1 });
    assert.ok(cam.x > 1005 - 240, '前瞻应让相机向面朝方向偏移');
    for (let i = 0; i < 120; i++) cam.update({ x: 1990, y: 100, w: 10, h: 24, facing: 1 });
    assert.ok(cam.x <= 2000 - 480 + 0.01, '不应越过右边界');
    cam.shake(4, 8);
    const before = cam.offsetX;
    cam.update({ x: 1990, y: 100, w: 10, h: 24, facing: 1 });
    assert.ok(cam.shakeFrames < 8);
    void before;
});

test('主循环：固定步进，高刷新率下更新次数与时间一致', () => {
    const loop = createLoop();
    let updates = 0;
    let now = 1000;
    loop.frame(now, () => updates++, () => {});
    for (let i = 0; i < 120; i++) {
        now += 1000 / 120;
        loop.frame(now, () => updates++, () => {});
    }
    assert.ok(updates >= 59 && updates <= 61, `120Hz 下 1 秒应固定更新约 60 次，实际 ${updates}`);
});
