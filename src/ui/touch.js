// 触屏虚拟控制：左下摇杆（移动 / 推下蹲 / 推上上挑）+ 右下四键（统一大小 2×2）+ 右上暂停
import { VIEW_W, VIEW_H } from '../core/constants.js';

/** 右下四个动作按钮：统一 46×46，2×2 排列在右下角，避免遮挡画面 */
const BTN = 46;
const BTN_GAP = 4;
const GRID_X = VIEW_W - 4 - BTN * 2 - BTN_GAP;
const GRID_Y = VIEW_H - 4 - BTN * 2 - BTN_GAP;

export const TOUCH_BUTTONS = [
    { id: 'dash', x: GRID_X, y: GRID_Y, w: BTN, h: BTN, label: '冲', actions: ['dash'], color: '#2196f3' },
    { id: 'potion', x: GRID_X + BTN + BTN_GAP, y: GRID_Y, w: BTN, h: BTN, label: '药', actions: ['potion'], color: '#ff9800' },
    { id: 'jump', x: GRID_X, y: GRID_Y + BTN + BTN_GAP, w: BTN, h: BTN, label: '跳', actions: ['jump'], color: '#4caf50' },
    { id: 'attack', x: GRID_X + BTN + BTN_GAP, y: GRID_Y + BTN + BTN_GAP, w: BTN, h: BTN, label: '攻', actions: ['attack'], color: '#ff5a5a' },
    { id: 'pause', x: VIEW_W - 30, y: 28, w: 24, h: 24, label: 'Ⅱ', actions: ['pause'], color: '#b0bec5' }
];

const SLOP = 5; // 手指比鼠标粗，热区外扩

/** 摇杆：触摸区域在左下（以触点为圆心浮现），最大位移与判定阈值 */
export const JOY_ZONE = { xMax: 200, yMin: 120 };
export const JOY_RADIUS = 26;
export const JOY_THRESHOLDS = { dead: 0.25, left: -0.35, right: 0.35, down: 0.42, up: -0.6 };
/** 未触摸时显示的摇杆底座位置 */
export const JOY_HOME = { x: 62, y: 204 };

export function findTouchButton(x, y, buttons = TOUCH_BUTTONS) {
    for (let i = buttons.length - 1; i >= 0; i--) {
        const b = buttons[i];
        if (x >= b.x - SLOP && x <= b.x + b.w + SLOP && y >= b.y - SLOP && y <= b.y + b.h + SLOP) return b;
    }
    return null;
}

function buttonById(id, buttons = TOUCH_BUTTONS) {
    for (const b of buttons) if (b.id === id) return b;
    return null;
}

export function inJoystickZone(x, y, zone = JOY_ZONE) {
    return x <= zone.xMax && y >= zone.yMin;
}

/**
 * 多指触控控制器：
 * - 左下区域任意触点 → 摇杆（方向 → left/right/down/up 动作），以触点为圆心
 * - 右下四个按钮 → 按下/松开动作，手指在按钮间滑动会切换
 * - 同一按钮 / 摇杆被多指按住时各自独立；未命中任何控件返回 null（交给指针/菜单）
 */
