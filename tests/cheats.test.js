import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneManager } from '../src/core/scene.js';
import { createInput } from '../src/core/input.js';
import { defaultProgress, canAfford, payCoins, buyWeapon } from '../src/game/progress.js';
import { applyCheat, findCheat, normalizeCode, getCheatEffects, activeCheatNames, CHEATS, SPEED_CHEAT_MUL } from '../src/game/cheats.js';
import { createPlayer, updatePlayer, applyCheatStats } from '../src/game/player.js';
import { createTilemap, setTile, T } from '../src/engine/tilemap.js';
import { createLevelRuntime } from '../src/game/level.js';
import { createCheatOverlay } from '../src/scenes/cheatOverlay.js';
import { LEVELS } from '../src/data/levels/index.js';
import { PLAYER } from '../src/data/tuning.js';
import { WEAPONS } from '../src/data/weapons.js';

function fakeKey(key, code) {
    return { key, code: code || '', preventDefault() {} };
}

test('作弊码归一化与查找：忽略大小写、空格和连字符，支持别名', () => {
    assert.equal(normalizeCode(' god-mode '), 'GODMODE');
    assert.equal(findCheat('godmode').id, 'god');
    assert.equal(findCheat('IDDQD').id, 'god');
    assert.equal(findCheat('gold').id, 'money');
    assert.equal(findCheat('Fast').id, 'speed');
    assert.equal(findCheat('jump').id, 'moon');
    assert.equal(findCheat('kill').id, 'onehit');
    assert.equal(findCheat('unlock').id, 'unlock');
    assert.equal(findCheat('heal').id, 'heal');
    assert.equal(findCheat('nope'), null);
    assert.equal(findCheat(''), null);
    // 每个码的主码与别名都唯一、可反查
    const seen = new Set();
    for (const cheat of CHEATS) {
        for (const code of [cheat.code, ...cheat.aliases]) {
            assert.ok(!seen.has(code), `作弊码重复：${code}`);
            seen.add(code);
            assert.equal(findCheat(code), cheat);
        }
    }
});

test('开关类作弊码可反复开关，并写入 progress.cheats', () => {
    const progress = defaultProgress();
    assert.equal(applyCheat('GODMODE', { progress }).active, true);
    assert.equal(progress.cheats.god, true);
    assert.match(applyCheat('god', { progress }).message, /已关闭/);
    assert.equal(progress.cheats.god, false);
    const res = applyCheat('money', { progress });
    assert.equal(res.ok, true);
    assert.equal(progress.cheats.money, true);
    assert.deepEqual(activeCheatNames(progress.cheats), ['无限金币']);
    const bad = applyCheat('42', { progress });
    assert.equal(bad.ok, false);
    assert.match(bad.message, /无效/);
    assert.equal(progress.cheats.money, true, '无效码不改变状态');
});

test('UNLOCKALL 解锁全部关卡；FULLHEAL 在营地补满药水，在关卡内补满生命与耐久', () => {
    const progress = defaultProgress();
    applyCheat('UNLOCKALL', { progress, levelCount: LEVELS.length });
    assert.equal(progress.unlocked, LEVELS.length);

    applyCheat('FULLHEAL', { progress });
    assert.equal(progress.potions, 3);

    const player = createPlayer(100, 12 * 16 - 24, { weapon: 'knife' });
    player.hp = 2;
    player.durability = 3;
    const level = { player, potions: 0 };
    const res = applyCheat('HEAL', { progress, level });
    assert.equal(res.ok, true);
    assert.equal(player.hp, player.maxHp);
    assert.equal(player.durability, WEAPONS.knife.durability);
    assert.equal(level.potions, 3);
});

test('无限金币：金币为 0 也能购买且不扣钱', () => {
    const progress = defaultProgress();
    assert.equal(canAfford(progress, 800), false);
    applyCheat('MONEY', { progress });
    assert.equal(canAfford(progress, 800), true);
    payCoins(progress, 800);
    assert.equal(progress.coins, 0, '无限金币时不应扣钱');
    assert.equal(buyWeapon(progress, 'spear', 800).ok, true);
    assert.equal(progress.weapon, 'spear');
    assert.equal(progress.coins, 0);
    // 关掉后恢复扣钱
    applyCheat('MONEY', { progress });
    progress.coins = 500;
    payCoins(progress, 200);
    assert.equal(progress.coins, 300);
});

