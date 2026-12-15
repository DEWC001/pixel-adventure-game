// 敌人行为与投射物。逻辑与渲染分离：这里只更新状态，绘制在 render 层
import { createBody, moveBody } from '../engine/physics.js';
import { ENEMIES, ELITE_MODIFIERS } from '../data/enemies.js';
import { sign, rectsOverlap } from '../core/math.js';
import { getTile, isSolidTile, tilesInRect, T } from '../engine/tilemap.js';
import { TILE } from '../core/constants.js';

let nextId = 1;

/**
 * @param {string} type
 * @param {number} x 中心 x
 * @param {number} y 脚底 y（站立面）
 */
export function createEnemy(type, x, y, options = {}) {
    const base = ENEMIES[type];
    if (!base) throw new Error(`unknown enemy type: ${type}`);
    const elite = Boolean(options.elite);
    const mod = elite ? ELITE_MODIFIERS : null;
    const w = base.w;
    const h = base.h;
    const body = createBody(x - w / 2, y - h, w, h);
    const hp = Math.round(base.hp * (mod?.hp ?? 1));
    return {
        id: nextId++,
        type,
        def: base,
        elite,
        body,
        hp,
        maxHp: hp,
        facing: options.facing ?? -1,
        state: 'idle',
        timer: 0,
        idleTime: 40,
        hitstun: 0,
        flash: 0,
        dead: false,
        deathTimer: 0,
        anchorX: x,
        anchorY: y,
        homeX: x,
        phase: Math.random() * Math.PI * 2,
        coins: base.coins * (mod?.coins ?? 1),
        speed: (base.speed || 0) * (mod?.speed ?? 1),
        shieldUp: Boolean(base.shield),
        cooldown: 60,
        animFrame: 0,
        active: true
    };
}

/** 前方是否有地面（防止走下悬崖） */
function groundAhead(map, e) {
    const b = e.body;
    const tx = Math.floor((b.x + (e.facing > 0 ? b.w + 2 : -2)) / TILE);
    const ty = Math.floor((b.y + b.h + 2) / TILE);
    return isSolidTile(getTile(map, tx, ty)) || getTile(map, tx, ty) === T.ONEWAY;
}

function wallAhead(map, e) {
    const b = e.body;
    const tx = Math.floor((b.x + (e.facing > 0 ? b.w + 2 : -2)) / TILE);
    return isSolidTile(getTile(map, tx, Math.floor((b.y + b.h - 4) / TILE)));
}

function playerCenter(p) {
    return { x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h / 2 };
}

function distanceToPlayer(e, p) {
    const c = playerCenter(p);
    const ex = e.body.x + e.body.w / 2;
    const ey = e.body.y + e.body.h / 2;
    return Math.hypot(c.x - ex, c.y - ey);
}

function facePlayer(e, p) {
    const c = playerCenter(p);
    e.facing = c.x < e.body.x + e.body.w / 2 ? -1 : 1;
}

/**
 * ctx = { map, movers, player, hooks, rng, projectiles }
 */
export function updateEnemy(e, ctx) {
    const { map, movers, player, hooks } = ctx;
    const b = e.body;
    if (e.flash > 0) e.flash--;

    if (e.dead) {
        e.deathTimer++;
        return;
    }

    // 受击硬直：击退 + 重力
    if (e.hitstun > 0) {
        e.hitstun--;
        b.vx *= 0.88;
        if (e.type !== 'bat') b.vy = Math.min(b.vy + 0.3, 6);
        moveBody(b, map, movers);
        if (e.hitstun === 0) {
            e.state = 'idle';
            e.timer = 0;
        }
        return;
    }

    switch (e.type) {
        case 'slime': updateSlime(e, ctx); break;
        case 'bat': updateBat(e, ctx); break;
        case 'skeleton': updateSkeleton(e, ctx); break;
        case 'thrower': updateThrower(e, ctx); break;
        case 'plant': updatePlant(e, ctx); break;
        case 'charger': updateCharger(e, ctx); break;
        default: break;
    }

    // 物理推进：飞行与静止类不参与重力
    if (e.type === 'bat') return;
    if (e.def.static) {
        b.vx = 0;
        b.vy = 0;
        return;
    }
    b.vy = Math.min(b.vy + 0.3, 6);
    moveBody(b, map, movers);
    if (b.hitWall !== 0 && e.type === 'charger' && e.state === 'charge') {
        onChargeWall(e, ctx);
    }
}

