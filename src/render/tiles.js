// 瓦片与装饰绘制。实心地块的底纹按主题程序生成并缓存
import { VIEW_W, VIEW_H, TILE } from '../core/constants.js';
import { getTile, T, solidMask } from '../engine/tilemap.js';
import { hash2 } from '../core/rng.js';
import { PALETTE } from '../data/palette.js';
import { pixelCanvas, drawFrame } from './atlas.js';

const fillCache = new Map();
const treeCache = new Map();

export function getFillTiles(theme) {
    if (fillCache.has(theme.id)) return fillCache.get(theme.id);
    const { base, speck, light } = theme.fill;
    const tiles = [];
    for (let v = 0; v < 3; v++) {
        tiles.push(pixelCanvas(TILE, TILE, (ctx, px) => {
            for (let y = 0; y < TILE; y++) {
                for (let x = 0; x < TILE; x++) {
                    const h = hash2(x + v * 31, y + v * 17, 5);
                    px(x, y, PALETTE[h < 0.05 ? speck : h < 0.08 ? light : base]);
                }
            }
            void ctx;
        }));
    }
    fillCache.set(theme.id, tiles);
    return tiles;
}

/** 大型装饰：森林用树，遗迹用石柱，城堡用挂毯 */
export function getBigDecor(theme) {
    if (treeCache.has(theme.id)) return treeCache.get(theme.id);
    const out = [];
    for (let v = 0; v < 3; v++) {
        if (theme.id === 'forest') {
            out.push(pixelCanvas(40, 60, (ctx, px, rect) => {
                const trunk = PALETTE.k;
                const trunkLight = PALETTE.K;
                const leaf = PALETTE.g;
                const leafLight = PALETTE.G;
                const outline = PALETTE['0'];
                rect(17, 36, 6, 24, trunk);
                rect(17, 36, 2, 24, trunkLight);
                const blobs = [[20, 22, 15 + v], [12, 28, 10], [28, 27, 11], [20, 10 + v, 9]];
                for (const [cx, cy, r] of blobs) {
                    for (let y = -r - 1; y <= r + 1; y++) {
                        for (let x = -r - 1; x <= r + 1; x++) {
                            const d = Math.hypot(x, y);
                            if (d <= r) {
                                const top = y < -r * 0.3 || (x < 0 && y < 0);
                                px(cx + x, cy + y, top ? leafLight : leaf);
                            } else if (d <= r + 1.2 && d > r) {
                                px(cx + x, cy + y, outline);
                            }
                        }
                    }
                }
                void ctx;
            }));
        } else if (theme.id === 'ruins') {
            out.push(pixelCanvas(20, 60, (ctx, px, rect) => {
                const stone = PALETTE.n;
                const dark = PALETTE.K;
                const light = PALETTE.Y;
                const outline = PALETTE['0'];
                rect(3, 6 + v * 4, 14, 54 - v * 4, stone);
                rect(1, 2 + v * 4, 18, 6, stone);
                rect(1, 56, 18, 4, stone);
                for (let y = 8 + v * 4; y < 56; y += 6) rect(3, y, 14, 1, dark);
                rect(4, 6 + v * 4, 2, 50 - v * 4, light);
                rect(3, 6 + v * 4, 14, 1, outline);
                rect(3, 6 + v * 4, 1, 50, outline);
                rect(16, 6 + v * 4, 1, 50, outline);
                void ctx;
            }));
        } else {
            out.push(pixelCanvas(16, 48, (ctx, px, rect) => {
                const cloth = PALETTE.p;
                const clothLight = PALETTE.P;
                const trim = PALETTE.y;
                rect(2, 2, 12, 40, cloth);
                rect(2, 2, 2, 40, clothLight);
                rect(2, 2, 12, 2, trim);
                rect(6, 14, 4, 12, trim);
                rect(4, 18, 8, 4, trim);
                rect(2, 42, 4, 6, cloth);
                rect(10, 42, 4, 6, cloth);
                void ctx;
            }));
        }
    }
    treeCache.set(theme.id, out);
    return out;
}

