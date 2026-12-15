// 覆盖层：暂停、结算、排行榜
import { VIEW_W, VIEW_H } from '../core/constants.js';
import { LEVELS } from '../data/levels/index.js';
import { UI } from '../data/palette.js';
import { panel, button, text, pointInRect, formatTime, drawCrystals, shadowText } from '../ui/theme.js';
import { drawFrame } from '../render/atlas.js';
import { createCampScene } from './camp.js';
import { createLevelScene } from './level.js';
import { createCheatOverlay } from './cheatOverlay.js';

const TOGGLES = [
    { key: 'shake', label: '震屏' },
    { key: 'sfx', label: '音效' },
    { key: 'bgm', label: '音乐' }
];

function toggleRects(y, cx) {
    return TOGGLES.map((t, i) => ({ ...t, rect: { x: cx - 126 + i * 86, y, w: 80, h: 16 } }));
}

function drawToggles(ctx, g, y, cx) {
    for (const t of toggleRects(y, cx)) {
        const on = g.progress.settings[t.key];
        button(ctx, t.rect, `${t.label}：${on ? '开' : '关'}`, on ? UI.blue : UI.disabled, { size: 8, hovered: pointInRect(g.pointer.x, g.pointer.y, t.rect) });
    }
}

function handleToggleClick(g, y, cx) {
    for (const t of toggleRects(y, cx)) {
        if (g.pointer.clicked && pointInRect(g.pointer.x, g.pointer.y, t.rect)) {
            g.progress.settings[t.key] = !g.progress.settings[t.key];
            g.audio.setSettings(g.progress.settings);
            g.save();
            g.audio.sfx('select');
            return true;
        }
    }
    return false;
}

export function createPauseOverlay(g, levelScene) {
    const rect = { x: VIEW_W / 2 - 136, y: 56, w: 272, h: 164 };
    const resume = { x: VIEW_W / 2 - 120, y: 84, w: 240, h: 20 };
    const restart = { x: VIEW_W / 2 - 120, y: 110, w: 240, h: 20 };
    const camp = { x: VIEW_W / 2 - 120, y: 160, w: 114, h: 20 };
    const cheat = { x: VIEW_W / 2 + 6, y: 160, w: 114, h: 20 };
    return {
        overlay: true,
        update() {
            if (g.input.wasPressed('pause')) {
                g.scenes.pop();
                return;
            }
            const ptr = g.pointer;
            if (!ptr.clicked) return;
            if (pointInRect(ptr.x, ptr.y, resume)) g.scenes.pop();
            else if (pointInRect(ptr.x, ptr.y, restart)) {
                g.scenes.pop();
                levelScene.restart();
            } else if (pointInRect(ptr.x, ptr.y, camp)) {
                g.progress.potions = levelScene.getLevel().potions;
                g.save();
                g.scenes.replace(createCampScene(g));
            } else if (pointInRect(ptr.x, ptr.y, cheat)) {
                g.audio.sfx('select');
                g.scenes.push(createCheatOverlay(g));
            } else {
                handleToggleClick(g, 136, VIEW_W / 2);
            }
        },
        drawUI(g2) {
            const ctx = g2.ui;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            panel(ctx, rect.x, rect.y, rect.w, rect.h, true);
            shadowText(ctx, '游戏暂停', VIEW_W / 2, 70, 11, UI.gold);
            const ptr = g.pointer;
            button(ctx, resume, '继续游戏', UI.blue, { size: 8, hovered: pointInRect(ptr.x, ptr.y, resume) });
            button(ctx, restart, '重新开始本关', UI.green, { size: 8, hovered: pointInRect(ptr.x, ptr.y, restart) });
            drawToggles(ctx, g, 136, VIEW_W / 2);
            button(ctx, camp, '回营地', UI.red, { size: 8, hovered: pointInRect(ptr.x, ptr.y, camp) });
            button(ctx, cheat, '作弊码', UI.purple, { size: 8, hovered: pointInRect(ptr.x, ptr.y, cheat) });
            text(ctx, '按 Esc 继续', VIEW_W / 2, 190, { size: 7, color: UI.textDim, align: 'center' });
        }
    };
}

