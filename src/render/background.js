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
        sun: buildSun(theme),
        far: buildFarLayer(theme, seed),
        mid: buildMidLayer(theme, seed),
        near: buildNearLayer(theme, seed),
        rays: buildGodRays(theme),
        hazeLayer: buildHaze(theme),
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

// ---------- 光影层：日月辉光、斜射光束、地平雾、渐晕、氛围粒子 ----------

/** 日月盘与辉光（像素同心圆 + 半透明光晕） */
export function buildSun(theme) {
    const isCastle = theme.id === 'castle';
    const isRuins = theme.id === 'ruins';
    const cx = isCastle ? 340 : 366;
    const cy = isCastle ? 66 : 52;
    const r = isCastle ? 22 : 15;
    const core = isCastle ? '#e9c6ff' : isRuins ? '#f2f4ff' : '#fff3b0';
    const halo = isCastle ? 'rgba(199, 125, 255, 0.22)' : isRuins ? 'rgba(219, 224, 245, 0.2)' : 'rgba(255, 227, 138, 0.28)';
    const halo2 = isCastle ? 'rgba(199, 125, 255, 0.1)' : isRuins ? 'rgba(219, 224, 245, 0.09)' : 'rgba(255, 227, 138, 0.12)';
    return pixelCanvas(VIEW_W, VIEW_H, (ctx, px) => {
        for (let y = 0; y < VIEW_H; y++) {
            for (let x = 0; x < VIEW_W; x++) {
                const d = Math.hypot(x - cx, y - cy);
                if (d < r * 4.6 && d > r * 2.6) px(x, y, halo2);
                else if (d < r * 2.6 && d > r * 1.35) px(x, y, halo);
                else if (d < r * 1.35) px(x, y, core);
            }
        }
        // 日盘上的暗斑（月球质感）
        if (isCastle || isRuins) {
            for (let y = 0; y < VIEW_H; y++) {
                for (let x = 0; x < VIEW_W; x++) {
                    const d1 = Math.hypot(x - (cx - 6), y - (cy - 3));
                    const d2 = Math.hypot(x - (cx + 7), y - (cy + 5));
                    const d3 = Math.hypot(x - (cx + 1), y - (cy - 9));
                    if (d1 < 4 || d2 < 3 || d3 < 2) px(x, y, 'rgba(120, 110, 160, 0.25)');
                }
            }
        }
        void ctx;
    });
}

/** 斜射光束层：从左上向右下的半透明光带，可随时间轻微摆动 */
export function buildGodRays(theme) {
    const color = theme.id === 'castle' ? 'rgba(155, 93, 229, ALPHA)' : theme.id === 'ruins' ? 'rgba(219, 224, 245, ALPHA)' : 'rgba(255, 241, 168, ALPHA)';
    const canvas = document.createElement('canvas');
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    const ctx = canvas.getContext('2d');
    const rays = [
        { x: 60, w: 26, a: 0.16 },
        { x: 120, w: 14, a: 0.11 },
        { x: 200, w: 40, a: 0.08 },
        { x: 320, w: 18, a: 0.1 }
    ];
    for (const ray of rays) {
        const grad = ctx.createLinearGradient(ray.x, 0, ray.x + 140, VIEW_H);
        grad.addColorStop(0, color.replace('ALPHA', String(ray.a)));
        grad.addColorStop(0.6, color.replace('ALPHA', String(ray.a * 0.55)));
        grad.addColorStop(1, color.replace('ALPHA', '0'));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ray.x, -10);
        ctx.lineTo(ray.x + ray.w, -10);
        ctx.lineTo(ray.x + ray.w + 150, VIEW_H + 10);
        ctx.lineTo(ray.x + 150, VIEW_H + 10);
        ctx.closePath();
        ctx.fill();
    }
    return canvas;
}

/** 全屏渐晕：边缘压暗，让画面有中心光源感 */
let vignetteCanvas = null;
export function getVignette() {
    if (vignetteCanvas) return vignetteCanvas;
    const c = document.createElement('canvas');
    c.width = VIEW_W;
    c.height = VIEW_H;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H * 0.45, VIEW_H * 0.3, VIEW_W / 2, VIEW_H * 0.45, VIEW_W * 0.62);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.72, 'rgba(0, 0, 0, 0.06)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    vignetteCanvas = c;
    return c;
}

/** 地平雾：横向半透明条带，两层视差 */
export function buildHaze(theme) {
    const canvas = document.createElement('canvas');
    canvas.width = VIEW_W;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    for (let y = 0; y < 64; y++) {
        const a = (1 - Math.abs(y - 32) / 32) * 0.35;
        ctx.fillStyle = theme.haze.replace(/[\d.]+\)$/, `${a.toFixed(3)})`);
        for (let x = 0; x < VIEW_W; x++) {
            if ((x + y) % 3 !== 0) ctx.fillRect(x, y, 1, 1);
        }
    }
    return canvas;
}

/** 氛围粒子：森林飘叶、遗迹浮尘、城堡余烬 */
export function createAmbientParticles(theme, count = 16) {
    const list = [];
    for (let i = 0; i < count; i++) {
        list.push({
            x: Math.random() * (VIEW_W + 120),
            y: Math.random() * VIEW_H,
            vx: theme.id === 'forest' ? -0.25 - Math.random() * 0.35 : (Math.random() - 0.5) * 0.16,
            vy: theme.id === 'forest' ? 0.2 + Math.random() * 0.35 : (theme.id === 'castle' ? -0.15 - Math.random() * 0.3 : -0.05 - Math.random() * 0.12),
            phase: Math.random() * Math.PI * 2,
            size: theme.id === 'castle' ? 1 : (Math.random() < 0.5 ? 1 : 2),
            parallax: 0.4 + Math.random() * 0.4
        });
    }
    return list;
}

export function updateAmbientParticles(list, camX, camY) {
    for (const p of list) {
        p.phase += 0.03;
        p.x += p.vx + Math.sin(p.phase) * 0.15;
        p.y += p.vy;
        const sx = p.x - camX * p.parallax;
        const sy = p.y - camY * p.parallax;
        if (sx < -20) p.x += VIEW_W + 40;
        if (sx > VIEW_W + 20) p.x -= VIEW_W + 40;
        if (sy < -20) p.y += VIEW_H + 40;
        if (sy > VIEW_H + 20) p.y -= VIEW_H + 40;
    }
}

export function drawAmbientParticles(ctx, list, camX, camY, theme, time) {
    for (const p of list) {
        const x = Math.round(p.x - camX * p.parallax);
        const y = Math.round(p.y - camY * p.parallax);
        const alpha = 0.35 + Math.sin(p.phase * 2 + time * 0.02) * 0.25;
        ctx.globalAlpha = Math.max(0.1, Math.min(0.85, alpha + 0.2));
        ctx.fillStyle = theme.ambient;
        ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
}