export function createTouchController(input, buttons = TOUCH_BUTTONS) {
    const touchButton = new Map(); // touchId -> buttonId | null
    const counts = new Map(); // buttonId -> 按住它的触点数
    const joystick = { touchId: null, originX: 0, originY: 0, dx: 0, dy: 0, actions: new Set() };
    let debugSeq = 9000;

    function pressButton(touchId, buttonId) {
        const b = buttonById(buttonId, buttons);
        if (!b) return;
        counts.set(buttonId, (counts.get(buttonId) || 0) + 1);
        for (const action of b.actions) input.pressAction(action, `touch${touchId}`);
    }

    function releaseButton(touchId, buttonId) {
        const b = buttonById(buttonId, buttons);
        if (!b) return;
        const count = counts.get(buttonId) || 0;
        if (count <= 1) counts.delete(buttonId);
        else counts.set(buttonId, count - 1);
        for (const action of b.actions) input.releaseAction(action, `touch${touchId}`);
    }

    function applyJoystick(x, y) {
        let vx = x - joystick.originX;
        let vy = y - joystick.originY;
        const len = Math.hypot(vx, vy);
        if (len > JOY_RADIUS) {
            vx = (vx / len) * JOY_RADIUS;
            vy = (vy / len) * JOY_RADIUS;
        }
        const norm = Math.hypot(vx, vy) / JOY_RADIUS;
        if (norm < JOY_THRESHOLDS.dead) {
            vx = 0;
            vy = 0;
        }
        joystick.dx = vx / JOY_RADIUS;
        joystick.dy = vy / JOY_RADIUS;

        const want = new Set();
        if (joystick.dx < JOY_THRESHOLDS.left) want.add('left');
        if (joystick.dx > JOY_THRESHOLDS.right) want.add('right');
        if (joystick.dy > JOY_THRESHOLDS.down) want.add('down');
        if (joystick.dy < JOY_THRESHOLDS.up) want.add('up');
        const source = `joy${joystick.touchId}`;
        for (const action of [...joystick.actions]) {
            if (!want.has(action)) {
                input.releaseAction(action, source);
                joystick.actions.delete(action);
            }
        }
        for (const action of want) {
            if (!joystick.actions.has(action)) {
                input.pressAction(action, source);
                joystick.actions.add(action);
            }
        }
    }

    function releaseJoystick() {
        if (joystick.touchId === null) return;
        const source = `joy${joystick.touchId}`;
        for (const action of [...joystick.actions]) input.releaseAction(action, source);
        joystick.actions.clear();
        joystick.touchId = null;
        joystick.dx = 0;
        joystick.dy = 0;
    }

    const controller = {
        touchButton,
        counts,
        joystick,
        /** 触点按下：按钮 → 按钮 id；左下区域 → 'joystick'；其余返回 null */
        start(touchId, x, y) {
            const b = findTouchButton(x, y, buttons);
            if (b) {
                touchButton.set(touchId, b.id);
                pressButton(touchId, b.id);
                return b.id;
            }
            if (joystick.touchId === null && inJoystickZone(x, y)) {
                joystick.touchId = touchId;
                joystick.originX = x;
                joystick.originY = y;
                joystick.dx = 0;
                joystick.dy = 0;
                joystick.actions.clear();
                touchButton.set(touchId, null);
                return 'joystick';
            }
            return null;
        },
        /** 触点滑动：摇杆更新方向；按钮之间切换或滑出松开 */
        move(touchId, x, y) {
            if (joystick.touchId === touchId) {
                applyJoystick(x, y);
                return;
            }
            if (!touchButton.has(touchId)) return;
            const b = findTouchButton(x, y, buttons);
            const next = b ? b.id : null;
            const cur = touchButton.get(touchId);
            if (next === cur) return;
            if (cur) releaseButton(touchId, cur);
            touchButton.set(touchId, next);
            if (next) pressButton(touchId, next);
        },
        /** 触点抬起 */
        end(touchId) {
            if (joystick.touchId === touchId) {
                releaseJoystick();
                touchButton.delete(touchId);
                return;
            }
            if (!touchButton.has(touchId)) return;
            const cur = touchButton.get(touchId);
            if (cur) releaseButton(touchId, cur);
            touchButton.delete(touchId);
        },
        /** 松开所有触点（切场景、切后台） */
        cancelAll() {
            releaseJoystick();
            for (const touchId of [...touchButton.keys()]) controller.end(touchId);
        },
        /** 某按钮当前是否被按住（绘制高亮） */
        isLit(buttonId) {
            return (counts.get(buttonId) || 0) > 0;
        },
        /** 调试用：模拟按住按钮正中 */
        debugPress(buttonId) {
            const b = buttonById(buttonId, buttons);
            if (!b) return false;
            const id = ++debugSeq;
            return controller.start(id, b.x + b.w / 2, b.y + b.h / 2) === buttonId;
        },
        /** 调试用：模拟摇杆从底座位置推向 (dx, dy) */
        debugJoystick(dx, dy) {
            const id = ++debugSeq;
            touchButton.set(id, null);
            joystick.touchId = id;
            joystick.originX = JOY_HOME.x;
            joystick.originY = JOY_HOME.y;
            applyJoystick(JOY_HOME.x + dx * JOY_RADIUS, JOY_HOME.y + dy * JOY_RADIUS);
            return true;
        }
    };
    return controller;
}

function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
}

/** 绘制：摇杆 + 四键 + 暂停 */
export function drawTouchControls(ctx, controller) {
    // ---------- 摇杆 ----------
    const j = controller.joystick;
    const active = j.touchId !== null;
    const bx = active ? j.originX : JOY_HOME.x;
    const by = active ? j.originY : JOY_HOME.y;
    ctx.save();
    ctx.globalAlpha = active ? 0.32 : 0.2;
    circle(ctx, bx, by, JOY_RADIUS + 12, '#ffffff');
    ctx.globalAlpha = active ? 0.95 : 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, JOY_RADIUS + 12, 0, Math.PI * 2);
    ctx.stroke();
    // 四个方向小刻度
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffffff';
    for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        ctx.fillRect(Math.round(bx + ox * (JOY_RADIUS + 3) - 1), Math.round(by + oy * (JOY_RADIUS + 3) - 1), 2, 2);
    }
    // 摇杆帽
    const kx = bx + j.dx * JOY_RADIUS;
    const ky = by + j.dy * JOY_RADIUS;
    ctx.globalAlpha = active ? 0.85 : 0.45;
    circle(ctx, kx, ky, 11, '#ffffff');
    ctx.globalAlpha = active ? 1 : 0.7;
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(kx, ky, 11, 0, Math.PI * 2);
    ctx.stroke();
    if (!active) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('移动 / 蹲', bx, by + JOY_RADIUS + 22);
    }
    ctx.restore();

    // ---------- 按钮 ----------
    for (const b of TOUCH_BUTTONS) {
        const lit = controller.isLit(b.id);
        ctx.save();
        ctx.globalAlpha = lit ? 0.72 : 0.38;
        ctx.fillStyle = b.color;
        const r = b.id === 'pause' ? 6 : 10;
        ctx.beginPath();
        const x = b.x;
        const y = b.y;
        const w = b.w;
        const h = b.h;
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = lit ? 1 : 0.75;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${b.id === 'pause' ? 10 : 16}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x + b.w / 2 + 0.5, b.y + b.h / 2 + 1);
        ctx.restore();
    }
}