function updateSlime(e, ctx) {
    const { player, rng, hooks } = ctx;
    const b = e.body;
    e.timer++;
    const dist = distanceToPlayer(e, player);
    if (e.state === 'idle') {
        b.vx = 0;
        if (b.onGround && e.timer >= e.idleTime) {
            if (dist < e.def.aggro && !player.dead) facePlayer(e, player);
            e.state = 'hop';
            e.timer = 0;
            b.vy = e.def.hopVy;
            b.vx = e.facing * e.speed;
            b.onGround = false;
        }
    } else if (e.state === 'hop') {
        b.vx = e.facing * e.speed;
        if (b.onGround) {
            e.state = 'idle';
            e.timer = 0;
            e.idleTime = rng.int(e.def.idleMin, e.def.idleMax);
            hooks.onEnemyLand?.(e);
        }
    }
}

function updateBat(e, ctx) {
    const { player } = ctx;
    const b = e.body;
    e.timer++;
    const c = playerCenter(player);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const dist = Math.hypot(c.x - cx, c.y - cy);
    e.phase += 0.12;

    if (e.state === 'idle') {
        const tx = e.anchorX - b.w / 2;
        const ty = e.anchorY - b.h / 2 + Math.sin(e.phase) * 4;
        b.vx = (tx - b.x) * 0.05;
        b.vy = (ty - b.y) * 0.05;
        if (dist < e.def.aggro && !player.dead) {
            e.state = 'chase';
            hooksEnemyAlert(ctx, e);
        }
    } else {
        const dx = c.x - cx;
        const dy = c.y - cy - 6 + Math.sin(e.phase * 1.5) * e.def.waveAmp;
        const len = Math.max(1, Math.hypot(dx, dy));
        b.vx = (dx / len) * e.def.speed * (e.elite ? 1.2 : 1);
        b.vy = (dy / len) * e.def.speed * (e.elite ? 1.2 : 1);
        if (dist > e.def.aggro * 1.8 || player.dead) e.state = 'idle';
    }
    e.facing = b.vx < 0 ? -1 : 1;
    b.px = b.x;
    b.py = b.y;
    b.x += b.vx;
    b.y += b.vy;
}

function hooksEnemyAlert(ctx, e) {
    ctx.hooks.onEnemyAlert?.(e);
}

function updateSkeleton(e, ctx) {
    const { map, player, hooks } = ctx;
    const b = e.body;
    const c = playerCenter(player);
    const ex = b.x + b.w / 2;
    const dx = c.x - ex;
    const dist = Math.abs(dx);
    e.timer++;

    switch (e.state) {
        case 'idle':
        case 'walk': {
            e.shieldUp = true;
            b.vx = e.facing * e.speed;
            if (b.hitWall !== 0 || !groundAhead(map, e)) e.facing *= -1;
            if (dist < e.def.aggro && Math.abs(c.y - (b.y + b.h / 2)) < 24 && sign(dx) === e.facing && !player.dead) {
                e.state = 'guard';
                e.timer = 0;
                b.vx = 0;
            }
            e.state = b.vx === 0 ? 'idle' : 'walk';
            break;
        }
        case 'guard': {
            e.shieldUp = true;
            b.vx = 0;
            facePlayer(e, player);
            if (e.timer >= e.def.windup) {
                e.state = 'attack';
                e.timer = 0;
                e.shieldUp = false;
                b.vx = e.facing * 2.2;
                hooks.onEnemyAttack?.(e);
            }
            break;
        }
        case 'attack': {
            b.vx *= 0.8;
            e.attackBox = e.timer < e.def.attackFrames
                ? { x: e.facing > 0 ? b.x + b.w : b.x - e.def.reach, y: b.y + 4, w: e.def.reach, h: 18 }
                : null;
            if (e.timer >= e.def.attackFrames + 6) {
                e.state = 'recover';
                e.timer = 0;
                e.attackBox = null;
            }
            break;
        }
        case 'recover': {
            b.vx = 0;
            e.shieldUp = false;
            if (e.timer >= e.def.recover) {
                e.state = 'walk';
                e.timer = 0;
            }
            break;
        }
        default:
            break;
    }
}

