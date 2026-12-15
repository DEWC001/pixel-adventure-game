import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/core/input.js';
import { TOUCH_BUTTONS, findTouchButton, createTouchController, JOY_HOME, JOY_RADIUS, JOY_ZONE } from '../src/ui/touch.js';

function center(id) {
    const b = TOUCH_BUTTONS.find(x => x.id === id);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

function joy(dx, dy) {
    return { x: JOY_HOME.x + dx * JOY_RADIUS, y: JOY_HOME.y + dy * JOY_RADIUS };
}

test('右下四个动作键大小统一，全部收在右下角区域（不遮挡画面中部）', () => {
    const actionButtons = TOUCH_BUTTONS.filter(b => ['attack', 'jump', 'dash', 'potion'].includes(b.id));
    assert.equal(actionButtons.length, 4);
    const size = actionButtons[0].w;
    for (const b of actionButtons) {
        assert.equal(b.w, size, `${b.id} 宽度应统一`);
        assert.equal(b.h, size, `${b.id} 高度应统一`);
        assert.ok(b.x >= 480 * 0.75, `${b.id} 应位于屏幕右侧`);
        assert.ok(b.y >= 272 * 0.6, `${b.id} 应位于右下角`);
        assert.ok(b.x + b.w <= 480 && b.y + b.h <= 272, `${b.id} 超出画面`);
    }
    for (let i = 0; i < TOUCH_BUTTONS.length; i++) {
        for (let j = i + 1; j < TOUCH_BUTTONS.length; j++) {
            const a = TOUCH_BUTTONS[i];
            const b = TOUCH_BUTTONS[j];
            const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
            assert.equal(overlap, false, `${a.id} 与 ${b.id} 重叠`);
        }
    }
    for (const b of TOUCH_BUTTONS) {
        assert.equal(findTouchButton(b.x + b.w / 2, b.y + b.h / 2).id, b.id);
    }
});

test('摇杆：左下区域任意触点开始，左右推动映射到移动并保持，松手清零', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    assert.equal(c.start(1, JOY_HOME.x, JOY_HOME.y), 'joystick');
    assert.equal(c.joystick.touchId, 1);
    // 往右推
    let p = joy(1, 0);
    c.move(1, p.x, p.y);
    assert.equal(input.axisX(), 1);
    assert.ok(!input.held.down);
    input.tick();
    assert.equal(input.axisX(), 1, '保持推动持续生效');
    // 往左推
    p = joy(-1, 0);
    c.move(1, p.x, p.y);
    assert.equal(input.axisX(), -1);
    // 回到中心（死区）→ 松开
    c.move(1, JOY_HOME.x + 2, JOY_HOME.y - 2);
    assert.equal(input.axisX(), 0);
    assert.equal(input.held.left, false);
    // 松手
    c.end(1);
    assert.equal(c.joystick.touchId, null);
});

test('摇杆：推下 = 下蹲 / 下穿，斜下推 = 边走边蹲，推上 = 上挑方向', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    c.start(2, 60, 210);
    let p = joy(0, 1);
    c.move(2, p.x, p.y);
    assert.equal(input.held.down, true);
    assert.equal(input.axisX(), 0);
    // 斜下 45°（dx 0.7, dy 1）→ 右下 + 蹲
    p = joy(0.7, 1);
    c.move(2, p.x, p.y);
    assert.equal(input.held.down, true);
    assert.equal(input.axisX(), 1);
    // 推上
    p = joy(0, -1);
    c.move(2, p.x, p.y);
    assert.equal(input.held.down, false);
    assert.equal(input.held.up, true);
    assert.equal(input.axisX(), 0);
    c.end(2);
    assert.equal(input.held.up, false);
    assert.equal(input.held.down, false);
    assert.equal(input.held.right, false);
});

test('摇杆与右侧按钮多指并用：左手移动 + 右手跳跃/攻击互不影响', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    c.start(1, 70, 205);
    let p = joy(1, 0);
    c.move(1, p.x, p.y);
    const j = center('jump');
    assert.equal(c.start(2, j.x, j.y), 'jump');
    assert.equal(input.axisX(), 1);
    assert.equal(input.consume('jump'), true, '跳跃是边沿触发 + 缓冲');
    c.end(2);
    assert.equal(input.held.jump, false);
    assert.equal(input.axisX(), 1, '松开跳键不影响摇杆');
    c.end(1);
    assert.equal(input.axisX(), 0);
});

test('摇杆与键盘来源互不覆盖；同一按钮两指按住；滑动切换；cancelAll 全清', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    input.keydown('KeyA');
    c.start(1, 70, 205);
    c.move(1, JOY_HOME.x - JOY_RADIUS, JOY_HOME.y);
    input.keyup('KeyA');
    assert.equal(input.held.left, true, '键盘松开但摇杆仍推左');
    c.end(1);
    assert.equal(input.held.left, false);

    const j = center('jump');
    c.start(1, j.x, j.y);
    c.start(2, j.x, j.y);
    c.end(1);
    assert.equal(input.held.jump, true, '第二根手指还按着');
    c.end(2);
    assert.equal(input.held.jump, false);

    // 按钮之间滑动
    const a = center('attack');
    const d = center('dash');
    c.start(3, a.x, a.y);
    c.move(3, d.x, d.y);
    assert.equal(input.held.attack, false);
    assert.equal(input.held.dash, true);
    // cancelAll
    c.move(5 * 0 + 70, 205, 205); // 未按下的触点移动不报错
    c.start(4, 70, 205);
    c.move(4, JOY_HOME.x + JOY_RADIUS, JOY_HOME.y);
    assert.equal(input.held.right, true);
    c.cancelAll();
    assert.equal(input.held.right, false);
    assert.equal(input.held.dash, false);
    assert.equal(c.joystick.touchId, null);
    assert.equal(c.touchButton.size, 0);
});

test('未命中任何控件返回 null（交给菜单/指针）；第二个触点在摇杆占用时不会抢走摇杆', () => {
    const input = createInput(null);
    const c = createTouchController(input);
    assert.equal(c.start(1, 240, 100), null, '屏幕中部应交给指针');
    assert.ok(JOY_ZONE.xMax < 240);
    assert.equal(c.start(2, 70, 205), 'joystick');
    c.move(2, JOY_HOME.x + JOY_RADIUS, JOY_HOME.y);
    assert.equal(input.held.right, true);
    assert.equal(c.start(3, 90, 220), null, '摇杆占用期间第二个触点在左下区不抢摇杆');
    c.end(3);
    assert.equal(input.held.right, true);
    c.end(2);
    assert.equal(input.held.right, false);
    assert.doesNotThrow(() => c.move(99, 10, 10));
    assert.doesNotThrow(() => c.end(99));
});
