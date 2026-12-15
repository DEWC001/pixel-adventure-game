// 实体绘制：玩家（含武器、围巾、残影）、敌人、拾取物、场景物件、投射物
import { VIEW_W, VIEW_H, TILE } from '../core/constants.js';
import { PLAYER } from '../data/tuning.js';
import { WEAPONS } from '../data/weapons.js';
import { PLAYER_SHEET } from '../data/sprites/player.js';
import { drawFrame, drawFrameRotated, drawFrameTinted } from './atlas.js';
import { renderPos } from '../game/player.js';

const SPRITE_OFF_X = -3;
const SPRITE_OFF_Y = -1;
const COIN_FRAMES = ['coin0', 'coin1', 'coin2', 'coin1'];

function lerpPos(body, alpha) {
    return { x: body.px + (body.x - body.px) * alpha, y: body.py + (body.y - body.py) * alpha };
}

export function spriteOffY(frameName) {
    return String(frameName).startsWith('crouch') ? -11 : SPRITE_OFF_Y;
}

export function playerDrawPos(player, alpha) {
    const pos = renderPos(player, alpha);
    return { x: pos.x + SPRITE_OFF_X, y: pos.y + spriteOffY(player.poseFrame) };
}

/** 围巾：用轨迹点画一条随速度摆动的红围巾 */
function drawScarf(ctx, player, sx, sy, time, camX, camY) {
    const trail = player.trail;
    if (trail.length < 3) return;
    const speed = Math.abs(player.body.vx) + Math.abs(player.body.vy);
    const f = player.facing;
    const rootX = sx + (f > 0 ? 6.5 : 9.5);
    const offY = spriteOffY(player.poseFrame);
    const rootY = sy + (offY === -11 ? 20 : 9.5);
    ctx.strokeStyle = '#b8202f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    const segs = Math.min(6, trail.length - 1);
    for (let i = 1; i <= segs; i++) {
        const t = trail[i];
        const wave = Math.sin(time * 0.35 + i * 0.9) * (0.6 + speed * 0.25);
        const tx = t.x + SPRITE_OFF_X + (f > 0 ? 6.5 : 9.5) - f * i * 0.6 - camX;
        const ty = t.y + offY + (offY === -11 ? 20 : 9.5) + i * 0.5 + wave - camY;
        ctx.lineTo(tx, ty);
    }
    ctx.stroke();
    ctx.fillStyle = '#e63946';
    const last = trail[segs];
    if (last) ctx.fillRect(Math.round(last.x + SPRITE_OFF_X + (f > 0 ? 6.5 : 9.5) - f * segs * 0.6 - camX) - 1, Math.round(last.y + offY + (offY === -11 ? 20 : 9.5) + segs * 0.5 - camY) - 1, 3, 3);
}

function handPosition(player, sx, sy) {
    const anchor = PLAYER_SHEET.hands[player.handPose] || PLAYER_SHEET.hands.idle;
    if (player.facing > 0) return { x: sx + anchor[0], y: sy + anchor[1] };
    return { x: sx + (PLAYER_SHEET.w - anchor[0]), y: sy + anchor[1] };
}