function updateThrower(e, ctx) {
    const { player, hooks, projectiles } = ctx;
    const b = e.body;
    e.timer++;
    if (e.cooldown > 0) e.cooldown--;
    facePlayer(e, player);
    const dist = distanceToPlayer(e, player);
    if (e.state === 'idle') {
        if (e.cooldown <= 0 && dist < e.def.aggro && !player.dead) {
            e.state = 'windup';
            e.timer = 0;
        }
    } else if (e.state === 'windup') {
        if (e.timer >= e.def.windup) {
            const dir = e.facing;
            projectiles.push(createProjectile('spear', b.x + b.w / 2 + dir * 8, b.y + 6, dir * 3.4, -2.4, { damage: e.def.damage }));
            hooks.onEnemyAttack?.(e);
            e.state = 'idle';
            e.cooldown = e.def.cooldown;
        }
    }
}

function updatePlant(e, ctx) {
    const { player, hooks, projectiles } = ctx;
    const b = e.body;
    e.timer++;
    if (e.cooldown > 0) e.cooldown--;
    facePlayer(e, player);
    const dist = distanceToPlayer(e, player);
    if (e.state === 'idle') {
        if (e.cooldown <= 0 && dist < e.def.aggro && !player.dead) {
            e.state = 'windup';
            e.timer = 0;
        }
    } else if (e.state === 'windup') {
        if (e.timer >= e.def.windup) {
            const dir = e.facing;
            const dx = playerCenter(player).x - (b.x + b.w / 2);
            const vx = Math.max(-3.2, Math.min(3.2, dx / 48));
            projectiles.push(createProjectile('bomb', b.x + b.w / 2, b.y + 2, vx, -5, { damage: e.def.damage }));
            hooks.onEnemyAttack?.(e);
            e.state = 'idle';
            e.cooldown = e.def.cooldown;
        }
    }
}

function updateCharger(e, ctx) {
    const { map, player, hooks } = ctx;
    const b = e.body;
    const c = playerCenter(player);
    const ex = b.x + b.w / 2;
    const dx = c.x - ex;
    e.timer++;

    switch (e.state) {
        case 'idle':
        case 'walk': {
            b.vx = e.facing * e.speed;
            if (b.hitWall !== 0 || !groundAhead(map, e)) e.facing *= -1;
            const inFront = sign(dx) === e.facing;
            if (inFront && Math.abs(dx) < e.def.aggro && Math.abs(c.y - (b.y + b.h / 2)) < 28 && !player.dead) {
                e.state = 'windup';
                e.timer = 0;
                b.vx = 0;
            }
            e.state = b.vx === 0 ? 'idle' : 'walk';
            break;
        }
        case 'windup': {
            b.vx = -e.facing * 0.4;
            if (e.timer >= e.def.windup) {
                e.state = 'charge';
                e.timer = 0;
                hooks.onEnemyAttack?.(e);
            }
            break;
        }
        case 'charge': {
            b.vx = e.facing * e.def.chargeSpeed;
            if (!groundAhead(map, e) && b.onGround) {
                // 悬崖前急停
                e.state = 'skid';
                e.timer = 0;
            }
            if (e.timer > 150) {
                e.state = 'skid';
                e.timer = 0;
            }
            break;
        }
        case 'skid': {
            b.vx *= 0.8;
            if (e.timer >= 24) {
                e.state = 'walk';
                e.timer = 0;
            }
            break;
        }
        case 'stunned': {
            b.vx = 0;
            if (e.timer >= e.def.stun) {
                e.state = 'walk';
                e.timer = 0;
            }
            break;
        }
        default:
            break;
    }
}

function onChargeWall(e, ctx) {
    const { map, hooks, particles } = ctx;
    e.state = 'stunned';
    e.timer = 0;
    e.body.vx = 0;
    // 撞碎面前的易碎墙
    const b = e.body;
    const probe = { x: e.facing > 0 ? b.x + b.w : b.x - 16, y: b.y, w: 16, h: b.h };
    for (const { tx, ty } of tilesInRect(map, probe, T.BREAK)) {
        ctx.hooks.onBreakTile?.(tx, ty);
    }
    void particles;
    hooks.onEnemyStunned?.(e);
}

