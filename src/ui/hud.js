// 关卡内 HUD
import { VIEW_W, VIEW_H } from '../core/constants.js';
import { UI } from '../data/palette.js';
import { WEAPONS } from '../data/weapons.js';
import { text, shadowText, panel, formatTime, drawCrystals, roundRect } from './theme.js';
import { drawFrame } from '../render/atlas.js';
import { activeCheatNames } from '../game/cheats.js';

function bar(ctx, x, y, w, h, ratio, color) {
    ctx.fillStyle = UI.hpBack;
    roundRect(ctx, x, y, w, h, 2);
    ctx.fill();
    ctx.fillStyle = color;
    if (ratio > 0) {
        roundRect(ctx, x, y, Math.max(2, w * ratio), h, 2);
        ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 2);
    ctx.stroke();
}

export function drawHUD(ctx, g, L, progress) {
    const p = L.player;
    const items = g.sheets.items;

    // 生命
    drawFrame(ctx, items, 'heart', 8, 7);
    bar(ctx, 18, 8, 64, 6, p.hp / p.maxHp, p.hp / p.maxHp < 0.3 ? '#ffb3b3' : UI.hp);
    text(ctx, `${Math.ceil(p.hp)}/${p.maxHp}`, 86, 11, { size: 7, bold: true });

    // 金币
    drawFrame(ctx, items, 'coin0', 8, 17);
    text(ctx, progress.cheats && progress.cheats.money ? '∞' : `${L.coins}`, 18, 21, { size: 8, color: UI.yellow, bold: true });

    // 药水
    if (L.potions > 0 || progress.potions > 0) {
        drawFrame(ctx, items, 'potion', 8, 27);
        text(ctx, `×${L.potions}  (H)`, 18, 32, { size: 7, color: '#ff8a80' });
    }

    // 已开启的作弊
    const cheatNames = activeCheatNames(progress.cheats);
    if (cheatNames.length > 0) {
        text(ctx, `作弊：${cheatNames.join(' · ')}`, 8, 42, { size: 7, color: '#ffbe0b', bold: true });
    }

    // 关卡名与计时
    shadowText(ctx, L.def.name, VIEW_W / 2, 9, 7, UI.textDim, 'center', false);
    shadowText(ctx, formatTime(L.time / 60), VIEW_W / 2, 20, 10, '#ffffff', 'center', true);

    // 连击
    if (p.comboTimer > 0 && p.comboHits > 1) {
        const pop = p.comboTimer > 92 ? 1.5 : 1;
        ctx.save();
        ctx.translate(VIEW_W / 2, 38);
        ctx.scale(pop, pop);
        shadowText(ctx, `${p.comboHits} HIT`, 0, 0, 10, UI.yellow, 'center', true);
        ctx.restore();
    }

    // 水晶
    const cw = 10 * 3 + 8;
    drawCrystals(ctx, items, (c, name, x, y) => drawFrame(c, items, name, x, y), VIEW_W - 8 - cw, 8, L.crystals);

    // 武器与耐久（触屏时挪到左上，给虚拟方向键让位）
    const touchMode = Boolean(g.touch && g.touch.active);
    const weapon = WEAPONS[p.weapon];
    const panelY = touchMode ? 30 : VIEW_H - 26;
    ctx.save();
    ctx.globalAlpha = 0.9;
    panel(ctx, 8, panelY, 92, 18);
    ctx.restore();
    if (p.weapon !== 'fist') {
        const atlas = g.sheets.weapons[p.weapon];
        const fr = atlas.get(p.weapon);
        const w = Math.min(fr.w, 16);
        ctx.drawImage(atlas.canvas, fr.sx, fr.sy, w, fr.h, 12, panelY + 4, w, fr.h);
    } else {
        drawFrame(ctx, items, 'fistIcon', 13, panelY + 4);
    }
    text(ctx, weapon.name, 32, panelY + 8, { size: 7, bold: true });
    if (Number.isFinite(p.durability)) {
        bar(ctx, 32, panelY + 13, 60, 3, p.durability / weapon.durability, '#3fc1c9');
    } else {
        text(ctx, '—', 32, panelY + 14, { size: 7, color: UI.textDim });
    }

    // 攻击力
    text(ctx, `攻 ${weapon.damage + p.attackBonus}`, 104, panelY + 9, { size: 7, color: '#FFEE58', bold: true });

    // Boss 血条
    const boss = L.boss;
    if (boss && boss.active && !boss.dead) {
        const w = 200;
        const x = VIEW_W / 2 - w / 2;
        text(ctx, boss.def.name, VIEW_W / 2, 44, { size: 7, color: '#ffb3b3', align: 'center', bold: true });
        bar(ctx, x, 50, w, 5, boss.hp / boss.maxHp, boss.phase >= 2 ? '#ff4d4d' : '#ff9f43');
        if (boss.state === 'stagger') text(ctx, '硬直!', VIEW_W / 2 + w / 2 + 16, 52, { size: 7, color: UI.yellow, bold: true });
    }

    // 路牌提示
    if (L.signText) {
        ctx.font = '8px sans-serif';
        const w = Math.min(260, L.signText.length * 8 + 20);
        const x = VIEW_W / 2 - w / 2;
        const y = touchMode ? 64 : VIEW_H - 44;
        panel(ctx, x, y, w, 18);
        text(ctx, L.signText, VIEW_W / 2, y + 9, { size: 8, align: 'center' });
    }

    // 开场操作提示
    if (L.hintTimer > 0 && !L.signText) {
        const a = Math.min(1, L.hintTimer / 60);
        ctx.globalAlpha = a;
        const hint = touchMode
            ? '左下摇杆：移动 / 推下蹲    右下：跳 / 攻 / 冲 / 药    右上：暂停'
            : 'A/D 移动  K/W 跳跃  空格 攻击  L/Shift 冲刺  S 下蹲/下穿  H 药水  Esc 暂停';
        text(ctx, hint, VIEW_W / 2, 32, { size: 7, color: UI.textDim, align: 'center' });
        ctx.globalAlpha = 1;
    }
}
