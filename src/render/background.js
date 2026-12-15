// 程序化视差背景：天空 / 远景 / 中景 / 近景，横向可无缝平铺
import { VIEW_W, VIEW_H } from '../core/constants.js';
import { hash2, createRng } from '../core/rng.js';
import { pixelCanvas } from './atlas.js';

function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex, amount) {
    const [r, g, b] = hexToRgb(hex);
    const f = v => Math.max(0, Math.min(255, Math.round(v + amount)));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function mix(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const f = (x, y) => Math.round(x + (y - x) * t);
    return `rgb(${f(a[0], b[0])},${f(a[1], b[1])},${f(a[2], b[2])})`;
}

const BAYER2 = [[0, 2], [3, 1]];

export function buildSky(theme) {
    const colors = theme.sky;
    const canvas = document.createElement('canvas');
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(VIEW_W, VIEW_H);
    const data = img.data;
    const rgb = colors.map(hexToRgb);
    const bands = 18;
    for (let y = 0; y < VIEW_H; y++) {
        const t = y / (VIEW_H - 1);
        const seg = t < 0.5 ? 0 : 1;
        const local = seg === 0 ? t / 0.5 : (t - 0.5) / 0.5;
        const a = rgb[seg];
        const b = rgb[seg + 1];
        const row = [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * local));
        const bandPos = (t * bands) % 1;
        for (let x = 0; x < VIEW_W; x++) {
            const dither = bandPos < 0.5 && BAYER2[y % 2][x % 2] > 1 ? -10 : 0;
            const i = (y * VIEW_W + x) * 4;
            data[i] = Math.max(0, Math.min(255, row[0] + dither));
            data[i + 1] = Math.max(0, Math.min(255, row[1] + dither));
            data[i + 2] = Math.max(0, Math.min(255, row[2] + dither));
            data[i + 3] = 255;
        }
    }
    // 远处雾带：用半透明横线叠加
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = theme.haze;
    for (let y = 170; y < 230; y++) {
        if (y % 2 === 0) ctx.fillRect(0, y, VIEW_W, 1);
    }
    return canvas;
}

/** 可平铺的高度场：整数倍频率的正弦叠加 */
function heightField(seed, base, amp, octaves = 3) {
    const rng = createRng(seed);
    const waves = [];
    for (let i = 0; i < octaves; i++) {
        const k = 1 + i * 2;
        waves.push({ k, a: amp / (i + 1), p: rng.range(0, Math.PI * 2) });
    }
    return x => {
        let h = base;
        for (const w of waves) h += Math.sin((x / VIEW_W) * Math.PI * 2 * w.k + w.p) * w.a;
        return h;
    };
}

export function buildFarLayer(theme, seed) {
    const base = 150;
    const height = heightField(seed, base, 34);
    return pixelCanvas(VIEW_W, VIEW_H, (ctx, px, rect) => {
        for (let x = 0; x < VIEW_W; x++) {
            const h = Math.round(height(x));
            for (let y = h; y < VIEW_H; y++) {
                const depth = (y - h) / (VIEW_H - h);
                px(x, y, depth < 0.25 ? shade(theme.far, 14) : theme.far);
            }
            // 山顶亮边
            px(x, h, shade(theme.far, 36));
            px(x, h + 1, shade(theme.far, 20));
        }
        void ctx;
        void rect;
    });
}

function drawTreeSilhouette(px, cx, baseY, h, color, light) {
    const w = Math.round(h * 0.55);
    for (let y = -h; y < 0; y++) {
        const t = (y + h) / h;
        const half = Math.round((w / 2) * (0.12 + t * 0.88) + 1);
        for (let x = -half; x <= half; x++) px(cx + x, baseY + y, t > 0.7 ? light : color);
    }
    for (let y = 0; y < Math.round(h * 0.18); y++) px(cx, baseY + y, color);
}

function drawPillarSilhouette(px, cx, baseY, h, color, light) {
    const w = 10;
    for (let y = -h; y < 0; y++) {
        for (let x = -w / 2; x < w / 2; x++) {
            const edge = x === -w / 2;
            px(cx + x, baseY + y, edge ? light : color);
        }
        if (y > -6) for (let x = -w / 2 - 2; x < w / 2 + 2; x++) px(cx + x, baseY + y, color);
        if (y < -h + 5) for (let x = -w / 2 - 2; x < w / 2 + 2; x++) px(cx + x, baseY + y, color);
    }
}