export function drawPlayer(ctx, g, player, camX, camY, alpha, time, flashColor = null) {
    if (player.dead && player.deathTime > PLAYER.deathFrames - 10) return;
    const pos = playerDrawPos(player, alpha);
    const sx = Math.round(pos.x - camX);
    const sy = Math.round(pos.y - camY);
    const flip = player.facing < 0;
    const weapon = WEAPONS[player.weapon];
    const blink = player.invuln > 0 && !player.dead && Math.floor(player.invuln / 3) % 2 === 0;

    ctx.save();
    if (blink) ctx.globalAlpha = 0.55;
    if (player.dead) {
        const t = Math.min(1, player.deathTime / 20);
        ctx.translate(sx + 8, sy + 24);
        ctx.rotate(player.facing * t * Math.PI / 2);
        ctx.translate(-8, -24);
        ctx.globalAlpha = 1 - Math.max(0, player.deathTime - 30) / 20;
    }

    drawScarf(ctx, player, sx, sy, time, camX, camY);

    // 背在背后的武器
    if (player.weaponVisible === 'back' && player.weapon !== 'fist') {
        const atlas = g.weapons[player.weapon];
        if (atlas) {
            const bx = sx + (flip ? 9 : 7);
            const by = sy + 13;
            drawFrameRotated(ctx, atlas, player.weapon, bx, by, atlas.pivot, flip ? Math.PI + 1.15 : -1.15, flip);
        }
    }

    drawFrame(ctx, g.player, player.poseFrame, sx, sy, flip);

    // 手中的武器
    if (player.weaponVisible === 'hand' && player.weapon !== 'fist') {
        const atlas = g.weapons[player.weapon];
        if (atlas) {
            const hand = handPosition(player, sx, sy);
            const angle = flip ? Math.PI - player.weaponAngle : player.weaponAngle;
            const ext = player.weaponExtend;
            const wx = hand.x + Math.cos(angle) * ext;
            const wy = hand.y + Math.sin(angle) * ext;
            drawFrameRotated(ctx, atlas, player.weapon, wx, wy, atlas.pivot, angle, flip);
        }
    }

    if (flashColor) {
        drawFrameTinted(ctx, g.player, player.poseFrame, sx, sy, flashColor, 0.85, flip);
    }
    ctx.restore();
}

export function drawPlayerGhost(ctx, g, ghost, camX, camY) {
    const sx = Math.round(ghost.x + SPRITE_OFF_X - camX);
    const sy = Math.round(ghost.y + SPRITE_OFF_Y - camY);
    drawFrameTinted(ctx, g.player, ghost.frame, sx, sy, ghost.color, 0.55 * (1 - ghost.t / ghost.life), ghost.f < 0);
}

function enemyFrame(e, time) {
    switch (e.type) {
        case 'slime':
            if (e.state === 'hop') return e.body.vy < 0 ? 'hop' : 'squash';
            return Math.floor((time + e.phase * 10) / 50) % 2 ? 'squash' : 'idle';
        case 'bat':
            return Math.floor((time + e.phase * 10) / 6) % 2 ? 'up' : 'down';
        case 'skeleton':
            if (e.state === 'guard') return 'guard';
            if (e.state === 'attack') return 'attack';
            if (e.state === 'walk') return Math.floor(time / 9) % 2 ? 'walk' : 'idle';
            return 'idle';
        case 'thrower':
            return e.state === 'windup' ? 'throw' : 'idle';
        case 'plant':
            return e.state === 'windup' ? 'open' : 'idle';
        case 'charger':
            if (e.state === 'charge') return 'charge';
            if (e.state === 'windup') return Math.floor(time / 4) % 2 ? 'idle' : 'charge';
            if (e.state === 'walk') return Math.floor(time / 8) % 2 ? 'walk' : 'idle';
            return 'idle';
        default:
            return 'idle';
    }
}

