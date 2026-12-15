// UI 绘制基础：字体、面板、按钮、文字。坐标单位为视图单位（480×272）
import { UI } from '../data/palette.js';

export const FONT_STACK = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif';

export function font(size, bold = false) {
    return `${bold ? 'bold ' : ''}${size}px ${FONT_STACK}`;
}

export function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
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
}

export function panel(ctx, x, y, w, h, solid = false) {
    ctx.fillStyle = solid ? UI.panelSolid : UI.panel;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = UI.border;
    ctx.lineWidth = 1;
    ctx.stroke();
}

export function button(ctx, rect, label, color, options = {}) {
    const { size = 8, disabled = false, hovered = false, bold = true, sub = null } = options;
    ctx.fillStyle = disabled ? UI.disabled : color;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 4);
    ctx.fill();
    if (hovered && !disabled) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1;
        ctx.stroke();
    } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    ctx.fillStyle = disabled ? UI.disabledText : '#ffffff';
    ctx.font = font(size, bold);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cy = rect.y + rect.h / 2 + (sub ? -4 : 0.5);
    ctx.fillText(label, rect.x + rect.w / 2, cy);
    if (sub) {
        ctx.font = font(size - 2, false);
        ctx.fillStyle = disabled ? UI.disabledText : 'rgba(255,255,255,0.8)';
        ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
    }
}

export function text(ctx, str, x, y, options = {}) {
    const { size = 8, color = UI.text, align = 'left', baseline = 'middle', bold = false } = options;
    ctx.font = font(size, bold);
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
}

export function shadowText(ctx, str, x, y, size, color, align = 'center', bold = true, offset = 1) {
    ctx.font = font(size, bold);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillText(str, x + offset, y + offset);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
}

export function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/** MM:SS.d */
export function formatTime(seconds) {
    const total = Math.max(0, seconds || 0);
    const mins = Math.floor(total / 60);
    const secs = Math.floor(total % 60);
    const tenth = Math.floor((total - Math.floor(total)) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenth}`;
}

/** 水晶收集状态图标行 */
export function drawCrystals(ctx, itemAtlas, drawFrame, x, y, states, scale = 1) {
    for (let i = 0; i < 3; i++) {
        const name = states[i] ? 'crystal0' : 'crystalEmpty';
        if (scale === 1) {
            drawFrame(ctx, itemAtlas, name, x + i * 12, y);
        } else {
            const p = itemAtlas.get(name);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(itemAtlas.canvas, p.sx, p.sy, p.w, p.h, x + i * 12, y, p.w * scale, p.h * scale);
            ctx.restore();
        }
    }
}
