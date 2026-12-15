// 作弊码输入覆盖层：标题页、营地、暂停面板都可以打开
import { VIEW_W, VIEW_H } from '../core/constants.js';
import { UI } from '../data/palette.js';
import { CHEATS, applyCheat } from '../game/cheats.js';
import { LEVELS } from '../data/levels/index.js';
import { panel, button, text, pointInRect, shadowText } from '../ui/theme.js';

export function createCheatOverlay(g) {
    let typed = '';
    let message = '';
    let messageOk = true;
    let messageTimer = 0;
    let time = 0;

    const cx = VIEW_W / 2;
    const rect = { x: cx - 132, y: 38, w: 264, h: 200 };
    const inputRect = { x: cx - 104, y: 72, w: 208, h: 18 };
    const closeRect = { x: cx - 40, y: 210, w: 80, h: 18 };
    const rowTop = 112;
    const rowStep = 13;

    function findLevelScene() {
        for (let i = g.scenes.stack.length - 1; i >= 0; i--) {
            const sc = g.scenes.stack[i];
            if (sc && typeof sc.getLevel === 'function') return sc;
        }
        return null;
    }

    function submit() {
        const raw = typed;
        typed = '';
        const levelScene = findLevelScene();
        const level = levelScene ? levelScene.getLevel() : null;
        const res = applyCheat(raw, { progress: g.progress, level, levelCount: LEVELS.length });
        message = res.message;
        messageOk = res.ok;
        messageTimer = 150;
        g.save();
        g.audio.sfx(res.ok ? 'confirm' : 'deny');
        // 若从暂停面板进来，立即把开关同步到当前关卡
        if (levelScene && typeof levelScene.resume === 'function') levelScene.resume();
    }

    function close() {
        g.audio.sfx('select');
        g.scenes.pop();
    }

    return {
        overlay: true,
        /** 只接收文字输入（主循环把 keydown 交给栈顶场景） */
        onKeyDown(e) {
            const key = e.key || '';
            if (e.code === 'Enter' || key === 'Enter') {
                if (e.preventDefault) e.preventDefault();
                submit();
                return;
            }
            if (e.code === 'Backspace' || key === 'Backspace') {
                typed = typed.slice(0, -1);
                if (e.preventDefault) e.preventDefault();
                return;
            }
            if (key.length === 1 && /[a-zA-Z0-9_-]/.test(key)) {
                if (typed.length < 14) typed += key.toUpperCase();
            }
        },
        update() {
            time++;
            if (messageTimer > 0) messageTimer--;
            if (g.input && g.input.wasPressed('pause')) {
                g.scenes.pop();
                return;
            }
            const ptr = g.pointer;
            if (!ptr.clicked) return;
            // 关闭按钮或点击面板外部都关闭
            if (pointInRect(ptr.x, ptr.y, closeRect) || !pointInRect(ptr.x, ptr.y, rect)) close();
        },
        drawUI(g2) {
            const ctx = g2.ui;
            const progress = g.progress;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            panel(ctx, rect.x, rect.y, rect.w, rect.h, true);

            shadowText(ctx, '作弊码', cx, 52, 12, UI.gold);
            text(ctx, '输入后按 Enter 生效', cx, 65, { size: 7, color: UI.textDim, align: 'center' });
            text(ctx, 'Esc 关闭', rect.x + rect.w - 10, 52, { size: 7, color: UI.textDim, align: 'right' });

            // 输入框
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(inputRect.x, inputRect.y, inputRect.w, inputRect.h);
            ctx.strokeStyle = UI.gold;
            ctx.lineWidth = 1;
            ctx.strokeRect(inputRect.x + 0.5, inputRect.y + 0.5, inputRect.w - 1, inputRect.h - 1);
            if (typed) {
                text(ctx, typed, inputRect.x + 8, inputRect.y + inputRect.h / 2, { size: 9, color: '#111111', bold: true });
                if (Math.floor(time / 30) % 2 === 0) {
                    ctx.font = 'bold 9px monospace';
                    const w = ctx.measureText(typed).width;
                    ctx.fillStyle = '#333333';
                    ctx.fillRect(inputRect.x + 9 + w, inputRect.y + 4, 1, 10);
                }
            } else {
                text(ctx, '在这里输入作弊码…', inputRect.x + 8, inputRect.y + inputRect.h / 2, { size: 8, color: '#9a9a9a' });
                if (Math.floor(time / 30) % 2 === 0) {
                    ctx.fillStyle = '#333333';
                    ctx.fillRect(inputRect.x + 8, inputRect.y + 4, 1, 10);
                }
            }

            // 反馈信息
            if (messageTimer > 0 && message) {
                ctx.globalAlpha = Math.min(1, messageTimer / 30);
                text(ctx, message, cx, 101, { size: 8, color: messageOk ? UI.yellow : '#ff8a80', align: 'center', bold: messageOk });
                ctx.globalAlpha = 1;
            }

            // 可用作弊码一览
            CHEATS.forEach((cheat, i) => {
                const y = rowTop + i * rowStep;
                text(ctx, cheat.code, cx - 116, y, { size: 7, color: '#ffffff', bold: true });
                text(ctx, cheat.name, cx - 44, y, { size: 7, color: UI.textDim });
                if (cheat.kind === 'toggle') {
                    const on = Boolean(progress.cheats && progress.cheats[cheat.id]);
                    text(ctx, on ? '● 开' : '○ 关', cx + 122, y, { size: 7, color: on ? UI.green : UI.disabledText, align: 'right' });
                } else {
                    text(ctx, '即时', cx + 122, y, { size: 7, color: UI.cyan, align: 'right' });
                }
            });

            const ptr = g.pointer;
            button(ctx, closeRect, '关闭', UI.red, { size: 8, hovered: pointInRect(ptr.x, ptr.y, closeRect) });
        }
    };
}
