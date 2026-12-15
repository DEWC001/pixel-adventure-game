import test from 'node:test';
import assert from 'node:assert/strict';
import { createTilemap, setTile, T } from '../src/engine/tilemap.js';
import { createInput } from '../src/core/input.js';
import { createPlayer, updatePlayer, hurtPlayer, setWeapon, respawn } from '../src/game/player.js';
import { PLAYER } from '../src/data/tuning.js';
import { WEAPONS } from '../src/data/weapons.js';

function flatMap(cols = 200, rows = 14, groundRow = 12) {
    const map = createTilemap(cols, rows);
    for (let x = 0; x < cols; x++) setTile(map, x, groundRow, T.SOLID);
    return map;
}

function makeCtx(map, hooks = {}) {
    return { input: createInput(null), map, movers: [], hooks };
}

function run(p, ctx, frames, each) {
    for (let i = 0; i < frames; i++) {
        if (each) each(i);
        updatePlayer(p, ctx);
        ctx.input.tick();
    }
}

test('单跳高度约 3.5 格（56px），上升约 21 帧', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 10);
    const startY = p.body.y;
    ctx.input.keydown('KeyK');
    let minY = startY;
    let apexFrame = 0;
    for (let i = 0; i < 120; i++) {
        updatePlayer(p, ctx);
        ctx.input.tick();
        if (p.body.y < minY) {
            minY = p.body.y;
            apexFrame = i + 1;
        }
    }
    ctx.input.keyup('KeyK');
    const height = startY - minY;
    assert.ok(height > 52 && height < 62, `单跳高度应在 52~62px，实际 ${height.toFixed(1)}`);
    assert.ok(apexFrame >= 17 && apexFrame <= 25, `上升帧数应在 17~25，实际 ${apexFrame}`);
    assert.equal(p.body.onGround, true, '最后应落回地面');
});

test('松开跳跃键会截断跳高（可变跳高）', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 10);
    const startY = p.body.y;
    ctx.input.keydown('KeyK');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyK');
    let minY = startY;
    run(p, ctx, 60, () => {
        minY = Math.min(minY, p.body.y);
    });
    const height = startY - minY;
    assert.ok(height < 30, `截断后的跳高应明显更低，实际 ${height.toFixed(1)}`);
});

test('二段跳在空中刷新一次跳跃', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 10);
    ctx.input.keydown('KeyK');
    run(p, ctx, 8);
    ctx.input.keyup('KeyK');
    run(p, ctx, 4);
    assert.equal(p.body.onGround, false, '应仍在空中');
    assert.equal(p.jumpsLeft, 1);
    const vyBefore = p.body.vy;
    ctx.input.keydown('KeyK');
    updatePlayer(p, ctx);
    ctx.input.tick();
    assert.ok(p.body.vy < vyBefore, '二段跳应再次获得上升速度');
    assert.equal(p.jumpsLeft, 0);
    ctx.input.keyup('KeyK');
});

test('土狼时间：走出平台后 5 帧内仍可起跳', () => {
    const map = createTilemap(60, 14);
    for (let x = 0; x < 20; x++) setTile(map, x, 12, T.SOLID);
    const ctx = makeCtx(map);
    const p = createPlayer(19 * 16 - 12, 12 * 16 - 24);
    run(p, ctx, 10);
    ctx.input.keydown('KeyD');
    run(p, ctx, 20);
    ctx.input.keyup('KeyD');
    assert.equal(p.body.onGround, false, '应已走出平台');
    assert.ok(p.coyote > 0, '应仍在土狼时间内');
    ctx.input.keydown('KeyK');
    updatePlayer(p, ctx);
    ctx.input.tick();
    assert.equal(p.jumpsLeft, 1, '土狼跳视为地面跳，仍保留一次空中跳');
    ctx.input.keyup('KeyK');
});

test('跳跃缓冲：落地前 5 帧按下跳跃会在落地瞬间起跳', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 8 * 16);
    p.body.onGround = false;
    run(p, ctx, 1);
    let pressed = false;
    let jumpedOnLanding = false;
    let wasOnGround = false;
    for (let i = 0; i < 60; i++) {
        const framesToLand = Math.ceil((12 * 16 - 24 - p.body.y) / Math.max(0.3, -p.body.vy || 0.3));
        if (!pressed && framesToLand <= 3) {
            ctx.input.keydown('KeyK');
            pressed = true;
        }
        const before = p.body.onGround;
        updatePlayer(p, ctx);
        ctx.input.tick();
        if (pressed && !before && p.body.vy < -3) jumpedOnLanding = true;
        wasOnGround = wasOnGround || p.body.onGround;
    }
    ctx.input.keyup('KeyK');
    assert.ok(pressed, '脚本应在落地前按下跳跃');
    assert.ok(wasOnGround, '应已接触地面');
    assert.ok(jumpedOnLanding, '缓冲的跳跃应在落地时触发');
});

