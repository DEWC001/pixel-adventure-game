// 输入：按位映射 + 跳跃/攻击/冲刺的按键缓冲（按下后若干帧内仍然有效），这是手感的基础
const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    KeyK: 'jump',
    Space: 'attack',
    KeyJ: 'attack',
    KeyL: 'dash',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
    Escape: 'pause',
    KeyP: 'pause',
    Enter: 'confirm',
    KeyR: 'restart',
    KeyH: 'potion',
    KeyQ: 'potion'
};

const PREVENT_DEFAULT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
const BUFFERED = ['jump', 'attack', 'dash', 'potion'];

export const DEFAULT_BUFFERS = { jump: 6, attack: 7, dash: 6, potion: 6 };

/**
 * @param {EventTarget} target 监听键盘事件的对象（浏览器中为 window）
 * @param {(key: string) => void} onText 文本输入回调（标题页输入名字时使用）
 */
export function createInput(target, { onText = null, buffers: bufferFrames = DEFAULT_BUFFERS } = {}) {
    const held = Object.create(null);
    const buffer = { jump: 0, attack: 0, dash: 0, potion: 0 };
    const pressed = new Set();
    let enabled = true;
    let textMode = false;

    function press(code, repeat) {
        const action = KEYMAP[code];
        if (!action) return;
        if (!repeat) {
            pressed.add(action);
            if (action in buffer) buffer[action] = bufferFrames[action];
        }
        held[action] = true;
    }

    function release(code) {
        const action = KEYMAP[code];
        if (!action) return;
        held[action] = false;
    }

    function handleDown(event) {
        if (textMode && onText) {
            onText(event);
            return;
        }
        if (!enabled) return;
        if (PREVENT_DEFAULT.has(event.code)) event.preventDefault();
        press(event.code, event.repeat);
    }

    function handleUp(event) {
        release(event.code);
    }

    function clearAll() {
        for (const key of Object.keys(held)) held[key] = false;
        pressed.clear();
        buffer.jump = 0;
        buffer.attack = 0;
        buffer.dash = 0;
        buffer.potion = 0;
    }

    if (target && target.addEventListener) {
        target.addEventListener('keydown', handleDown);
        target.addEventListener('keyup', handleUp);
        target.addEventListener('blur', clearAll);
    }

    return {
        held,
        buffer,
        setTextMode(active) {
            clearAll();
            textMode = Boolean(active);
            enabled = !textMode;
        },
        keydown(code) {
            if (textMode) return;
            press(code, false);
        },
        keyup(code) {
            release(code);
        },
        /** 每个固定步进末尾调用：消耗边沿触发、递减缓冲 */
        tick() {
            pressed.clear();
            for (const action of BUFFERED) {
                if (buffer[action] > 0) buffer[action]--;
            }
        },
        /** 本帧是否刚按下 */
        wasPressed(action) {
            return pressed.has(action);
        },
        /** 有缓冲则消耗掉并返回 true */
        consume(action) {
            if (buffer[action] > 0) {
                buffer[action] = 0;
                return true;
            }
            return false;
        },
        /** 保留缓冲的同时读取是否存在输入（用于连段排队判断） */
        peek(action) {
            return buffer[action] > 0;
        },
        axisX() {
            return (held.right ? 1 : 0) - (held.left ? 1 : 0);
        },
        clear: clearAll
    };
}
