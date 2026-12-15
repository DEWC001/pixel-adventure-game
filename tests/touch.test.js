import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/core/input.js';
import { TOUCH_BUTTONS, findTouchButton, createTouchController } from '../src/ui/touch.js';

function center(id) {
    const b = TOUCH_BUTTONS.find(x => x.id === id);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

test('虚拟按键：按下进入按键缓冲，保持按住，松开释放', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    const p = center('right');
    assert.equal(c.start(1, p.x, p.y), 'right');
    assert.equal(input.held.right, true);
    assert.equal(input.axisX(), 1);
    input.tick();
    assert.equal(input.held.right, true, '按住应持续生效');
    c.end(1);
    assert.equal(input.held.right, false);
    assert.equal(input.axisX(), 0);

    const a = center('attack');
    c.start(2, a.x, a.y);
    assert.equal(input.consume('attack'), true, '攻击应是边沿触发 + 缓冲');
    c.end(2);
    input.tick();
    input.tick();
    c.start(3, a.x, a.y);
    input.tick();
    assert.equal(input.wasPressed('attack'), false, 'tick 之后边沿触发应被消耗');
    c.end(3);
});

test('多指：左手方向 + 右手跳跃同时按住，互不影响', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    const r = center('right');
    const j = center('jump');
    c.start(1, r.x, r.y);
    c.start(2, j.x, j.y);
    assert.equal(input.axisX(), 1);
    assert.equal(input.consume('jump'), true);
    c.end(1);
    assert.equal(input.axisX(), 0);
    assert.equal(input.held.jump, true, '松开方向键不应影响跳跃键');
    c.end(2);
    assert.equal(input.held.jump, false);
});

test('键盘来源与触屏来源互不覆盖：松开其一仍算按住', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    input.keydown('KeyD');
    const r = center('right');
    c.start(1, r.x, r.y);
    input.keyup('KeyD');
    assert.equal(input.held.right, true, '键盘松开但手指仍按着');
    c.end(1);
    assert.equal(input.held.right, false);
    // 同一触屏按钮两根手指
    const j = center('jump');
    c.start(1, j.x, j.y);
    c.start(2, j.x, j.y);
    c.end(1);
    assert.equal(input.held.jump, true, '第二根手指还按着跳跃');
    c.end(2);
    assert.equal(input.held.jump, false);
});

test('手指滑动：从方向键滑到另一个键会切换，滑出空白区域松开', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    const l = center('left');
    const r = center('right');
    c.start(1, l.x, l.y);
    assert.equal(input.axisX(), -1);
    c.move(1, r.x, r.y);
    assert.equal(input.held.left, false);
    assert.equal(input.held.right, true);
    assert.equal(input.axisX(), 1);
    c.move(1, 240, 120); // 屏幕中央空白
    assert.equal(input.held.right, false);
    assert.equal(input.axisX(), 0);
    c.move(1, r.x, r.y);
    assert.equal(input.held.right, true, '滑回按钮上重新按下');
    c.end(1);
    assert.equal(input.held.right, false);
});

test('未命中按钮时返回 null（交给菜单/指针处理）；cancelAll 释放所有触点', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    assert.equal(c.start(1, 240, 100), null);
    const a = center('attack');
    const d = center('down');
    c.start(2, a.x, a.y);
    c.start(3, d.x, d.y);
    assert.equal(input.held.attack, true);
    assert.equal(input.held.down, true);
    c.cancelAll();
    assert.equal(input.held.attack, false);
    assert.equal(input.held.down, false);
    assert.equal(c.touchButton.size, 0);
    // 滑出一个未按下的触点不应报错
    assert.doesNotThrow(() => c.move(99, 10, 10));
    assert.doesNotThrow(() => c.end(99));
});

test('虚拟按键布局：不互相重叠，且在 480×272 画面内', () => {
    for (const b of TOUCH_BUTTONS) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 480 && b.y + b.h <= 272, `${b.id} 超出画面`);
    }
    for (let i = 0; i < TOUCH_BUTTONS.length; i++) {
        for (let j = i + 1; j < TOUCH_BUTTONS.length; j++) {
            const a = TOUCH_BUTTONS[i];
            const b = TOUCH_BUTTONS[j];
            const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
            assert.equal(overlap, false, `${a.id} 与 ${b.id} 重叠`);
        }
    }
    // 每个按钮都能被手指中心命中
    for (const b of TOUCH_BUTTONS) {
        assert.equal(findTouchButton(b.x + b.w / 2, b.y + b.h / 2).id, b.id);
    }
});
