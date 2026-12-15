// 输入：按键 → 动作（一键可映射多个动作）+ 跳跃/攻击/冲刺/药水的按键缓冲
// W 只负责跳（避免按住 W 起跳后按攻击被误判成上挑）；↑ 兼作上挑方向
// 键盘与触屏虚拟按键共用同一套动作源（source）：同一动作被多个来源按住时，松开其一仍算按住
const KEYMAP = {
    ArrowLeft: ['left'],
    KeyA: ['left'],
    ArrowRight: ['right'],
    KeyD: ['right'],
    ArrowUp: ['up', 'jump'],
    KeyW: ['jump'],
    ArrowDown: ['down'],
    KeyS: ['down'],
    KeyK: ['jump'],
    Space: ['attack'],
    KeyJ: ['attack'],
    KeyL: ['dash'],
    ShiftLeft: ['dash'],
    ShiftRight: ['dash'],
    Escape: ['pause'],
    KeyP: ['pause'],
    Enter: ['confirm'],
    KeyR: ['restart'],
    KeyH: ['potion'],
    KeyQ: ['potion']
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
    const sources = Object.create(null); // action -> Set<sourceKey>
    let enabled = true;
    let textMode = false;

    function addSource(action, source, isRepeat) {
        let set = sources[action];
        if (!set) set = sources[action] = new Set();
        const wasHeld = set.size > 0;
        set.add(source);
        held[action] = true;
        if (!wasHeld && !isRepeat) {
            pressed.add(action);
            if (action in buffer) buffer[action] = bufferFrames[action];
        }
    }

    function removeSource(action, source) {
        const set = sources[action];
        if (!set) return;
        set.delete(source);
        held[action] = set.size > 0;
    }

    function press(code, repeat) {
        const actions = KEYMAP[code];
        if (!actions) return;
        for (const action of actions) addSource(action, `k:${code}`, Boolean(repeat));
    }

    function release(code) {
        const actions = KEYMAP[code];
        if (!actions) return;
        for (const action of actions) removeSource(action, `k:${code}`);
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
        for (const key of Object.keys(sources)) sources[key].clear();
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
        /** 虚拟按键 / 触屏：按下某个动作。source 区分不同触点，便于多指同时按同一个键 */
        pressAction(action, source = 'touch') {
            addSource(action, `t:${source}`, false);
        },
        /** 虚拟按键 / 触屏：松开 */
        releaseAction(action, source = 'touch') {
            removeSource(action, `t:${source}`);
        },
        /** 强制松开所有触屏来源（切场景 / 切后台时防止卡键） */
        releaseAllTouch() {
            for (const action of Object.keys(sources)) {
                for (const s of [...sources[action]]) {
                    if (s.startsWith('t:')) sources[action].delete(s);
                }
                held[action] = sources[action].size > 0;
            }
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