export function createResultsOverlay(g, data) {
    const rect = { x: VIEW_W / 2 - 110, y: 44, w: 220, h: 184 };
    const hasNext = data.nextIndex < LEVELS.length;
    const next = { x: rect.x + 14, y: rect.y + 150, w: 64, h: 20 };
    const retry = { x: rect.x + 82, y: rect.y + 150, w: 64, h: 20 };
    const camp = { x: rect.x + 150, y: rect.y + 150, w: 56, h: 20 };
    function go(target) {
        g.audio.sfx('confirm');
        if (target === 'next') g.scenes.replace(createLevelScene(g), { levelId: LEVELS[data.nextIndex].id });
        else if (target === 'retry') g.scenes.replace(createLevelScene(g), { levelId: data.level.id });
        else g.scenes.replace(createCampScene(g));
    }
    return {
        overlay: true,
        update() {
            if (g.input.wasPressed('confirm') && hasNext) {
                go('next');
                return;
            }
            const ptr = g.pointer;
            if (!ptr.clicked) return;
            if (hasNext && pointInRect(ptr.x, ptr.y, next)) go('next');
            else if (pointInRect(ptr.x, ptr.y, retry)) go('retry');
            else if (pointInRect(ptr.x, ptr.y, camp)) go('camp');
        },
        drawUI(g2) {
            const ctx = g2.ui;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            panel(ctx, rect.x, rect.y, rect.w, rect.h, true);
            shadowText(ctx, '关卡完成!', VIEW_W / 2, rect.y + 16, 14, UI.gold);
            const rows = [
                ['用时', `${formatTime(data.time)}${data.newBest ? '  新纪录!' : ''}`],
                ['最佳', formatTime(data.best)],
                ['金币', `+${data.coins}`],
                ['死亡', `${data.deaths} 次`],
                ['本关排名', `第 ${data.rank} 名`]
            ];
            rows.forEach(([k, v], i) => {
                text(ctx, k, rect.x + 24, rect.y + 42 + i * 15, { size: 8, color: UI.textDim });
                text(ctx, v, rect.x + 196, rect.y + 42 + i * 15, { size: 8, align: 'right', color: i === 0 && data.newBest ? UI.yellow : '#ffffff', bold: i === 0 });
            });
            drawCrystals(ctx, g.sheets.items, (c, name, x, y) => drawFrame(c, g.sheets.items, name, x, y), rect.x + 100, rect.y + 106, data.crystals);
            text(ctx, `${data.crystals.filter(Boolean).length} / 3`, rect.x + 146, rect.y + 113, { size: 8, color: UI.cyan });
            const ptr = g.pointer;
            if (hasNext) button(ctx, next, '下一关', UI.green, { size: 8, hovered: pointInRect(ptr.x, ptr.y, next) });
            button(ctx, retry, '重试', UI.blue, { size: 8, hovered: pointInRect(ptr.x, ptr.y, retry) });
            button(ctx, camp, '回营地', UI.orange, { size: 8, hovered: pointInRect(ptr.x, ptr.y, camp) });
            if (hasNext) text(ctx, '按 Enter 进入下一关', VIEW_W / 2, rect.y + 182, { size: 7, color: UI.textDim, align: 'center' });
            else text(ctx, '更多章节制作中', VIEW_W / 2, rect.y + 182, { size: 7, color: UI.textDim, align: 'center' });
        }
    };
}

export function createRankingsOverlay(g) {
    let index = 0;
    const rect = { x: VIEW_W / 2 - 120, y: 40, w: 240, h: 192 };
    const prev = { x: rect.x + 14, y: rect.y + 10, w: 20, h: 16 };
    const nextBtn = { x: rect.x + rect.w - 34, y: rect.y + 10, w: 20, h: 16 };
    const close = { x: VIEW_W / 2 - 40, y: rect.y + 164, w: 80, h: 18 };
    return {
        overlay: true,
        update() {
            if (g.input.wasPressed('pause')) {
                g.scenes.pop();
                return;
            }
            const ptr = g.pointer;
            if (!ptr.clicked) return;
            if (pointInRect(ptr.x, ptr.y, prev)) index = (index + LEVELS.length - 1) % LEVELS.length;
            else if (pointInRect(ptr.x, ptr.y, nextBtn)) index = (index + 1) % LEVELS.length;
            else if (pointInRect(ptr.x, ptr.y, close)) g.scenes.pop();
        },
        drawUI(g2) {
            const ctx = g2.ui;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            panel(ctx, rect.x, rect.y, rect.w, rect.h, true);
            const level = LEVELS[index];
            const ptr = g.pointer;
            shadowText(ctx, '排行榜', VIEW_W / 2, rect.y + 10, 11, UI.gold);
            button(ctx, prev, '<', UI.blue, { size: 9, hovered: pointInRect(ptr.x, ptr.y, prev) });
            button(ctx, nextBtn, '>', UI.blue, { size: 9, hovered: pointInRect(ptr.x, ptr.y, nextBtn) });
            text(ctx, `${level.id} ${level.name}`, VIEW_W / 2, rect.y + 32, { size: 9, align: 'center', bold: true });
            const board = g.progress.boards[level.id] || [];
            text(ctx, '名次', rect.x + 20, rect.y + 50, { size: 7, color: UI.textDim });
            text(ctx, '勇者', rect.x + 70, rect.y + 50, { size: 7, color: UI.textDim });
            text(ctx, '用时', rect.x + 150, rect.y + 50, { size: 7, color: UI.textDim, align: 'right' });
            text(ctx, '金币', rect.x + 220, rect.y + 50, { size: 7, color: UI.textDim, align: 'right' });
            ctx.strokeStyle = UI.borderStrong;
            ctx.beginPath();
            ctx.moveTo(rect.x + 14, rect.y + 58);
            ctx.lineTo(rect.x + rect.w - 14, rect.y + 58);
            ctx.stroke();
            if (board.length === 0) {
                text(ctx, '暂无记录，先去通关一次吧', VIEW_W / 2, rect.y + 90, { size: 8, color: UI.textDim, align: 'center' });
            }
            board.slice(0, 10).forEach((entry, i) => {
                const y = rect.y + 68 + i * 9;
                const color = i === 0 ? UI.gold : '#ffffff';
                text(ctx, `${i + 1}`, rect.x + 20, y, { size: 7, color });
                text(ctx, entry.name, rect.x + 70, y, { size: 7, color });
                text(ctx, formatTime(entry.time), rect.x + 150, y, { size: 7, color, align: 'right' });
                text(ctx, `${entry.coins}`, rect.x + 220, y, { size: 7, color, align: 'right' });
            });
            button(ctx, close, '关闭', UI.red, { size: 8, hovered: pointInRect(ptr.x, ptr.y, close) });
        }
    };
}
