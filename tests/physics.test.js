import test from 'node:test';
import assert from 'node:assert/strict';
import { createTilemap, setTile, T, getTile, solidMask, rectOverlapsTile, spikeRect } from '../src/engine/tilemap.js';
import { createBody, moveBody } from '../src/engine/physics.js';

function flatMap(cols = 40, rows = 12, groundRow = 10) {
    const map = createTilemap(cols, rows);
    for (let x = 0; x < cols; x++) setTile(map, x, groundRow, T.SOLID);
    return map;
}

function makeMover() {
    return { x: 64, y: 100, w: 48, h: 6, dx: 0, dy: 0, originX: 64, originY: 100, ax: 32, ay: 0, period: 240, t: 0, px: 64, py: 100 };
}

function stepMover(mover) {
    mover.t++;
    const phase = Math.sin((mover.t / mover.period) * Math.PI * 2);
    const nx = mover.originX + mover.ax * phase;
    mover.dx = nx - mover.x;
    mover.x = nx;
}

test('角色落到地面并保持站立', () => {
    const map = flatMap();
    const body = createBody(32, 100, 10, 24);
    for (let i = 0; i < 60; i++) {
        body.vy += 0.3;
        moveBody(body, map);
    }
    assert.equal(body.onGround, true);
    assert.equal(body.y + body.h, 10 * 16);
    assert.equal(body.vy, 0);
});

test('墙壁阻挡水平移动，速度被清零', () => {
    const map = flatMap();
    setTile(map, 10, 9, T.SOLID);
    const body = createBody(140, 10 * 16 - 24, 10, 24);
    body.vx = 3;
    let hitWall = 0;
    for (let i = 0; i < 10; i++) {
        body.vy += 0.3;
        moveBody(body, map);
        hitWall = hitWall || body.hitWall;
    }
    assert.equal(hitWall, 1);
    assert.equal(body.vx, 0);
    assert.ok(body.x + body.w <= 10 * 16 + 0.01);
});

test('单向平台：从下方穿过，从上方落下时接住', () => {
    const map = flatMap();
    setTile(map, 5, 6, T.ONEWAY);
    setTile(map, 6, 6, T.ONEWAY);
    const up = createBody(88, 7 * 16, 10, 24);
    up.vy = -5;
    moveBody(up, map);
    assert.equal(up.onGround, false, '向上时应穿过单向平台');
    const down = createBody(88, 4 * 16, 10, 24);
    down.vy = 2;
    for (let i = 0; i < 10; i++) {
        down.vy += 0.3;
        moveBody(down, map);
    }
    assert.equal(down.onGround, true);
    assert.equal(down.y + down.h, 6 * 16);
});

test('下跳期间穿过单向平台', () => {
    const map = flatMap(40, 12, 12);
    setTile(map, 5, 6, T.ONEWAY);
    setTile(map, 6, 6, T.ONEWAY);
    const body = createBody(88, 6 * 16 - 24, 10, 24);
    body.dropTimer = 12;
    for (let i = 0; i < 8; i++) {
        body.vy += 0.3;
        moveBody(body, map);
    }
    assert.equal(body.onGround, false);
    assert.ok(body.y + body.h > 6 * 16);
});

test('天花板阻挡向上移动', () => {
    const map = flatMap();
    for (let x = 4; x < 8; x++) setTile(map, x, 5, T.SOLID);
    const body = createBody(88, 6 * 16, 10, 24);
    body.vy = -6;
    moveBody(body, map);
    assert.equal(body.hitCeil, true);
    assert.equal(body.y, 6 * 16 + 0.001);
});

test('移动平台：落上去后被带着走', () => {
    const map = createTilemap(40, 12);
    const mover = makeMover();
    const body = createBody(80, 60, 10, 24);
    let carried = 0;
    for (let i = 0; i < 80; i++) {
        stepMover(mover);
        body.vy += 0.3;
        moveBody(body, map, [mover]);
        if (body.groundMover === mover) carried++;
    }
    assert.ok(carried > 40, `应大部分时间站在平台上，实际 ${carried}`);
    assert.ok(body.x !== 80, '应随平台水平移动');
});

test('关卡边界：左右是墙、底部是深渊、顶部开放', () => {
    const map = flatMap();
    assert.equal(getTile(map, -1, 3), T.SOLID);
    assert.equal(getTile(map, 40, 3), T.SOLID);
    assert.equal(getTile(map, 5, 12), T.EMPTY);
    assert.equal(getTile(map, 5, -1), T.EMPTY);
});

test('自动拼接掩码与尖刺判定', () => {
    const map = flatMap();
    assert.equal(solidMask(map, 5, 10), 0b1100);
    const body = createBody(80, 10 * 16 - 24 + 6, 10, 24);
    setTile(map, 5, 9, T.SPIKE);
    assert.equal(rectOverlapsTile(map, body, T.SPIKE, spikeRect), true);
    setTile(map, 5, 9, T.EMPTY);
    assert.equal(rectOverlapsTile(map, body, T.SPIKE, spikeRect), false);
});