export function drawEnemies(ctx, g, level, camX, camY, alpha, time) {
    for (const e of level.enemies) {
        if (e.dead && e.deathTimer > 40) continue;
        const pos = lerpPos(e.body, alpha);
        const atlas = g.enemies[e.type];
        if (!atlas) continue;
        let sx = Math.round(pos.x + e.body.w / 2 - atlas.w / 2 - camX);
        const sy = Math.round(pos.y + e.body.h - atlas.h - camY);
        const flip = e.facing > 0;
        ctx.save();
        if (e.dead) {
            const t = e.deathTimer / 40;
            ctx.globalAlpha = 1 - t;
            ctx.translate(sx + atlas.w / 2, sy + atlas.h);
            ctx.scale(1 + t * 0.3, Math.max(0.1, 1 - t));
            ctx.translate(-(sx + atlas.w / 2), -(sy + atlas.h));
        }
        const frame = enemyFrame(e, time);
        drawFrame(ctx, atlas, frame, sx, sy, flip);
        if (e.elite) drawFrameTinted(ctx, atlas, frame, sx, sy, '#ff6b6b', 0.28, flip);
        if (e.flash > 0) drawFrameTinted(ctx, atlas, frame, sx, sy, '#ffffff', 0.85, flip);
        ctx.restore();

        // 预告提示：举盾 / 蓄力时头顶显示感叹标记
        if (!e.dead && (e.state === 'guard' || e.state === 'windup')) {
            const bounce = Math.floor(time / 6) % 2;
            ctx.fillStyle = '#ffbe0b';
            ctx.fillRect(sx + atlas.w / 2 - 1, sy - 10 - bounce, 2, 5);
            ctx.fillRect(sx + atlas.w / 2 - 1, sy - 3 - bounce, 2, 2);
        }
        // 受伤后显示血条
        if (!e.dead && e.hp < e.maxHp && e.maxHp > 1) {
            const w = 14;
            const bx = Math.round(pos.x + e.body.w / 2 - w / 2 - camX);
            const by = Math.round(pos.y - 6 - camY);
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(bx - 1, by - 1, w + 2, 4);
            ctx.fillStyle = '#ff4d4d';
            ctx.fillRect(bx, by, Math.round(w * (e.hp / e.maxHp)), 2);
        }
        void sx;
    }
}

export function drawPickups(ctx, g, level, camX, camY, time) {
    const items = g.items;
    for (const c of level.pickups.coins) {
        if (c.taken) continue;
        const bob = c.grounded || !c.dropped ? Math.round(Math.sin(time * 0.1 + c.phase) * 1.5) : 0;
        const frame = COIN_FRAMES[Math.floor((time * 0.6 + c.phase * 3)) % 4];
        drawFrame(ctx, items, frame, c.x - camX, c.y + bob - camY);
    }
    for (const c of level.pickups.potions) {
        if (c.taken) continue;
        drawFrame(ctx, items, 'potion', c.x - camX, c.y + Math.round(Math.sin(time * 0.08 + c.phase) * 1.5) - camY);
    }
    for (const c of level.pickups.crystals) {
        if (c.taken) continue;
        const bob = Math.round(Math.sin(time * 0.07 + c.phase) * 2);
        const frame = Math.floor(time / 16 + c.phase) % 2 ? 'crystal1' : 'crystal0';
        drawFrame(ctx, items, frame, c.x - camX, c.y + bob - camY);
        if ((time + c.phase * 7) % 40 < 6) drawFrame(ctx, items, 'sparkle', c.x + 7 - camX, c.y - 3 + bob - camY);
    }
}

export function drawObjects(ctx, g, level, camX, camY, time, alpha = 1, tileAtlas = null) {
    const items = g.items;
    for (const c of level.checkpoints) {
        drawFrame(ctx, items, c.active ? 'flagOn' : 'flagOff', c.x - 6 - camX, c.y - 24 - camY);
        if (c.active && time % 30 < 4) drawFrame(ctx, items, 'sparkle', c.x - 2 - camX, c.y - 28 - camY);
    }
    if (level.goal && !level.data.boss) {
        const gx = level.goal.x + 8 - 16 - camX;
        const gy = level.goal.y - 40 - camY;
        drawFrame(ctx, items, 'gate', gx, gy);
        if (time % 50 < 5) drawFrame(ctx, items, 'sparkle', gx + 8 + (time % 100 < 50 ? 0 : 14), gy + 10);
    }
    for (const s of level.signs) {
        drawFrame(ctx, items, 'sign', s.tx * TILE + 2 - camX, (s.ty + 1) * TILE - 12 - camY);
    }
    for (const m of level.movers) {
        const x = Math.round(m.px + (m.x - m.px) * alpha - camX);
        const y = Math.round(m.py + (m.y - m.py) * alpha - camY);
        for (let i = 0; i < m.w / TILE; i++) drawFrame(ctx, tileAtlas, 'oneway', x + i * TILE, y);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x, y + 5, m.w, 1);
    }
    if (level.bossGate) {
        const bx = Math.round(level.bossGate.x - camX);
        const by = Math.round(level.bossGate.y - camY);
        for (let i = 0; i < 2; i++) drawFrame(ctx, items, 'bossGate', bx, by + i * 32 - 32);
    }
}

