// 触屏虚拟按键：布局（480×272 视图单位）、命中检测、多指控制器、绘制
import { VIEW_W, VIEW_H } from '../core/constants.js';
import { roundRect } from './theme.js';

/** 虚拟按键布局。actions 里的动作名与键盘映射一致 */
export const TOUCH_BUTTONS = [
    { id: 'left', x: 10, y: 174, w: 44, h: 44, label: '◀', actions: ['left'], color: '#ffffff' },
    { id: 'right', x: 104, y: 174, w: 44, h: 44, label: '▶', actions: ['right'], color: '#ffffff' },
    { id: 'down', x: 57, y: 224, w: 44, h: 26, label: '蹲', actions: ['down'], color: '#9ad2f0' },
    { id: 'attack', x: 314, y: 194, w: 58, h: 58, label: '攻', actions: ['attack'], color: '#ff5a5a' },
    { id: 'jump', x: 386, y: 168, w: 58, h: 58, label: '跳', actions: ['jump'], color: '#4caf50' },
    { id: 'dash', x: 378, y: 108, w: 58, h: 44, label: '冲', actions: ['dash'], color: '#2196f3' },
    { id: 'potion', x: 306, y: 134, w: 46, h: 36, label: '药', actions: ['potion'], color: '#ff9800' },
    { id: 'pause', x: 450, y: 28, w: 24, h: 24, label: 'Ⅱ', actions: ['pause'], color: '#b0bec5' }
];

const SLOP = 5; // 手指比鼠标粗，热区外扩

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

/**
 * 多指触控控制器：把触点 (identifier → 按钮) 映射成 input.pressAction / releaseAction。
 * 手指在按钮间滑动会先松开旧键再按下新键；同一按钮被两根手指按住时互不干扰。
 */
export function createTouchController(input, buttons = TOUCH_BUTTONS) {
    const touchButton = new Map(); // touchId -> buttonId | null
    const counts = new Map(); // buttonId -> 按住它的触点数
    const debugSeq = 9000;

    function pressButton(touchId, buttonId) {
        const b = buttonById(buttonId, buttons);
        if (!b) return;
        // 每个触点都以自己的 source 按下（同一按钮被两根手指按住时彼此独立）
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

    const controller = {
        touchButton,
        counts,
        /** 触点按下：命中按钮返回按钮 id，否则返回 null（交给指针/菜单处理） */
        start(touchId, x, y) {
            const b = findTouchButton(x, y, buttons);
            touchButton.set(touchId, b ? b.id : null);
            if (b) pressButton(touchId, b.id);
            return b ? b.id : null;
        },
        /** 触点滑动：在按钮之间切换或滑出松开 */
        move(touchId, x, y) {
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
            if (!touchButton.has(touchId)) return;
            const cur = touchButton.get(touchId);
            if (cur) releaseButton(touchId, cur);
            touchButton.delete(touchId);
        },
        /** 松开所有触点（切场景、切后台） */
        cancelAll() {
            for (const touchId of [...touchButton.keys()]) controller.end(touchId);
        },
        /** 某按钮当前是否被按住（用于绘制高亮） */
        isLit(buttonId) {
            return (counts.get(buttonId) || 0) > 0;
        },
        /** 调试用：模拟一根手指按住按钮正中 */
        debugPress(buttonId) {
            const b = buttonById(buttonId, buttons);
            if (!b) return false;
            const id = debugSeq + touchButton.size + 1;
            return controller.start(id, b.x + b.w / 2, b.y + b.h / 2) === buttonId;
        }
    };
    return controller;
}

/** 横向握持提示：左下方向键、右下动作键 */
export function drawTouchControls(ctx, controller) {
    for (const b of TOUCH_BUTTONS) {
        const lit = controller.isLit(b.id);
        ctx.save();
        ctx.globalAlpha = lit ? 0.62 : 0.3;
        ctx.fillStyle = b.color;
        roundRect(ctx, b.x, b.y, b.w, b.h, b.id === 'pause' ? 6 : 12);
        ctx.fill();
        ctx.globalAlpha = lit ? 1 : 0.7;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        roundRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, b.id === 'pause' ? 6 : 12);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${b.id === 'pause' ? 10 : Math.round(b.h * 0.4)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x + b.w / 2 + 0.5, b.y + b.h / 2 + 1);
        ctx.restore();
    }
    void VIEW_W;
    void VIEW_H;
}