test('单向平台：从下方起跳能真正穿过（不被平台底面挡住）', () => {
    const map = flatMap();
    for (let x = 4; x < 8; x++) setTile(map, x, 6, T.ONEWAY);
    const body = createBody(80, 7 * 16 + 8, 10, 24); // 头顶已接近平台底面
    body.vy = -5;
    let frames = 0;
    while (body.y + body.h >= 6 * 16 && frames < 30) {
        body.vy = -5; // 持续向上的速度，模拟跳跃上升
        moveBody(body, map);
        frames++;
    }
    assert.ok(body.y + body.h < 6 * 16, `应穿到平台上方，实际底部 ${(body.y + body.h).toFixed(1)}（${frames} 帧）`);
    assert.equal(body.hitCeil, false);
});

test('单向平台：侧向移动不会被平台边缘挡住', () => {
    const map = flatMap();
    setTile(map, 8, 6, T.ONEWAY);
    const body = createBody(100, 6 * 16 - 10, 10, 24); // 身体与平台同一行
    body.vx = 2;
    for (let i = 0; i < 26; i++) {
        body.vy = 0;
        moveBody(body, map);
    }
    assert.ok(body.x > 8 * 16 + 16, `应穿过平台所在列，实际 x=${body.x}`);
    assert.equal(body.hitWall, 0);
});

test('单向平台：从上方落下仍被接住，且落地后能站稳', () => {
    const map = flatMap();
    for (let x = 4; x < 8; x++) setTile(map, x, 6, T.ONEWAY);
    const body = createBody(80, 4 * 16, 10, 24);
    body.vy = 1;
    let landed = false;
    for (let i = 0; i < 20; i++) {
        body.vy = Math.min(body.vy + 0.3, 6);
        moveBody(body, map);
        if (body.landed) landed = true;
    }
    assert.ok(landed);
    assert.equal(body.onGround, true);
    assert.equal(body.y + body.h, 6 * 16);
});

test('竖向移动平台：上升与下降全程都站着，不会掉下去（回归：下降半周期必掉）', () => {
    const map = createTilemap(40, 24);
    const mover = { x: 100, y: 150, w: 48, h: 6, dx: 0, dy: 0, originX: 100, originY: 150, ax: 0, ay: -48, period: 160, t: 0, px: 100, py: 150 };
    const body = createBody(112, 120, 10, 24);
    let landed = false;
    let riding = 0;
    let lostAfterLand = 0;
    let sawDescend = false;
    for (let i = 0; i < 330; i++) {
        mover.t++;
        const phase = Math.sin((mover.t / mover.period) * Math.PI * 2);
        const ny = mover.originY + mover.ay * phase;
        mover.dy = ny - mover.y;
        mover.x = mover.originX;
        mover.y = ny;
        if (mover.dy > 0.5) sawDescend = true;
        body.vy = Math.min(body.vy + 0.34, 5.2);
        moveBody(body, map, [mover]);
        if (body.groundMover === mover) {
            landed = true;
            riding++;
            assert.ok(Math.abs(body.y + body.h - mover.y) < 1e-6, '脚底应贴住平台顶面');
        } else if (landed) {
            lostAfterLand++;
        }
    }
    assert.ok(sawDescend, '应经历平台下降阶段');
    assert.ok(landed, '应先落到平台上');
    assert.equal(lostAfterLand, 0, `落上后不应脱离平台，实际脱离 ${lostAfterLand} 帧`);
    assert.ok(riding > 280, `应在平台上停留绝大部分时间，实际 ${riding} 帧`);
});

test('移动平台：平台正在下降时从上方落下仍能接住', () => {
    const map = createTilemap(40, 24);
    const mover = { x: 100, y: 150, w: 48, h: 6, dx: 0, dy: 0, originX: 100, originY: 150, ax: 0, ay: -48, period: 160, t: 40, px: 100, py: 150 };
    // 让平台先按 40 帧推进到下降段
    for (let i = 0; i <= 40; i++) {
        mover.t++;
        const phase = Math.sin((mover.t / mover.period) * Math.PI * 2);
        const ny = mover.originY + mover.ay * phase;
        mover.dy = ny - mover.y;
        mover.y = ny;
    }
    assert.ok(mover.dy > 0.5, '平台应处于下降段');
    const body = createBody(112, mover.y - 24 - 12, 10, 24);
    let landFrame = -1;
    let lost = 0;
    for (let i = 0; i < 80; i++) {
        mover.t++;
        const phase = Math.sin((mover.t / mover.period) * Math.PI * 2);
        const ny = mover.originY + mover.ay * phase;
        mover.dy = ny - mover.y;
        mover.y = ny;
        body.vy = Math.min(body.vy + 0.34, 5.2);
        moveBody(body, map, [mover]);
        if (body.groundMover === mover && landFrame < 0) landFrame = i;
        else if (landFrame >= 0 && body.groundMover !== mover) lost++;
    }
    assert.ok(landFrame >= 0 && landFrame < 20, `应在 20 帧内落到下降中的平台，实际第 ${landFrame} 帧`);
    assert.equal(lost, 0, '落到下降中的平台后不应再脱离');
});