test('冲刺：10 帧约 53px，前 8 帧无敌，冷却 24 帧', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 5);
    const startX = p.body.x;
    ctx.input.keydown('KeyL');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.equal(p.state, 'dash');
    for (let i = 0; i < 10; i++) updatePlayer(p, ctx);
    const dist = p.body.x - startX;
    assert.ok(dist > 48 && dist < 60, `冲刺距离应在 48~60px，实际 ${dist.toFixed(1)}`);
    assert.equal(p.invuln >= 0, true);
    // 无敌：冲刺中受击应无效
    const p2 = createPlayer(100, 12 * 16 - 24);
    setWeapon(p2, 'fist');
    run(p2, ctx, 5);
    ctx.input.keydown('KeyL');
    updatePlayer(p2, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.equal(hurtPlayer(p2, ctx.hooks, 1, 0), false, '冲刺前几帧应免疫伤害');
    assert.equal(p2.dashCooldown, PLAYER.dashCooldown);
    // 冷却：冷却结束前不能再冲刺
    run(p2, ctx, 10);
    ctx.input.keydown('KeyL');
    updatePlayer(p2, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.notEqual(p2.state, 'dash', '冷却中不能再次冲刺');
});

test('空中只能冲刺一次，落地后刷新', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 5);
    ctx.input.keydown('KeyK');
    run(p, ctx, 3);
    ctx.input.keydown('KeyL');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.equal(p.state, 'dash');
    assert.equal(p.airDashLeft, 0);
    run(p, ctx, 14);
    // 二段跳延长滞空时间
    ctx.input.keyup('KeyK');
    ctx.input.keydown('KeyK');
    updatePlayer(p, ctx);
    ctx.input.tick();
    run(p, ctx, 12);
    assert.equal(p.body.onGround, false, '应仍在空中');
    assert.equal(p.dashCooldown, 0, '冷却应已结束');
    ctx.input.keydown('KeyL');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.notEqual(p.state, 'dash', '空中第二次冲刺应被拒绝');
    ctx.input.keyup('KeyK');
    run(p, ctx, 120);
    assert.equal(p.body.onGround, true);
    assert.equal(p.airDashLeft, 1, '落地后应刷新空中冲刺');
});

test('连段：连续按下攻击会依次打出三段，最后回到待机', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 5);
    const phases = [];
    ctx.hooks.onAttackStart = (pl, a) => phases.push(a.index);
    for (let i = 0; i < 80; i++) {
        if (i % 3 === 0) {
            ctx.input.keydown('Space');
            updatePlayer(p, ctx);
            ctx.input.tick();
            ctx.input.keyup('Space');
        } else {
            updatePlayer(p, ctx);
            ctx.input.tick();
        }
        if (phases.length >= 3 && p.state === 'idle') break;
    }
    assert.deepEqual(phases.slice(0, 3), [0, 1, 2], `应依次打出 0,1,2 段，实际 ${phases}`);
    assert.equal(p.state, 'idle');
});

test('后摇可用冲刺取消', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    setWeapon(p, 'greatsword');
    run(p, ctx, 5);
    ctx.input.keydown('Space');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('Space');
    run(p, ctx, 8 + 5 + 5);
    assert.equal(p.state, 'attack');
    assert.equal(p.attack.phase, 'recovery');
    ctx.input.keydown('KeyL');
    updatePlayer(p, ctx);
    ctx.input.tick();
    ctx.input.keyup('KeyL');
    assert.equal(p.state, 'dash', '后摇期应可用冲刺取消');
});

test('受击：无敌帧内不再受伤，血量归零死亡，复活后满血', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 5);
    assert.equal(hurtPlayer(p, ctx.hooks, 3, 0), true);
    assert.equal(p.hp, 7);
    assert.equal(hurtPlayer(p, ctx.hooks, 3, 0), false, '无敌帧内不应再次受伤');
    p.invuln = 0;
    assert.equal(hurtPlayer(p, ctx.hooks, 10, 0), true);
    assert.equal(p.dead, true);
    respawn(p, 100, 12 * 16 - 24);
    assert.equal(p.dead, false);
    assert.equal(p.hp, p.maxHp);
});