/** 装饰层（画在瓦片之前） */
export function drawDecor(ctx, level, camX, camY, theme, decorAtlas, time) {
    const map = level.map;
    const tx0 = Math.floor(camX / TILE) - 3;
    const tx1 = Math.floor((camX + VIEW_W) / TILE) + 3;
    const ty0 = Math.floor(camY / TILE) - 1;
    const ty1 = Math.floor((camY + VIEW_H) / TILE) + 1;
    const big = getBigDecor(theme);

    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            if (getTile(map, tx, ty) !== T.SOLID) continue;
            const mask = solidMask(map, tx, ty);
            if (mask & 1) continue;
            const x = tx * TILE - camX;
            const y = ty * TILE - camY;
            const h = hash2(tx, ty, 7);
            const big_h = hash2(tx, 0, 99);
            const flat = !(mask & 4) && !(mask & 8) && getTile(map, tx - 1, ty - 1) === T.EMPTY && getTile(map, tx + 1, ty - 1) === T.EMPTY;

            if (flat && big_h < 0.06 && !(mask & 2) === false) {
                const variant = Math.floor(hash2(tx, 1, 3) * 3);
                const img = big[variant];
                ctx.drawImage(img, x + 8 - Math.round(img.width / 2), y - img.height + 1);
                continue;
            }
            if (h < 0.12) drawFrame(ctx, decorAtlas, 'tuft', x + Math.floor(hash2(tx, ty, 8) * 9), y - 4);
            else if (h < 0.15) drawFrame(ctx, decorAtlas, hash2(tx, ty, 9) < 0.5 ? 'flower' : 'flowerBlue', x + 5, y - 6);
            else if (h < 0.165) drawFrame(ctx, decorAtlas, 'rock', x + 2, y - 7);
            else if (h < 0.18 && theme.id === 'forest') drawFrame(ctx, decorAtlas, 'mushroom', x + 4, y - 6);
            else if (h < 0.18 && theme.id !== 'forest') drawFrame(ctx, decorAtlas, 'bush', x - 2, y - 10);
            if (theme.id !== 'forest' && h > 0.97) drawFrame(ctx, decorAtlas, Math.floor(time / 8 + tx) % 2 ? 'torch0' : 'torch1', x + 5, y - 14);
        }
    }
}

/** 瓦片层 */
export function drawTiles(ctx, level, camX, camY, theme, tileAtlas) {
    const map = level.map;
    const fills = getFillTiles(theme);
    const tx0 = Math.floor(camX / TILE);
    const tx1 = Math.floor((camX + VIEW_W) / TILE) + 1;
    const ty0 = Math.floor(camY / TILE);
    const ty1 = Math.floor((camY + VIEW_H) / TILE) + 1;
    const outline = theme.outline;

    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            const v = getTile(map, tx, ty);
            if (v === T.EMPTY) continue;
            const x = tx * TILE - camX;
            const y = ty * TILE - camY;
            if (v === T.SOLID) {
                const mask = solidMask(map, tx, ty);
                ctx.drawImage(fills[Math.floor(hash2(tx, ty, 1) * 3)], x, y);
                if (!(mask & 1)) drawFrame(ctx, tileAtlas, 'grassTop', x, y);
                ctx.fillStyle = outline;
                if (!(mask & 4)) ctx.fillRect(x, y, 1, TILE);
                if (!(mask & 8)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
                if (!(mask & 2)) ctx.fillRect(x, y + TILE - 1, TILE, 1);
            } else if (v === T.ONEWAY) {
                drawFrame(ctx, tileAtlas, 'oneway', x, y);
            } else if (v === T.SPIKE) {
                drawFrame(ctx, tileAtlas, 'spike', x, y);
            } else if (v === T.BREAK) {
                drawFrame(ctx, tileAtlas, 'breakable', x, y);
            } else if (v === T.SPRING) {
                const anim = level.springAnim;
                const pressed = anim && anim.tx === tx && anim.ty === ty && anim.t < 8;
                drawFrame(ctx, tileAtlas, pressed ? 'spring1' : 'spring0', x, y);
            }
        }
    }
}