/**
 * 玩家攻击命中敌人。hit = { damage, kbX, kbY, launch, stun, sourceX, dir, guardBreak }
 * @returns {'none'|'blocked'|'hit'|'kill'}
 */
export function hitEnemy(e, hit) {
    if (e.dead || !e.active) return 'none';
    const b = e.body;
    const fromFront = sign(hit.sourceX - (b.x + b.w / 2)) === e.facing;

    if (e.def.shield && e.shieldUp && fromFront) {
        if (!hit.guardBreak) {
            b.vx += hit.dir * 0.6;
            return 'blocked';
        }
        // 破盾：长时间硬直
        e.shieldUp = false;
        e.hitstun = 50;
        e.state = 'stagger';
        e.flash = 8;
        b.vx = hit.dir * 2;
        return 'hit';
    }

    e.hp -= hit.damage;
    e.flash = 6;
    e.hitstun = hit.stun;
    e.state = 'hit';
    e.attackBox = null;
    b.vx = hit.dir * hit.kbX;
    if (hit.launch || hit.kbY < 0) {
        b.vy = hit.kbY;
        b.onGround = false;
        b.groundMover = null;
    }
    if (e.hp <= 0) {
        e.dead = true;
        e.deathTimer = 0;
        return 'kill';
    }
    return 'hit';
}

// ---------- 投射物 ----------

export function createProjectile(type, x, y, vx, vy, options = {}) {
    const sizes = { spear: [12, 3], bomb: [8, 8], rock: [10, 10], wave: [16, 6], shock: [12, 14], leaf: [6, 6] };
    const [w, h] = sizes[type] || [8, 8];
    return {
        type,
        x: x - w / 2,
        y: y - h / 2,
        w, h,
        vx, vy,
        gravity: options.gravity ?? (type === 'wave' || type === 'shock' ? 0 : 0.22),
        damage: options.damage ?? 1,
        life: options.life ?? 600,
        dead: false,
        stuck: false,
        rotate: type === 'spear',
        dir: sign(vx) || 1,
        fromBoss: Boolean(options.fromBoss)
    };
}

export function updateProjectile(p, ctx) {
    if (p.dead) return;
    const { map, hooks } = ctx;
    p.life--;
    if (p.life <= 0) {
        p.dead = true;
        return;
    }
    if (p.stuck) return;

    p.vy += p.gravity;
    p.x += p.vx;
    p.y += p.vy;

    const tileAt = (px, py) => getTile(map, Math.floor(px / TILE), Math.floor(py / TILE));
    const bottomTile = tileAt(p.x + p.w / 2, p.y + p.h);
    const sideTile = tileAt(p.x + (p.vx > 0 ? p.w : 0), p.y + p.h / 2);

    if (p.type === 'bomb') {
        if ((p.vy > 0 && isSolidTile(bottomTile)) || p.life < 30) {
            explodeBomb(p, ctx);
        }
    } else if (p.type === 'spear') {
        if (isSolidTile(sideTile) || (p.vy > 0 && isSolidTile(bottomTile))) {
            p.stuck = true;
            p.life = Math.min(p.life, 90);
            hooks.onProjectileStuck?.(p);
        }
    } else if (p.type === 'rock') {
        if (p.vy > 0 && isSolidTile(bottomTile)) {
            p.dead = true;
            hooks.onProjectileImpact?.(p);
        }
    } else if (p.type === 'shock') {
        if (isSolidTile(sideTile) || p.life <= 1) {
            p.dead = true;
        }
    } else if (p.type === 'wave') {
        if (isSolidTile(sideTile)) p.dead = true;
    }
}

function explodeBomb(p, ctx) {
    p.dead = true;
    ctx.hooks.onBombExplode?.(p);
}

/** 投射物伤害判定盒（炸弹爆炸时用一个圆形范围） */
export function projectileHurtbox(p) {
    if (p.type === 'bomb') return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    return { x: p.x, y: p.y, w: p.w, h: p.h };
}

export function overlapsPlayer(p, player) {
    if (p.dead || p.stuck) return false;
    return rectsOverlap(projectileHurtbox(p), player.body);
}
