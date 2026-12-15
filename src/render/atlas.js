// 像素图集：把字符像素图渲染到一张离屏 canvas 上，运行时只做 drawImage
import { PALETTE } from '../data/palette.js';
import { remapRows } from '../data/sprites/helpers.js';

/**
 * @param {Object<string, {w:number,h:number,rows:string[]}>} frames
 * @param {Object<string,string>} remap 主题换色
 */
export function buildAtlas(frames, remap = null) {
    const names = Object.keys(frames).sort((a, b) => frames[b].h - frames[a].h || frames[b].w - frames[a].w);
    const WIDTH = 256;
    const pos = {};
    let x = 0;
    let y = 0;
    let rowH = 0;
    for (const name of names) {
        const f = frames[name];
        if (x + f.w > WIDTH) {
            x = 0;
            y += rowH + 1;
            rowH = 0;
        }
        pos[name] = { sx: x, sy: y, w: f.w, h: f.h };
        x += f.w + 1;
        rowH = Math.max(rowH, f.h);
    }
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = Math.max(16, y + rowH);
    const ctx = canvas.getContext('2d');
    for (const name of names) {
        const f = frames[name];
        const rows = remap ? remapRows(f.rows, remap) : f.rows;
        const p = pos[name];
        for (let j = 0; j < f.h; j++) {
            const row = rows[j] || '';
            for (let i = 0; i < f.w; i++) {
                const ch = row[i];
                if (!ch || ch === '.' || ch === ' ') continue;
                const color = PALETTE[ch];
                if (!color) continue;
                ctx.fillStyle = color;
                ctx.fillRect(p.sx + i, p.sy + j, 1, 1);
            }
        }
    }
    return {
        canvas,
        get: name => pos[name] || null,
        names
    };
}

/** 绘制图集中的一帧（左上角对齐 x,y），flip 为水平翻转 */
export function drawFrame(ctx, atlas, name, x, y, flip = false) {
    const p = atlas.get(name);
    if (!p) return;
    x = Math.round(x);
    y = Math.round(y);
    if (flip) {
        ctx.save();
        ctx.translate(x + p.w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(atlas.canvas, p.sx, p.sy, p.w, p.h, 0, 0, p.w, p.h);
        ctx.restore();
    } else {
        ctx.drawImage(atlas.canvas, p.sx, p.sy, p.w, p.h, x, y, p.w, p.h);
    }
}

/** 带旋转的绘制（武器用），pivot 为旋转中心（精灵像素坐标） */
export function drawFrameRotated(ctx, atlas, name, x, y, pivot, angle, flip = false) {
    const p = atlas.get(name);
    if (!p) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.rotate(angle);
    ctx.drawImage(atlas.canvas, p.sx, p.sy, p.w, p.h, -pivot[0], -pivot[1], p.w, p.h);
    ctx.restore();
}

// 共享的染色临时画布
let tintCanvas = null;
function getTintCanvas() {
    if (!tintCanvas) tintCanvas = document.createElement('canvas');
    return tintCanvas;
}

/** 以纯色剪影绘制一帧（受击闪白 / 残影） */
export function drawFrameTinted(ctx, atlas, name, x, y, color, alpha = 1, flip = false) {
    const p = atlas.get(name);
    if (!p) return;
    const tc = getTintCanvas();
    if (tc.width < p.w || tc.height < p.h) {
        tc.width = Math.max(tc.width, p.w);
        tc.height = Math.max(tc.height, p.h);
    }
    const tctx = tc.getContext('2d');
    tctx.clearRect(0, 0, p.w, p.h);
    tctx.drawImage(atlas.canvas, p.sx, p.sy, p.w, p.h, 0, 0, p.w, p.h);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = color;
    tctx.fillRect(0, 0, p.w, p.h);
    tctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha = alpha;
    const dx = Math.round(x);
    const dy = Math.round(y);
    if (flip) {
        ctx.translate(dx + p.w, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(tc, 0, 0, p.w, p.h, 0, 0, p.w, p.h);
    } else {
        ctx.drawImage(tc, 0, 0, p.w, p.h, dx, dy, p.w, p.h);
    }
    ctx.restore();
}

/** 在离屏 canvas 上逐像素作画 */
export function pixelCanvas(w, h, painter) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    painter(ctx, (x, y, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
    }, (x, y, pw, ph, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, pw, ph);
    });
    return canvas;
}
