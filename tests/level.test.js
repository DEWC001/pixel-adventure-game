import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, validateAllLevels, getLevelIndex, getLevelById } from '../src/data/levels/index.js';
import { parseLevel } from '../src/data/levels/parse.js';
import { createLevelBuilder, validateLevel } from '../src/data/levels/builder.js';
import { createLevelRuntime } from '../src/game/level.js';
import { createInput } from '../src/core/input.js';
import { TILE } from '../src/core/constants.js';

test('全部关卡结构校验通过', () => {
    const results = validateAllLevels();
    for (const r of results) assert.deepEqual(r.errors, [], `${r.id}: ${r.errors.join('; ')}`);
    assert.ok(LEVELS.length >= 1);
    assert.equal(getLevelIndex(LEVELS[0].id), 0);
});

test('1-1 包含出生点、3 个检查点、3 枚水晶与终点', () => {
    const def = LEVELS.find(l => l.id === '1-1');
    const data = parseLevel(def);
    assert.ok(data.spawn);
    assert.equal(data.checkpoints.length, 3);
    assert.equal(data.crystals.length, 3);
    assert.ok(data.goal);
    assert.ok(data.enemies.length >= 10);
    assert.ok(data.coins.length >= 30);
    assert.equal(data.map.cols, def.cols);
});

test('校验器能发现常见错误', () => {
    const bad = createLevelBuilder({ id: 'x', name: 'x', chapter: 1, theme: 'forest', cols: 20, height: 10 });
    bad.floor(0, 20, 8);
    const d = bad.build();
    const errors = validateLevel(d);
    assert.ok(errors.some(e => e.includes('出生点')));
    assert.ok(errors.some(e => e.includes('水晶数量')));
    assert.ok(errors.some(e => e.includes('终点')));
    const bad2 = createLevelBuilder({ id: 'y', name: 'y', chapter: 1, theme: 'forest', cols: 20, height: 10 });
    bad2.floor(0, 20, 8);
    bad2.spawn(2, 7);
    bad2.goal(18, 7);
    bad2.crystal(5, 6);
    bad2.enemy('slime', 9, 7);
    bad2.enemy('slime', 11, 3);
    const e2 = validateLevel(bad2.build());
    assert.ok(e2.some(e => e.includes('脚下没有地面')), '悬空敌人应被指出');
    assert.throws(() => bad2.set(99, 0, 'o'), /越界/);
});

function makeRuntime(def, on = {}) {
    const input = createInput(null);
    const L = createLevelRuntime(def, { on, seed: 3 });
    return { L, input };
}

test('关卡运行时：静止 300 帧不报错，玩家站在地面上', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    for (let i = 0; i < 300; i++) {
        L.update(input);
        input.tick();
    }
    assert.equal(L.state, 'playing');
    assert.equal(L.player.body.onGround, true);
    assert.equal(L.player.hp, L.player.maxHp);
    assert.equal(L.time, 300);
});

test('走到终点触发通关事件', () => {
    const events = [];
    const { L, input } = makeRuntime(LEVELS[0], { clear: () => events.push('clear') });
    for (let i = 0; i < 30; i++) {
        L.update(input);
        input.tick();
    }
    const g = L.goal;
    L.player.body.x = g.x + 10;
    L.player.body.y = g.y - 30;
    L.player.body.px = L.player.body.x;
    L.player.body.py = L.player.body.y;
    L.update(input);
    assert.equal(L.state, 'cleared');
    assert.deepEqual(events, ['clear']);
});

test('掉出地图会死亡并在检查点复活', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    const events = [];
    L.on.death = () => events.push('death');
    L.on.respawn = () => events.push('respawn');
    for (let i = 0; i < 10; i++) {
        L.update(input);
        input.tick();
    }
    L.player.body.y = L.pixelHeight + 100;
    L.update(input);
    assert.equal(L.player.dead, true);
    for (let i = 0; i < 200; i++) {
        L.update(input);
        input.tick();
    }
    assert.equal(L.player.dead, false);
    assert.equal(L.player.hp, L.player.maxHp);
    assert.deepEqual(events, ['death', 'respawn']);
    assert.equal(L.deaths, 1);
});

test('激活检查点会回满血并更新复活点', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    const events = [];
    L.on.checkpoint = () => events.push('checkpoint');
    for (let i = 0; i < 10; i++) {
        L.update(input);
        input.tick();
    }
    const c = L.checkpoints[0];
    L.player.hp = 3;
    L.player.body.x = c.x - 5;
    L.player.body.y = c.y - 24;
    L.player.body.px = L.player.body.x;
    L.player.body.py = L.player.body.y;
    L.update(input);
    assert.equal(c.active, true);
    assert.equal(L.player.hp, L.player.maxHp);
    assert.deepEqual(events, ['checkpoint']);
});

test('攻击命中敌人造成伤害并计入连击', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    const e = L.enemies[0];
    // 把敌人搬到玩家面前
    for (let i = 0; i < 10; i++) {
        L.update(input);
        input.tick();
    }
    e.body.x = L.player.body.x + 14;
    e.body.y = L.player.body.y + L.player.body.h - e.body.h;
    e.hitstun = 999;
    const hpBefore = e.hp;
    input.keydown('Space');
    input.keyup('Space');
    for (let i = 0; i < 12; i++) {
        L.update(input);
        input.tick();
    }
    assert.ok(e.hp < hpBefore, '敌人应受到伤害');
    assert.ok(L.player.comboHits >= 1);
});