export function drawProjectiles(ctx, g, level, camX, camY, time, tileAtlas = null) {
    const items = g.items;
    for (const p of level.projectiles) {
        const x = p.x - camX;
        const y = p.y - camY;
        if (p.type === 'spear') {
            const atlas = { canvas: items.canvas, get: name => items.get(name), pivot: [6, 1] };
            const angle = p.stuck ? Math.PI / 2 : Math.atan2(p.vy, p.vx);
            const frame = items.get('spearProjectile');
            if (frame) {
                ctx.save();
                ctx.translate(Math.round(x + 6), Math.round(y + 1));
                ctx.rotate(angle);
                ctx.drawImage(items.canvas, frame.sx, frame.sy, frame.w, frame.h, -6, -1, frame.w, frame.h);
                ctx.restore();
            }
            void atlas;
        } else if (p.type === 'bomb') {
            const pulse = Math.floor(time / 6) % 2 && p.life < 60;
            drawFrame(ctx, items, 'bomb', x, y);
            if (pulse) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(Math.round(x + 2), Math.round(y + 2), 4, 4);
            }
        } else if (p.type === 'rock') {
            ctx.save();
            ctx.translate(Math.round(x + 5), Math.round(y + 5));
            ctx.rotate(time * 0.1 + p.x);
            drawFrame(ctx, items, 'rock', -5, -5);
            ctx.restore();
        } else if (p.type === 'wave') {
            drawFrame(ctx, items, 'wave', x, y, p.dir < 0);
        } else if (p.type === 'shock') {
            ctx.fillStyle = '#b7e4c7';
            const h = 12;
            ctx.beginPath();
            ctx.moveTo(Math.round(x - 5), Math.round(y + p.h));
            ctx.lineTo(Math.round(x + p.w / 2), Math.round(y + p.h - h));
            ctx.lineTo(Math.round(x + p.w + 5), Math.round(y + p.h));
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(x + p.w / 2 - 1), Math.round(y + p.h - h), 2, Math.round(h * 0.6));
        } else if (p.type === 'spikeBurst') {
            const t = 1 - p.life / 40;
            const rise = t < 0.3 ? 0 : t < 0.5 ? (t - 0.3) / 0.2 : t > 0.8 ? (1 - t) / 0.2 : 1;
            if (rise > 0) {
                ctx.save();
                ctx.translate(Math.round(x), Math.round(y + p.h));
                ctx.scale(1, rise);
                drawFrame(ctx, tileAtlas, 'spike', 0, -16);
                ctx.restore();
            } else {
                ctx.fillStyle = '#ffbe0b';
                ctx.fillRect(Math.round(x + 2), Math.round(y + p.h - 2), 8, 2);
            }
        }
    }
}

/** 调试：显示判定盒 */
export function drawDebugBoxes(ctx, level, camX, camY) {
    ctx.lineWidth = 1;
    const box = (r, color) => {
        ctx.strokeStyle = color;
        ctx.strokeRect(Math.round(r.x - camX) + 0.5, Math.round(r.y - camY) + 0.5, Math.round(r.w), Math.round(r.h));
    };
    box(level.player.body, '#00ff00');
    if (level.lastHitbox && level.lastHitbox.t > 0) box(level.lastHitbox.rect, '#ffff00');
    for (const e of level.enemies) {
        if (e.dead) continue;
        box(e.body, '#ff0000');
        if (e.attackBox) box(e.attackBox, '#ff00ff');
    }
    for (const p of level.projectiles) box(p, '#ff8800');
    if (level.boss && level.boss.active) {
        box(level.boss.body, '#ff0000');
        if (level.boss.attackBox) box(level.boss.attackBox, '#ff00ff');
    }
    void VIEW_W;
    void VIEW_H;
}