test('每把武器都有完整的数据定义', () => {
    for (const [id, w] of Object.entries(WEAPONS)) {
        assert.ok(w.combo.length >= 2, `${id} 至少两段连击`);
        assert.ok(w.up && w.down && w.dash, `${id} 缺少上挑 / 下劈 / 冲刺攻击`);
        for (const hit of [...w.combo, w.up, w.down]) {
            assert.ok(hit.startup > 0 && hit.active > 0 && hit.recovery > 0, `${id} 帧数据非法`);
            assert.ok(hit.cancel < hit.recovery, `${id} 取消窗口应在后摇内`);
            assert.ok(hit.box.w > 0 && hit.box.h > 0, `${id} 判定盒非法`);
            assert.ok(hit.vfx && hit.sfx, `${id} 缺少特效或音效名`);
        }
    }
    assert.equal(WEAPONS.fist.durability, Infinity);
});

test('W / ↑ 也能起跳；W 只负责跳，↑ 兼作上挑方向，K 与 W 互不干扰', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 10);
    ctx.input.keydown('KeyW');
    assert.equal(ctx.input.held.jump, true);
    assert.ok(!ctx.input.held.up, 'W 不应触发上挑方向，按住 W 起跳后按攻击仍是普通空中攻击');
    assert.equal(ctx.input.keydown('ArrowUp'), undefined);
    ctx.input.keyup('ArrowUp');
    assert.ok(!ctx.input.held.up);
    ctx.input.keydown('ArrowUp');
    assert.equal(ctx.input.held.up, true, '↑ 兼作上挑方向');
    assert.equal(ctx.input.held.jump, true);
    ctx.input.keyup('ArrowUp');
    updatePlayer(p, ctx);
    ctx.input.tick();
    assert.equal(p.body.onGround, false, '按 W 应起跳');
    assert.ok(p.body.vy < -4, `起跳速度应向上，实际 ${p.body.vy}`);
    // W 与 K 同按时松开其一仍算按住
    ctx.input.keydown('KeyK');
    ctx.input.keyup('KeyW');
    assert.equal(ctx.input.held.jump, true, '仍按住 K，跳键不应视为松开');
    ctx.input.keyup('KeyK');
    assert.equal(ctx.input.held.jump, false);
});

test('空中随时可转向：反向约 5 帧内甩回', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    ctx.input.keydown('KeyD');
    run(p, ctx, 20);
    assert.ok(p.body.vx > 1.5, '应先跑到全速');
    const vxBefore = p.body.vx;
    ctx.input.keydown('KeyK');
    run(p, ctx, 6);
    ctx.input.keyup('KeyD');
    ctx.input.keydown('KeyA');
    updatePlayer(p, ctx);
    ctx.input.tick();
    assert.equal(p.facing, -1, '反向后朝向应立即翻转');
    let frames = 0;
    while (p.body.vx >= 0 && frames < 30) {
        updatePlayer(p, ctx);
        frames++;
    }
    assert.ok(frames <= 8, `从全速正向到反向应在 8 帧内完成，实际 ${frames} 帧（起始 ${vxBefore.toFixed(2)}）`);
});

test('连段每一段都能命中同一目标（每段独立命中集合）', () => {
    const ctx = makeCtx(flatMap());
    const p = createPlayer(100, 12 * 16 - 24);
    run(p, ctx, 5);
    const hits = [];
    ctx.hooks.onHitbox = (player, attack) => {
        attack.hits++;
        if (hits[hits.length - 1] !== attack.index) hits.push(attack.index);
    };
    for (let i = 0; i < 70; i++) {
        if (i % 3 === 0) {
            ctx.input.keydown('Space');
            updatePlayer(p, ctx);
            ctx.input.tick();
            ctx.input.keyup('Space');
        } else {
            updatePlayer(p, ctx);
            ctx.input.tick();
        }
        if (hits.length >= 3) break;
    }
    const unique = [...new Set(hits.slice(0, 3))];
    assert.deepEqual(unique, [0, 1, 2], `同一敌人应能被 0/1/2 三段连续命中，实际命中序列 ${hits}`);
});
