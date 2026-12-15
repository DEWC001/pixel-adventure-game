// 标题场景
import { VIEW_W, VIEW_H, TILE } from '../core/constants.js';
import { THEMES } from '../data/themes.js';
import { UI } from '../data/palette.js';
import { drawFrame } from '../render/atlas.js';
import { drawLayer, getVignette } from '../render/background.js';
import { drawPlayer } from '../render/entities.js';
import { createPlayer } from '../game/player.js';
import { text, shadowText, button, pointInRect } from '../ui/theme.js';
import { createCampScene } from './camp.js';
import { createCheatOverlay } from './cheatOverlay.js';

export function createTitleScene(g) {
    let time = 0;
    let scroll = 0;
    let hero = null;
    const fireflies = Array.from({ length: 14 }, () => ({ x: Math.random() * VIEW_W, y: 120 + Math.random() * 120, p: Math.random() * 6 }));

    const startRect = { x: VIEW_W / 2 - 70, y: 184, w: 140, h: 24 };
    const cheatRect = { x: 10, y: VIEW_H - 22, w: 54, h: 16 };
    const nameRect = { x: VIEW_W / 2 - 90, y: 158, w: 180, h: 18 };
    const toggleDefs = [
        { key: 'shake', label: '震屏' },
        { key: 'sfx', label: '音效' },
        { key: 'bgm', label: '音乐' }
    ];
    const toggles = toggleDefs.map((t, i) => ({ ...t, rect: { x: VIEW_W / 2 - 126 + i * 86, y: 226, w: 80, h: 16 } }));

    function start() {
        const name = g.progress.name.trim();
        if (!name) g.progress.name = '勇者';
        g.save();
        g.audio.sfx('confirm');
        g.scenes.replace(createCampScene(g));
    }

    return {
        enter() {
            g.input.setTextMode(false);
            if (!hero) hero = createPlayer(64, VIEW_H - TILE - 24, { weapon: g.progress.weapon });
            g.audio.playBgm('camp');
        },
        onKeyDown(e) {
            if (e.code === 'Enter') {
                e.preventDefault();
                start();
                return;
            }
            if (e.code === 'Backspace') {
                g.progress.name = Array.from(g.progress.name).slice(0, -1).join('');
                e.preventDefault();
                return;
            }
            if (e.key.length === 1 && /[a-zA-Z0-9_\u4e00-\u9fa5]/.test(e.key)) {
                if (Array.from(g.progress.name).length < 10) g.progress.name += e.key;
            }
        },
        update() {
            time++;
            scroll += 0.25;
            for (const f of fireflies) {
                f.p += 0.03;
                f.x += Math.sin(f.p * 1.3) * 0.2;
                f.y += Math.cos(f.p) * 0.15;
                if (f.x < 0) f.x = VIEW_W;
                if (f.x > VIEW_W) f.x = 0;
            }
            const ptr = g.pointer;
            if (ptr.clicked) {
                if (g.touch && g.touch.active && pointInRect(ptr.x, ptr.y, nameRect)) {
                    const value = window.prompt('输入勇者名称（最多 10 字）', g.progress.name || '勇者');
                    if (value !== null) g.progress.name = Array.from(value.trim()).slice(0, 10).join('');
                }
                if (pointInRect(ptr.x, ptr.y, startRect)) start();
                if (pointInRect(ptr.x, ptr.y, cheatRect)) {
                    g.audio.sfx('select');
                    g.scenes.push(createCheatOverlay(g));
                }
                for (const t of toggles) {
                    if (pointInRect(ptr.x, ptr.y, t.rect)) {
                        g.progress.settings[t.key] = !g.progress.settings[t.key];
                        g.audio.setSettings(g.progress.settings);
                        g.save();
                        g.audio.sfx('select');
                    }
                }
            }
        },
        drawWorld(g2) {
            const w = g2.world;
            const bg = g.backgrounds.forest;
            w.drawImage(bg.sky, 0, 0);
            drawLayer(w, bg.sun, scroll * 0.05, 0, 0.03);
            drawLayer(w, bg.far, scroll * 0.2, 0, 0.1);
            drawLayer(w, bg.mid, scroll * 0.4, 0, 0.3);
            w.globalAlpha = 0.5 + Math.sin(time * 0.008) * 0.2;
            w.drawImage(bg.rays, Math.round(-((scroll * 0.2 + time * 0.12) % VIEW_W)), 0);
            w.globalAlpha = 1;
            drawLayer(w, bg.near, scroll, 0, 0.6);
            drawLayer(w, bg.hazeLayer, scroll * 0.4, 0, 0.2, 150);
            const tiles = g.sheets.tiles.forest;
            for (let x = -TILE; x < VIEW_W + TILE; x += TILE) drawFrame(w, tiles, 'grassTop', x, VIEW_H - TILE);
            w.fillStyle = THEMES.forest.outline;
            w.fillRect(0, VIEW_H - TILE, VIEW_W, 1);
            for (let i = 0; i < 5; i++) drawFrame(w, g.sheets.decor.forest, 'tuft', 20 + i * 97 + (i % 2) * 13, VIEW_H - TILE - 4);
            for (let i = 0; i < 3; i++) drawFrame(w, g.sheets.decor.forest, i % 2 ? 'flower' : 'flowerBlue', 50 + i * 150, VIEW_H - TILE - 6);
            drawFrame(w, g.sheets.items, 'gate', VIEW_W - 64, VIEW_H - TILE - 40);
            hero.animTime = time;
            hero.poseFrame = Math.floor(time / 32) % 2 ? 'idle2' : 'idle';
            hero.weaponVisible = 'back';
            hero.facing = 1;
            hero.trail.unshift({ x: hero.body.x + 5, y: hero.body.y + 6, facing: 1 });
            if (hero.trail.length > 10) hero.trail.pop();
            drawPlayer(w, g.sheets, hero, 0, 0, 1, time);
            for (const f of fireflies) {
                const a = 0.5 + Math.sin(f.p * 2) * 0.5;
                w.globalAlpha = a;
                w.fillStyle = '#fff3b0';
                w.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
            }
            w.globalAlpha = 1;
            w.drawImage(getVignette(), 0, 0);
        },
        drawUI(g2) {
            const ctx = g2.ui;
            const ptr = g.pointer;
            shadowText(ctx, '像素勇者', VIEW_W / 2, 46, 30, UI.gold, 'center', true, 2);
            shadowText(ctx, '遗失的水晶', VIEW_W / 2, 78, 18, '#ffffff', 'center', true, 1);
            text(ctx, '横版闯关 · 三章九关 · 击败暗影领主', VIEW_W / 2, 104, { size: 9, color: UI.textDim, align: 'center' });
            const touchOn = Boolean(g.touch && g.touch.active);
            const controlsText = touchOn
                ? '手机横屏：点「开始冒险」，关卡内用左下方向键 + 右下 跳/攻/冲/药'
                : 'A/D 移动   K/W 跳跃（二段跳）   空格/J 攻击   L/Shift 冲刺   S+K 下穿   H 药水   Esc 暂停';
            text(ctx, controlsText, VIEW_W / 2, 124, { size: 7, color: UI.textDim, align: 'center' });

            // 名称输入
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(nameRect.x, nameRect.y, nameRect.w, nameRect.h);
            ctx.strokeStyle = UI.gold;
            ctx.lineWidth = 1;
            ctx.strokeRect(nameRect.x + 0.5, nameRect.y + 0.5, nameRect.w - 1, nameRect.h - 1);
            const name = g.progress.name;
            ctx.font = '9px sans-serif';
            text(ctx, name || '输入勇者名称（最多 10 字）', nameRect.x + 8, nameRect.y + nameRect.h / 2, { size: 9, color: name ? '#111111' : '#9a9a9a' });
            if (Math.floor(time / 30) % 2 === 0) {
                ctx.font = '9px sans-serif';
                const w = ctx.measureText(name).width;
                ctx.fillStyle = '#333333';
                ctx.fillRect(nameRect.x + 9 + w, nameRect.y + 4, 1, 10);
            }

            button(ctx, startRect, '开始冒险', UI.green, { size: 11, hovered: pointInRect(ptr.x, ptr.y, startRect) });
            text(ctx, touchOn ? '点上面按钮开始 · 点名称框可改名' : '按 Enter 也可以开始', VIEW_W / 2, 214, { size: 7, color: UI.textDim, align: 'center' });
            for (const t of toggles) {
                const on = g.progress.settings[t.key];
                button(ctx, t.rect, `${t.label}：${on ? '开' : '关'}`, on ? UI.blue : UI.disabled, { size: 8, hovered: pointInRect(ptr.x, ptr.y, t.rect) });
            }
            if (g.progress.totalClears > 0 || g.progress.coins > 0) {
                text(ctx, `金币 ${g.progress.coins}   通关 ${g.progress.totalClears} 次`, VIEW_W / 2, 254, { size: 7, color: UI.textDim, align: 'center' });
            }
            button(ctx, cheatRect, '作弊码', UI.purple, { size: 7, hovered: pointInRect(ptr.x, ptr.y, cheatRect) });
            if (g.debug) text(ctx, 'debug', 4, VIEW_H - 6, { size: 7, color: '#ff00ff' });
        }
    };
}