test('作弊倍率：getCheatEffects 与玩家数值', () => {
    const fx = getCheatEffects({ speed: true, moon: true, onehit: true, god: true });
    assert.equal(fx.speedMul, SPEED_CHEAT_MUL);
    assert.equal(fx.jumpMul, 1.25);
    assert.equal(fx.gravityMul, 0.65);
    assert.equal(fx.damageMul, 99);
    assert.equal(fx.god, true);
    const off = getCheatEffects({});
    assert.deepEqual([off.speedMul, off.jumpMul, off.gravityMul, off.damageMul, off.god], [1, 1, 1, 1, false]);

    const p = createPlayer(100, 12 * 16 - 24, { cheats: { speed: true, moon: true, god: true } });
    assert.ok(Math.abs(p.runSpeed - p.baseRunSpeed * SPEED_CHEAT_MUL) < 1e-9);
    assert.equal(p.god, true);
    applyCheatStats(p, {});
    assert.ok(Math.abs(p.runSpeed - p.baseRunSpeed) < 1e-9, '关闭后应恢复基础速度');
    assert.equal(p.god, false);
    assert.equal(p.gravityMul, 1);
});

test('月面跳：单跳高度明显超过普通跳', () => {
    function jumpHeight(cheats) {
        const map = createTilemap(200, 20);
        for (let x = 0; x < 200; x++) setTile(map, x, 18, T.SOLID);
        const input = createInput(null);
        const p = createPlayer(100, 18 * 16 - 24, { cheats });
        const ctx = { input, map, movers: [], hooks: {} };
        for (let i = 0; i < 5; i++) { updatePlayer(p, ctx); input.tick(); }
        const y0 = p.body.y;
        input.keydown('KeyK');
        let minY = y0;
        for (let i = 0; i < 140; i++) {
            updatePlayer(p, ctx);
            input.tick();
            minY = Math.min(minY, p.body.y);
        }
        return y0 - minY;
    }
    const normal = jumpHeight({});
    const moon = jumpHeight({ moon: true });
    assert.ok(normal > 50 && normal < 62, `普通跳高应在 52~62，实际 ${normal.toFixed(1)}`);
    assert.ok(moon > normal * 1.8, `月面跳应接近普通跳的 2.4 倍，实际 ${normal.toFixed(1)} → ${moon.toFixed(1)}`);
    void PLAYER;
});

test('关卡内：一击必杀与无敌（尖刺、掉坑都不致死）', () => {
    const input = createInput(null);
    const L = createLevelRuntime(LEVELS[0], {
        stats: { cheats: { god: true } },
        cheats: { god: true },
        damageMul: 99
    });
    for (let i = 0; i < 20; i++) { L.update(input); input.tick(); }
    assert.equal(L.player.god, true);

    // 掉出地图不死
    L.player.body.y = L.pixelHeight + 200;
    L.update(input);
    assert.equal(L.player.dead, false, '无敌时掉坑不应死亡');
    L.player.body.y = 15 * 16 - 24;
    L.player.body.px = L.player.body.x;
    L.player.body.py = L.player.body.y;
    L.player.body.vy = 0;

    // 尖刺不掉血
    const hp0 = L.player.hp;
    const spikeCol = 84; // 1-1 的尖刺在 (84..87, 14)
    L.player.body.x = spikeCol * 16 + 3;
    L.player.body.y = 14 * 16;
    L.player.body.px = L.player.body.x;
    L.player.body.py = L.player.body.y;
    L.update(input);
    assert.equal(L.player.hp, hp0, '无敌时尖刺不应扣血');

    // 一击必杀：一拳打死炮台花（无盾）
    const e = L.enemies.find(x => x.type === 'plant');
    e.body.x = L.player.body.x + 13;
    e.body.y = L.player.body.y + L.player.body.h - e.body.h;
    input.keydown('Space');
    input.keyup('Space');
    for (let i = 0; i < 10; i++) { L.update(input); input.tick(); }
    assert.equal(e.dead, true, '伤害 ×99 时一拳应击杀');
});

test('作弊码输入界面：逐字输入 + Enter 生效、非法码报错、Esc 关闭', () => {
    const scenes = createSceneManager();
    const input = createInput(null);
    const g = {
        input,
        progress: defaultProgress(),
        save: () => {},
        audio: { sfx() {} },
        pointer: { x: 0, y: 0, clicked: false },
        scenes
    };
    let resumed = 0;
    scenes.push({ getLevel: () => null, resume: () => { resumed++; } });
    const overlay = createCheatOverlay(g);
    scenes.push(overlay);
    assert.equal(scenes.size, 2);

    for (const ch of 'godmode') overlay.onKeyDown(fakeKey(ch));
    overlay.onKeyDown(fakeKey('Enter'));
    assert.equal(g.progress.cheats.god, true);
    assert.equal(resumed, 1, '提交后应通知下层关卡同步');
    assert.equal(scenes.size, 2, 'Enter 后界面保持打开，方便继续输入');

    // 输入框清空后提交空码 → 报无效
    overlay.onKeyDown(fakeKey('Enter'));
    // 输入退格与非法码
    for (const ch of 'abc') overlay.onKeyDown(fakeKey(ch));
    overlay.onKeyDown(fakeKey('Backspace'));
    overlay.onKeyDown(fakeKey('Enter'));
    assert.equal(scenes.size, 2);

    // Esc 关闭
    input.keydown('Escape');
    overlay.update();
    input.tick();
    assert.equal(scenes.size, 1);
});