test('顿帧期间世界暂停但粒子与特效继续', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    for (let i = 0; i < 5; i++) {
        L.update(input);
        input.tick();
    }
    L.hitstop = 5;
    const particle = L.particles.spawn({ x: 0, y: 0, life: 100, color: '#fff' });
    const x = L.player.body.x;
    input.keydown('KeyD');
    L.update(input);
    assert.equal(L.player.body.x, x, '顿帧期间玩家不应移动');
    assert.equal(L.hitstop, 4);
    assert.equal(particle.t, 1, '粒子应继续更新');
});

test('连段对同一敌人打出多段伤害（回归：第 2、3 段被去重吞掉）', () => {
    const { L, input } = makeRuntime(LEVELS[0]);
    for (let i = 0; i < 20; i++) {
        L.update(input);
        input.tick();
    }
    L.player.god = true;
    const e = L.enemies.find(x => x.type === 'charger') || L.enemies[0];
    e.hp = 30;
    e.maxHp = 30;
    for (let i = 0; i < 90; i++) {
        e.body.x = L.player.body.x + 13;
        e.body.y = L.player.body.y + L.player.body.h - e.body.h;
        e.body.px = e.body.x;
        e.body.py = e.body.y;
        if (i % 4 === 0) input.keydown('Space');
        L.update(input);
        input.tick();
        if (i % 4 === 3) input.keyup('Space');
    }
    const dealt = 30 - e.hp;
    assert.ok(dealt >= 5, `连续攻击应造成多段伤害，实际只掉了 ${dealt} 血`);
    assert.ok(L.player.comboHits >= 4, `连击数应累计，实际 ${L.player.comboHits}`);
});

test('落在弹簧上会弹起并记录动画（回归：场景回调在弹簧处抛错导致整局冻结）', () => {
    const events = [];
    const { L, input } = makeRuntime(LEVELS[0], { spring: () => events.push('spring') });
    for (let i = 0; i < 10; i++) {
        L.update(input);
        input.tick();
    }
    // 1-1 的弹簧在 (109, 14)，把玩家放到它正上方落下
    const b = L.player.body;
    b.x = 109 * 16 + 3;
    b.y = 12 * 16 - 24;
    b.px = b.x;
    b.py = b.y;
    b.vx = 0;
    b.vy = 0;
    b.onGround = false;
    let bounced = false;
    for (let i = 0; i < 60; i++) {
        L.update(input);
        input.tick();
        if (events.length > 0 && L.player.body.vy < -6) bounced = true;
    }
    assert.deepEqual(events, ['spring']);
    assert.ok(bounced, '应获得向上弹射速度');
    assert.ok(L.springAnim, '应记录弹簧动画位置');
    assert.equal(L.springAnim.tx, 109);
});

test('关卡内真实竖向移动平台（1-2 电梯）：站上去 200 帧不脱落', () => {
    const def12 = getLevelById('1-2');
    const input = createInput(null);
    const L = createLevelRuntime(def12, {});
    for (let i = 0; i < 5; i++) { L.update(input); input.tick(); }
    const mover = L.movers[0];
    const b = L.player.body;
    b.x = mover.x + 12;
    b.y = mover.y - 24 - 4;
    b.px = b.x;
    b.py = b.y;
    b.vx = 0;
    b.vy = 0;
    b.onGround = false;
    let landed = false;
    let riding = 0;
    let lost = 0;
    for (let i = 0; i < 200; i++) {
        L.update(input);
        input.tick();
        if (L.player.body.groundMover === mover) {
            landed = true;
            riding++;
        } else if (landed) {
            lost++;
        }
    }
    assert.ok(landed, '应落到电梯上');
    assert.equal(lost, 0, `电梯上不应脱离，实际脱离 ${lost} 帧`);
    assert.ok(riding > 180, `应在电梯上停留绝大部分时间，实际 ${riding} 帧`);
});

test('Boss 战期间玩家被关在竞技场内，往左走不会跑出屏幕', () => {
    const def23 = getLevelById('2-3');
    const { L, input } = makeRuntime(def23);
    for (let i = 0; i < 5; i++) { L.update(input); input.tick(); }
    // 传送到竞技场入口触发 Boss
    const b = L.player.body;
    b.x = 144 * 16;
    b.y = 16 * 16 - 24;
    b.px = b.x;
    b.py = b.y;
    b.vx = 0;
    b.vy = 0;
    L.player.god = true;
    L.update(input);
    assert.ok(L.boss && L.boss.active, '应触发 Boss 战');
    const left = L.arena.left;
    const right = L.arena.right;
    // 一直往左走 180 帧
    input.keydown('KeyA');
    let minX = Infinity;
    for (let i = 0; i < 180; i++) {
        L.update(input);
        input.tick();
        minX = Math.min(minX, L.player.body.x);
    }
    assert.ok(minX >= left, `玩家不应越过竞技场左边界，实际最小 x=${minX}（边界 ${left}）`);
    assert.ok(Math.abs(L.player.body.x - (left + 1)) < 0.5, `应被卡在左缘，实际 x=${L.player.body.x}`);
    // 一直往右走也不能越过右边
    input.keyup('KeyA');
    input.keydown('KeyD');
    for (let i = 0; i < 400; i++) {
        L.update(input);
        input.tick();
        assert.ok(L.player.body.x <= right - L.player.body.w, '不应越过竞技场右边界');
    }
    void b;
});
