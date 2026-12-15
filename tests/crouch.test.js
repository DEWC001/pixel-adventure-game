import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/core/input.js';
import { createPlayer, updatePlayer } from '../src/game/player.js';
import { createTilemap, setTile, T } from '../src/engine/tilemap.js';
import { PLAYER } from '../src/data/tuning.js';
import { getLevelById } from '../src/data/levels/index.js';
import { createLevelRuntime } from '../src/game/level.js';

function tunnelMap() {
    // 地面顶行 16，顶盖 13~14 行，通道只有第 15 行（16px）
    const map = createTilemap(60, 20);
    for (let x = 0; x < 60; x++) setTile(map, x, 16, T.SOLID);
    for (let x = 20; x < 32; x++) {
        setTile(map, x, 13, T.SOLID);
        setTile(map, x, 14, T.SOLID);
    }
    return map;
}

function makePlayer(map, x, y) {
    const p = createPlayer(x, y);
    const input = createInput(null);
    const ctx = { input, map, movers: [], hooks: {} };
    return { p, input, ctx };
}

function run(p, ctx, frames) {
    for (let i = 0; i < frames; i++) {
        updatePlayer(p, ctx);
        ctx.input.tick();
    }
}

test('按住下键蹲伏：碰撞盒从 24 缩到 14，松开恢复', () => {
    const map = createTilemap(60, 20);
    for (let x = 0; x < 60; x++) setTile(map, x, 16, T.SOLID);
    const { p, input, ctx } = makePlayer(map, 100, 16 * 16 - 24);
    run(p, ctx, 10);
    assert.equal(p.body.h, 24);
    input.keydown('KeyS');
    run(p, ctx, 3);
    assert.equal(p.crouched, true);
    assert.equal(p.body.h, PLAYER.crouchH);
    assert.equal(p.body.y + p.body.h, 16 * 16, '脚底位置不变');
    assert.equal(p.state, 'crouch');
    input.keyup('KeyS');
    run(p, ctx, 3);
    assert.equal(p.crouched, false);
    assert.equal(p.body.h, 24);
    assert.equal(p.body.y + p.body.h, 16 * 16);
});

test('低洞：站着进不去，蹲下能钻过去，出来后自动站起', () => {
    const map = tunnelMap();
    // 先站着往里走
    const a = makePlayer(map, 15 * 16, 16 * 16 - 24);
    a.input.keydown('KeyD');
    run(a.p, a.ctx, 90);
    assert.ok(a.p.body.x < 20 * 16, `站立应被顶盖挡住，实际 x=${a.p.body.x}`);
    // 按住下蹲再走
    const b = makePlayer(map, 15 * 16, 16 * 16 - 24);
    b.input.keydown('KeyS');
    b.input.keydown('KeyD');
    run(b.p, b.ctx, 420);
    assert.ok(b.p.body.x > 32 * 16, `下蹲应能穿过低洞，实际 x=${b.p.body.x}`);
    // 松开下蹲键后自动站起
    b.input.keyup('KeyS');
    run(b.p, b.ctx, 5);
    assert.equal(b.p.body.h, 24);
    assert.equal(b.p.crouched, false);
});

test('顶盖下无法站起时保持蹲伏（不会顶穿天花板）', () => {
    const map = tunnelMap();
    const { p, input, ctx } = makePlayer(map, 25 * 16, 16 * 16 - 24);
    input.keydown('KeyS');
    run(p, ctx, 5);
    assert.equal(p.body.h, PLAYER.crouchH);
    input.keyup('KeyS');
    run(p, ctx, 5);
    assert.equal(p.crouched, true, '头顶被挡时应保持蹲伏');
    assert.equal(p.body.h, PLAYER.crouchH);
    assert.equal(p.body.y + p.body.h, 16 * 16);
});

test('蹲着也能起跳；洞里跳不高但不会被顶穿', () => {
    const map = tunnelMap();
    const { p, input, ctx } = makePlayer(map, 25 * 16, 16 * 16 - 24);
    input.keydown('KeyS');
    run(p, ctx, 5);
    input.keydown('KeyK');
    run(p, ctx, 20);
    assert.ok(p.body.y + p.body.h <= 16 * 16, '起跳后身体仍在通道内');
    assert.ok(p.body.y + p.body.h >= 15 * 16, '不会穿过顶盖');
});

test('下蹲 + 冲刺 = 滑铲：保持 14px 高度快速通过低洞', () => {
    const map = tunnelMap();
    const { p, input, ctx } = makePlayer(map, 15 * 16, 16 * 16 - 24);
    input.keydown('KeyS');
    input.keydown('KeyD');
    run(p, ctx, 3);
    input.keydown('KeyL');
    run(p, ctx, 12);
    assert.equal(p.state === 'dash' || p.state === 'dashEnd' || p.state === 'crouch', true);
    assert.equal(p.body.h, PLAYER.crouchH, '滑铲时仍是蹲姿高度');
    run(p, ctx, 60);
    assert.ok(p.body.x > 20 * 16, `应已滑进低洞，实际 x=${p.body.x}`);
});

test('2-1 主路低洞：下蹲能过，站着会被挡住', () => {
    const def = getLevelById('2-1');
    // 蹲下通过
    {
        const input = createInput(null);
        const L = createLevelRuntime(def, {});
        for (let i = 0; i < 5; i++) { L.update(input); input.tick(); }
        const b = L.player.body;
        b.x = 112 * 16;
        b.y = 18 * 16 - 24;
        b.px = b.x;
        b.py = b.y;
        b.vx = 0;
        b.vy = 0;
        b.onGround = true;
        input.keydown('KeyS');
        input.keydown('KeyD');
        let sawCrouch = false;
        for (let i = 0; i < 260; i++) {
            L.update(input);
            input.tick();
            if (L.player.body.x > 116 * 16 && L.player.body.x < 125 * 16) {
                assert.equal(L.player.body.h, PLAYER.crouchH, '洞内应保持蹲姿');
                sawCrouch = true;
            }
        }
        assert.ok(L.player.body.x > 125 * 16, `下蹲应穿过 2-1 低洞，实际 x=${(L.player.body.x / 16).toFixed(1)} 格`);
        assert.ok(sawCrouch, '应确实进入过低洞');
    }
    // 站立被挡
    {
        const input = createInput(null);
        const L = createLevelRuntime(def, {});
        for (let i = 0; i < 5; i++) { L.update(input); input.tick(); }
        const b = L.player.body;
        b.x = 112 * 16;
        b.y = 18 * 16 - 24;
        b.px = b.x;
        b.py = b.y;
        b.vx = 0;
        b.vy = 0;
        b.onGround = true;
        input.keydown('KeyD');
        for (let i = 0; i < 260; i++) { L.update(input); input.tick(); }
        assert.ok(L.player.body.x < 118 * 16, `站立应被顶盖挡住，实际 x=${(L.player.body.x / 16).toFixed(1)} 格`);
    }
});
