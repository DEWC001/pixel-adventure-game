// 营地场景：选关 + 商店（升级 / 武器 / 药水）
import { VIEW_W, VIEW_H, TILE } from '../core/constants.js';
import { THEMES } from '../data/themes.js';
import { UI } from '../data/palette.js';
import { LEVELS } from '../data/levels/index.js';
import { UPGRADE_RULES, UPGRADE_KEYS, getUpgradeCost, isUpgradeMaxed } from '../data/upgrades.js';
import { WEAPONS, WEAPON_ORDER } from '../data/weapons.js';
import { ECONOMY } from '../data/tuning.js';
import { MAX_POTIONS, canAfford, payCoins } from '../game/progress.js';
import { drawFrame } from '../render/atlas.js';
import { drawLayer, getVignette } from '../render/background.js';
import { drawPlayer } from '../render/entities.js';
import { createPlayer } from '../game/player.js';
import { text, panel, button, pointInRect, formatTime, drawCrystals, shadowText } from '../ui/theme.js';
import { createLevelScene } from './level.js';
import { createTitleScene } from './title.js';
import { createRankingsOverlay } from './overlays.js';
import { createCheatOverlay } from './cheatOverlay.js';

export function createCampScene(g) {
    let time = 0;
    let scroll = 0;
    let hero = null;
    let notice = '';
    let noticeTimer = 0;
    let hoveredLevel = -1;

    const levelRects = LEVELS.map((level, i) => ({ x: 22, y: 54 + i * 18, w: 206, h: 16, index: i }));
    const upgradeRects = UPGRADE_KEYS.map((key, i) => ({ x: 258 + (i % 2) * 104, y: 60 + Math.floor(i / 2) * 34, w: 98, h: 30, key }));
    const weaponRects = WEAPON_ORDER.filter(id => id !== 'fist').map((id, i) => ({ x: 258 + i * 70, y: 132, w: 66, h: 30, id }));
    const potionRect = { x: 258, y: 170, w: 136, h: 20 };
    const equipRect = { x: 400, y: 170, w: 62, h: 20 };
    const rankRect = { x: 22, y: VIEW_H - 28, w: 80, h: 18 };
    const titleRect = { x: 110, y: VIEW_H - 28, w: 80, h: 18 };
    const cheatRect = { x: 402, y: VIEW_H - 28, w: 62, h: 18 };

    function notify(msg) {
        notice = msg;
        noticeTimer = 120;
    }

    function spend(ok, reason) {
        if (!ok) {
            notify(reason || '金币不足');
            g.audio.sfx('deny');
            return false;
        }
        g.audio.sfx('confirm');
        g.save();
        return true;
    }

    function startLevel(index) {
        if (index >= g.progress.unlocked) {
            notify('先通关前一关才能解锁');
            g.audio.sfx('deny');
            return;
        }
        g.scenes.replace(createLevelScene(g), { levelId: LEVELS[index].id });
    }

    function nextLevelIndex() {
        return Math.min(LEVELS.length - 1, g.progress.unlocked - 1);
    }

    return {
        enter() {
            g.input.setTextMode(false);
            const theme = LEVELS[nextLevelIndex()].theme;
            hero = createPlayer(120, VIEW_H - TILE - 24, { weapon: g.progress.weapon });
            g.audio.playBgm('camp');
            scroll = 0;
            void theme;
        },
        update() {
            time++;
            scroll += 0.15;
            if (noticeTimer > 0) noticeTimer--;
            const ptr = g.pointer;
            hoveredLevel = -1;
            for (const r of levelRects) if (pointInRect(ptr.x, ptr.y, r)) hoveredLevel = r.index;

            if (g.input.wasPressed('confirm')) {
                startLevel(nextLevelIndex());
                return;
            }
            if (!ptr.clicked) return;
            const progress = g.progress;

            for (const r of levelRects) {
                if (!pointInRect(ptr.x, ptr.y, r)) continue;
                startLevel(r.index);
                return;
            }
            for (const r of upgradeRects) {
                if (!pointInRect(ptr.x, ptr.y, r)) continue;
                if (isUpgradeMaxed(r.key, progress.upgrades)) {
                    notify('已满级');
                    g.audio.sfx('deny');
                    return;
                }
                const cost = getUpgradeCost(r.key, progress.upgrades);
                if (!canAfford(progress, cost)) {
                    notify(`金币不足，需要 ${cost}`);
                    g.audio.sfx('deny');
                    return;
                }
                payCoins(progress, cost);
                progress.upgrades[r.key] += 1;
                spend(true);
                return;
            }
            for (const r of weaponRects) {
                if (!pointInRect(ptr.x, ptr.y, r)) continue;
                const def = WEAPONS[r.id];
                if (progress.weapons[r.id]) {
                    progress.weapon = r.id;
                    hero.weapon = r.id;
                    g.audio.sfx('select');
                    g.save();
                    return;
                }
                if (!canAfford(progress, def.price)) {
                    notify(`金币不足，需要 ${def.price}`);
                    g.audio.sfx('deny');
                    return;
                }
                payCoins(progress, def.price);
                progress.weapons[r.id] = true;
                progress.weapon = r.id;
                hero.weapon = r.id;
                spend(true);
                return;
            }
            if (pointInRect(ptr.x, ptr.y, potionRect)) {
                if (progress.potions >= MAX_POTIONS) {
                    notify('药水已满（最多 3 瓶）');
                    g.audio.sfx('deny');
                    return;
                }
                if (!canAfford(progress, ECONOMY.potionPrice)) {
                    notify(`金币不足，需要 ${ECONOMY.potionPrice}`);
                    g.audio.sfx('deny');
                    return;
                }
                payCoins(progress, ECONOMY.potionPrice);
                progress.potions += 1;
                spend(true);
                return;
            }
            if (pointInRect(ptr.x, ptr.y, equipRect)) {
                progress.weapon = 'fist';
                hero.weapon = 'fist';
                g.audio.sfx('select');
                g.save();
                return;
            }
            if (pointInRect(ptr.x, ptr.y, rankRect)) {
                g.audio.sfx('select');
                g.scenes.push(createRankingsOverlay(g));
                return;
            }
            if (pointInRect(ptr.x, ptr.y, titleRect)) {
                g.audio.sfx('select');
                g.scenes.replace(createTitleScene(g));
                return;
            }
            if (pointInRect(ptr.x, ptr.y, cheatRect)) {
                g.audio.sfx('select');
                g.scenes.push(createCheatOverlay(g));
            }
        },
        drawWorld(g2) {
            const w = g2.world;
            const themeId = LEVELS[nextLevelIndex()].theme;
            const bg = g.backgrounds[themeId];
            w.drawImage(bg.sky, 0, 0);
            drawLayer(w, bg.sun, scroll * 0.05, 0, 0.03);
            drawLayer(w, bg.far, scroll * 0.2, 0, 0.1);
            drawLayer(w, bg.mid, scroll * 0.4, 0, 0.3);
            w.globalAlpha = 0.5 + Math.sin(time * 0.008) * 0.2;
            w.drawImage(bg.rays, Math.round(-((scroll * 0.2 + time * 0.12) % VIEW_W)), 0);
            w.globalAlpha = 1;
            drawLayer(w, bg.near, scroll, 0, 0.6);
            drawLayer(w, bg.hazeLayer, scroll * 0.4, 0, 0.2, 150);
            const theme = THEMES[themeId];
            const tiles = g.sheets.tiles[themeId];
            for (let x = -TILE; x < VIEW_W + TILE; x += TILE) drawFrame(w, tiles, 'grassTop', x, VIEW_H - TILE);
            w.fillStyle = theme.outline;
            w.fillRect(0, VIEW_H - TILE, VIEW_W, 1);
            drawFrame(w, g.sheets.items, 'flagOn', 40, VIEW_H - TILE - 24);
            // 篝火
            const fx = 150;
            const fy = VIEW_H - TILE;
            w.fillStyle = '#5a3411';
            w.fillRect(fx - 6, fy - 4, 12, 3);
            w.fillRect(fx - 4, fy - 6, 8, 2);
            const flick = Math.floor(time / 5) % 2;
            w.fillStyle = '#e76f51';
            w.fillRect(fx - 3, fy - 12 + flick, 6, 7);
            w.fillStyle = '#ffbe0b';
            w.fillRect(fx - 2, fy - 10 + flick, 4, 4);
            w.fillStyle = '#fff3b0';
            w.fillRect(fx - 1, fy - 8 + flick, 2, 2);
            if (time % 9 === 0) {
                w.fillStyle = '#ffbe0b';
                w.fillRect(fx - 1 + Math.round(Math.sin(time) * 3), fy - 16 - (time % 7), 2, 2);
            }
            hero.animTime = time;
            hero.poseFrame = Math.floor(time / 32) % 2 ? 'idle2' : 'idle';
            hero.weaponVisible = 'back';
            hero.facing = 1;
            hero.trail.unshift({ x: hero.body.x + 5, y: hero.body.y + 6, facing: 1 });
            if (hero.trail.length > 10) hero.trail.pop();
            drawPlayer(w, g.sheets, hero, 0, 0, 1, time);
            drawFrame(w, g.sheets.items, 'gate', VIEW_W - 64, VIEW_H - TILE - 40);
            w.drawImage(getVignette(), 0, 0);
        },
        drawUI(g2) {
            const ctx = g2.ui;
            const ptr = g.pointer;
            const progress = g.progress;
            // 顶部
            shadowText(ctx, '营地', 14, 12, 12, UI.gold, 'left', true);
            drawFrame(ctx, g.sheets.items, 'coin0', VIEW_W - 92, 14);
            text(ctx, progress.cheats.money ? '∞' : `${progress.coins}`, VIEW_W - 80, 18, { size: 9, color: UI.yellow, bold: true });
            drawFrame(ctx, g.sheets.items, 'potion', VIEW_W - 46, 13);
            text(ctx, `×${progress.potions}`, VIEW_W - 34, 18, { size: 8, color: '#ff8a80' });
            text(ctx, `勇者：${progress.name || '无名'}`, VIEW_W / 2, 14, { size: 7, color: UI.textDim, align: 'center' });

            // 左：选关
            panel(ctx, 14, 28, 222, 204);
            text(ctx, '选择关卡', 22, 42, { size: 9, bold: true });
            text(ctx, LEVELS.length < 9 ? '（后续章节陆续开放）' : '', 150, 42, { size: 7, color: UI.textDim });
            LEVELS.forEach((level, i) => {
                const r = levelRects[i];
                const unlocked = i < progress.unlocked;
                const hovered = hoveredLevel === i;
                ctx.fillStyle = unlocked ? (hovered ? 'rgba(76,175,80,0.55)' : 'rgba(33,150,243,0.35)') : 'rgba(76,83,95,0.35)';
                ctx.fillRect(r.x, r.y, r.w, r.h);
                ctx.strokeStyle = unlocked && hovered ? '#ffffff' : UI.border;
                ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
                text(ctx, `${level.id}  ${level.name}`, r.x + 8, r.y + 8, { size: 8, bold: true, color: unlocked ? '#ffffff' : UI.disabledText });
                const best = progress.best[level.id];
                if (best !== undefined) text(ctx, formatTime(best), r.x + 138, r.y + 8, { size: 7, color: UI.cyan });
                if (!unlocked) text(ctx, '未解锁', r.x + 160, r.y + 8, { size: 7, color: UI.disabledText });
                const states = progress.crystals[level.id] || [false, false, false];
                drawCrystals(ctx, g.sheets.items, (c, name, x, y) => drawFrame(c, g.sheets.items, name, x, y), r.x + 176, r.y + 1, states);
            });
            if (LEVELS.length < 9) {
                text(ctx, '更多关卡正在制作中', 22, 58 + LEVELS.length * 22 + 10, { size: 7, color: UI.textDim });
            }

            // 右：商店
            panel(ctx, 244, 28, 222, 204);
            text(ctx, '商店', 252, 42, { size: 9, bold: true });
            text(ctx, '升级后属性在所有关卡生效', 290, 42, { size: 6, color: UI.textDim });
            for (const r of upgradeRects) {
                const rule = UPGRADE_RULES[r.key];
                const lv = progress.upgrades[r.key];
                const maxed = isUpgradeMaxed(r.key, progress.upgrades);
                const cost = getUpgradeCost(r.key, progress.upgrades);
                button(ctx, r, `${rule.label} Lv.${lv}`, maxed ? UI.disabled : UI.blue, {
                    size: 7,
                    disabled: maxed,
                    hovered: pointInRect(ptr.x, ptr.y, r),
                    sub: maxed ? '已满级' : `${cost} 金币`
                });
            }
            for (const r of weaponRects) {
                const def = WEAPONS[r.id];
                const owned = progress.weapons[r.id];
                const equipped = progress.weapon === r.id;
                const label = owned ? (equipped ? '已装备' : '点击装备') : `${def.price} 金币`;
                button(ctx, r, def.name, owned ? (equipped ? UI.green : UI.purple) : UI.orange, {
                    size: 7,
                    hovered: pointInRect(ptr.x, ptr.y, r),
                    sub: label
                });
            }
            button(ctx, potionRect, `恢复药水 ×${progress.potions}/${MAX_POTIONS}`, progress.potions >= MAX_POTIONS ? UI.disabled : UI.green, {
                size: 7,
                disabled: progress.potions >= MAX_POTIONS,
                hovered: pointInRect(ptr.x, ptr.y, potionRect),
                sub: `${ECONOMY.potionPrice} 金币 · 关卡内按 H 使用`
            });
            button(ctx, equipRect, '卸下武器', UI.disabled, { size: 7, hovered: pointInRect(ptr.x, ptr.y, equipRect), sub: '使用空手' });

            // 底部
            button(ctx, rankRect, '排行榜', UI.purple, { size: 8, hovered: pointInRect(ptr.x, ptr.y, rankRect) });
            button(ctx, titleRect, '返回标题', UI.red, { size: 8, hovered: pointInRect(ptr.x, ptr.y, titleRect) });
            button(ctx, cheatRect, '作弊码', UI.purple, { size: 8, hovered: pointInRect(ptr.x, ptr.y, cheatRect) });
            const next = LEVELS[nextLevelIndex()];
            text(ctx, `点击关卡开始 · Enter 进入 ${next.id} ${next.name}`, VIEW_W / 2 + 60, VIEW_H - 19, { size: 7, color: UI.textDim, align: 'center' });

            if (noticeTimer > 0) {
                ctx.globalAlpha = Math.min(1, noticeTimer / 30);
                panel(ctx, VIEW_W / 2 - 90, 246, 180, 16);
                text(ctx, notice, VIEW_W / 2, 254, { size: 7, color: UI.yellow, align: 'center' });
                ctx.globalAlpha = 1;
            }
        }
    };
}