function drawTowerSilhouette(px, cx, baseY, h, color, light) {
    const w = 22;
    for (let y = -h; y < 0; y++) {
        for (let x = -w / 2; x < w / 2; x++) {
            if (y < -h + 8 && ((x + w / 2) % 6) < 3) continue; // 城垛
            px(cx + x, baseY + y, x === -w / 2 ? light : color);
        }
    }
    for (let y = -h - 16; y < -h + 1; y++) {
        const half = Math.round(((y + h + 16) / 17) * (w / 2));
        for (let x = -half; x < half; x++) px(cx + x, baseY + y, color);
    }
}

export function buildMidLayer(theme, seed) {
    const rng = createRng(seed + 11);
    const base = 215;
    const shapes = [];
    let x = 10;
    while (x < VIEW_W - 10) {
        const w = rng.int(14, 40);
        shapes.push({ x: x + w / 2, w, h: rng.int(60, 130), seed: rng.int(0, 9999) });
        x += w + rng.int(6, 26);
    }
    return pixelCanvas(VIEW_W, VIEW_H, (ctx, px, rect) => {
        // 地面
        for (let y = base; y < VIEW_H; y++) for (let xx = 0; xx < VIEW_W; xx++) px(xx, y, theme.mid);
        for (const s of shapes) {
            const light = shade(theme.mid, 18);
            const draw = (cx) => {
                if (theme.id === 'forest') drawTreeSilhouette(px, cx, base, s.h, theme.mid, light);
                else if (theme.id === 'ruins') drawPillarSilhouette(px, cx, base, s.h, theme.mid, light);
                else drawTowerSilhouette(px, cx, base, s.h, theme.mid, light);
            };
            draw(s.x);
            if (s.x + s.w > VIEW_W) draw(s.x - VIEW_W);
            if (s.x - s.w < 0) draw(s.x + VIEW_W);
        }
        // 横向雾化：越靠近底部越接近远景色
        for (let y = base; y < VIEW_H; y++) {
            const t = (y - base) / (VIEW_H - base);
            for (let xx = 0; xx < VIEW_W; xx++) {
                if (hash2(xx, y, 3) < t * 0.5) px(xx, y, theme.far);
            }
        }
        void ctx;
        void rect;
    });
}

export function buildNearLayer(theme, seed) {
    const rng = createRng(seed + 23);
    const base = 250;
    const shapes = [];
    let x = -10;
    while (x < VIEW_W + 10) {
        const w = rng.int(30, 70);
        shapes.push({ x: x + w / 2, w, h: rng.int(12, 34) });
        x += w + rng.int(30, 90);
    }
    return pixelCanvas(VIEW_W, VIEW_H, (ctx, px, rect) => {
        for (let y = base; y < VIEW_H; y++) for (let xx = 0; xx < VIEW_W; xx++) px(xx, y, theme.near);
        for (const s of shapes) {
            const draw = cx => {
                for (let dx = -s.w / 2; dx <= s.w / 2; dx++) {
                    const t = 1 - Math.abs(dx) / (s.w / 2);
                    const h = Math.round(s.h * Math.sqrt(t));
                    for (let dy = 0; dy < h; dy++) px(Math.round(cx + dx), base - dy, dy > h - 3 ? shade(theme.near, 10) : theme.near);
                }
            };
            draw(s.x);
            if (s.x + s.w > VIEW_W) draw(s.x - VIEW_W);
            if (s.x - s.w < 0) draw(s.x + VIEW_W);
        }
        void ctx;
        void rect;
    });
}

export function buildBackground(theme, seed = 1) {
    return {
        sky: buildSky(theme),
        far: buildFarLayer(theme, seed),
        mid: buildMidLayer(theme, seed),
        near: buildNearLayer(theme, seed),
        haze: theme.haze
    };
}

/** 以视差系数绘制一层 */
export function drawLayer(ctx, canvas, camX, camY, factorX, factorY = 0, yOffset = 0) {
    const offset = -(((camX * factorX) % VIEW_W) + VIEW_W) % VIEW_W;
    const y = Math.round(-camY * factorY + yOffset);
    ctx.drawImage(canvas, Math.round(offset), y);
    if (offset > 0) ctx.drawImage(canvas, Math.round(offset) - VIEW_W, y);
    else if (offset < 0) ctx.drawImage(canvas, Math.round(offset) + VIEW_W, y);
}
