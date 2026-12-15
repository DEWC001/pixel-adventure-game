// Boss 行为。每个 Boss 有状态机、阶段切换与"韧性"（poise）硬直
import { createBody, moveBody } from '../engine/physics.js';
import { sign, rectsOverlap } from '../core/math.js';
import { createEnemy, createProjectile } from './enemies.js';

export const BOSSES = {
    golem: {
        id: 'golem',
        name: '苔岩巨像',
        w: 44,
        h: 44,
        hp: 40,
        contact: 2,
        poise: 10,
        idlePhase1: 44,
        idlePhase2: 26,
        coins: 40,
        windupMul: { 1: 1, 2: 0.75 }
    },
    guardian: {
        id: 'guardian',
        name: '遗迹守卫者',
        w: 36,
        h: 52,
        hp: 55,
        contact: 2,
        poise: 12,
        idlePhase1: 40,
        idlePhase2: 24,
        coins: 60,
        windupMul: { 1: 1, 2: 0.7 }
    },
    shadowlord: {
        id: 'shadowlord',
        name: '暗影领主',
        w: 22,
        h: 38,
        hp: 80,
        contact: 2,
        poise: 8,
        idlePhase1: 36,
        idlePhase2: 22,
        idlePhase3: 14,
        coins: 120,
        windupMul: { 1: 1, 2: 0.8, 3: 0.6 }
    }
};

let nextBossId = 5000;

export function createBoss(type, x, groundY) {
    const def = BOSSES[type];
    if (!def) throw new Error(`unknown boss: ${type}`);
    const body = createBody(x - def.w / 2, groundY - def.h, def.w, def.h);
    return {
        id: nextBossId++,
        type,
        def,
        body,
        hp: def.hp,
        maxHp: def.hp,
        phase: 1,
        facing: -1,
        state: 'intro',
        timer: 0,
        hitstun: 0,
        flash: 0,
        dead: false,
        deathTimer: 0,
        poise: def.poise,
        attackBox: null,
        active: false,
        windup: 0,
        action: null,
        arena: null
    };
}

function center(b) {
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

function windupTime(boss, base) {
    return Math.round(base * (boss.def.windupMul[boss.phase] || 1));
}

function startAction(boss, action, ctx) {
    boss.action = action;
    boss.state = 'windup';
    boss.timer = 0;
    boss.windup = {
        swipe: windupTime(boss, 32),
        slam: windupTime(boss, 26),
        summon: windupTime(boss, 36),
        charge: windupTime(boss, 34),
        spikes: windupTime(boss, 30),
        combo: windupTime(boss, 24),
        teleport: windupTime(boss, 20)
    }[action] || 30;
    ctx.hooks.onBossWindup?.(boss, action);
}

export function updateBoss(boss, ctx) {
    const { map, movers, player, hooks } = ctx;
    const b = boss.body;
    if (!boss.active || boss.dead) {
        if (boss.dead) boss.deathTimer++;
        return;
    }
    if (boss.flash > 0) boss.flash--;
    boss.timer++;

    const pc = center(player.body);
    const bc = center(b);

    if (boss.hitstun > 0) {
        boss.hitstun--;
        b.vy = Math.min(b.vy + 0.3, 6);
        moveBody(b, map, movers);
        return;
    }

    if (boss.facing === 0) boss.facing = pc.x < bc.x ? -1 : 1;

    switch (boss.type) {
        case 'golem': updateGolem(boss, ctx, pc, bc); break;
        case 'guardian': updateGuardian(boss, ctx, pc, bc); break;
        case 'shadowlord': updateShadowlord(boss, ctx, pc, bc); break;
        default: break;
    }

    // 限制在竞技场内
    if (boss.arena) {
        if (b.x < boss.arena.left) {
            b.x = boss.arena.left;
            b.vx = 0;
        }
        const right = boss.arena.right - b.w;
        if (b.x > right) {
            b.x = right;
            b.vx = 0;
        }
    }
}

function clampToArena(boss, x) {
    if (!boss.arena) return x;
    return Math.max(boss.arena.left, Math.min(boss.arena.right - boss.body.w, x));
}

function spawnShockwaves(boss, ctx, both) {
    const b = boss.body;
    const gy = b.y + b.h;
    const dirs = both ? [-1, 1] : [boss.facing];
    for (const dir of dirs) {
        ctx.projectiles.push(createProjectile('shock', b.x + b.w / 2 + dir * (b.w / 2 + 4), gy - 8, dir * 3, 0, { damage: 2, life: 70, fromBoss: true }));
    }
    ctx.vfx.add({ type: 'shock', x: b.x + b.w / 2, y: gy, groundY: gy, dir: 1, speed: 3, height: 18, color: '#b7e4c7', life: 30 });
    ctx.vfx.add({ type: 'shock', x: b.x + b.w / 2, y: gy, groundY: gy, dir: -1, speed: 3, height: 18, color: '#b7e4c7', life: 30 });
}

function spawnRocks(boss, ctx, count) {
    const { rng } = ctx;
    for (let i = 0; i < count; i++) {
        const x = boss.arena ? rng.range(boss.arena.left + 20, boss.arena.right - 20) : boss.body.x + rng.range(-60, 60);
        ctx.projectiles.push(createProjectile('rock', x, ctx.camera ? ctx.camera.y - 12 : boss.body.y - 160, rng.range(-0.3, 0.3), 1.5, { damage: 2, life: 400, fromBoss: true }));
    }
}

function enterRecover(boss, frames) {
    boss.state = 'recover';
    boss.timer = 0;
    boss.recover = frames;
    boss.attackBox = null;
}

// ---------- 第一章：苔岩巨像 ----------

function updateGolem(boss, ctx, pc, bc) {
    const b = boss.body;
    const speedMul = boss.phase === 1 ? 1 : 1.3;

    switch (boss.state) {
        case 'intro':
            b.vx = 0;
            if (boss.timer >= 80) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        case 'idle': {
            boss.facing = pc.x < bc.x ? -1 : 1;
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            const idleTime = boss.phase === 1 ? boss.def.idlePhase1 : boss.def.idlePhase2;
            if (boss.timer >= idleTime) {
                const dist = Math.abs(pc.x - bc.x);
                const r = ctx.rng.next();
                const minions = ctx.level.enemies.filter(e => !e.dead && e.summoned).length;
                if (dist < 64) startAction(boss, 'swipe', ctx);
                else if (boss.phase === 1 && minions < 2 && r < 0.3) startAction(boss, 'summon', ctx);
                else startAction(boss, 'slam', ctx);
            }
            break;
        }
        case 'windup': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.facing = pc.x < bc.x ? -1 : 1;
            if (boss.timer >= boss.windup) {
                boss.timer = 0;
                if (boss.action === 'swipe') {
                    boss.state = 'swipe';
                    b.vx = boss.facing * 2.5;
                    boss.attackBox = { x: 0, y: 0, w: 48, h: 40 };
                    ctx.hooks.onBossAttack?.(boss, 'swipe');
                } else if (boss.action === 'slam') {
                    boss.state = 'slamJump';
                    const dx = clampToArena(boss, pc.x - b.w / 2) - b.x;
                    b.vx = Math.max(-3.2, Math.min(3.2, dx / 28)) * speedMul;
                    b.vy = -6.8;
                    b.onGround = false;
                    ctx.hooks.onBossAttack?.(boss, 'slam');
                } else if (boss.action === 'summon') {
                    boss.state = 'summon';
                    boss.timer = 0;
                }
            }
            break;
        }
        case 'swipe': {
            b.vx *= 0.85;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.attackBox = boss.timer < 12
                ? { x: boss.facing > 0 ? b.x + b.w : b.x - 48, y: b.y + 2, w: 48, h: 40 }
                : null;
            if (boss.timer >= 14) enterRecover(boss, boss.phase === 1 ? 34 : 22);
            break;
        }
        case 'slamJump': {
            b.vy = Math.min(b.vy + 0.3, 8);
            moveBody(b, ctx.map, ctx.movers);
            if (b.landed) {
                spawnShockwaves(boss, ctx, true);
                ctx.hooks.onBossSlam?.(boss);
                if (boss.phase === 2) spawnRocks(boss, ctx, 3);
                enterRecover(boss, boss.phase === 1 ? 40 : 26);
            }
            break;
        }
        case 'summon': {
            b.vx = 0;
            if (boss.timer === 1) {
                ctx.hooks.onBossSummon?.(boss);
            }
            if (boss.timer >= 20) enterRecover(boss, 30);
            break;
        }
        case 'recover': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= boss.recover) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        case 'stagger': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= 100) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        default:
            break;
    }
}

// ---------- 第二章：遗迹守卫者 ----------

function updateGuardian(boss, ctx, pc, bc) {
    const b = boss.body;
    switch (boss.state) {
        case 'intro':
            b.vx = 0;
            if (boss.timer >= 80) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        case 'idle': {
            boss.facing = pc.x < bc.x ? -1 : 1;
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            const idleTime = boss.phase === 1 ? boss.def.idlePhase1 : boss.def.idlePhase2;
            if (boss.timer >= idleTime) {
                const r = ctx.rng.next();
                const dist = Math.abs(pc.x - bc.x);
                if (dist < 50) startAction(boss, 'spikes', ctx);
                else if (r < 0.55) startAction(boss, 'charge', ctx);
                else startAction(boss, 'spikes', ctx);
            }
            break;
        }
        case 'windup': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.facing = pc.x < bc.x ? -1 : 1;
            if (boss.timer >= boss.windup) {
                boss.timer = 0;
                if (boss.action === 'charge') {
                    boss.state = 'charge';
                    b.vx = boss.facing * 4.8;
                    ctx.hooks.onBossAttack?.(boss, 'charge');
                } else {
                    boss.state = 'spikes';
                    ctx.hooks.onBossAttack?.(boss, 'spikes');
                }
            }
            break;
        }
        case 'charge': {
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.attackBox = { x: b.x - 4, y: b.y, w: b.w + 8, h: b.h };
            const edge = boss.arena && (b.x <= boss.arena.left + 0.5 || b.x >= boss.arena.right - b.w - 0.5);
            if (b.hitWall !== 0 || edge) {
                boss.attackBox = null;
                boss.state = 'stunned';
                boss.timer = 0;
                ctx.hooks.onBossStunned?.(boss);
            } else if (boss.timer > 120) {
                enterRecover(boss, 20);
            }
            break;
        }
        case 'spikes': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            // 在玩家所在位置及两侧预告后升起地刺
            if (boss.timer === 1) {
                const gy = b.y + b.h;
                const xs = [pc.x, pc.x - 48, pc.x + 48];
                for (const x of xs) {
                    ctx.projectiles.push(createProjectile('spikeBurst', x, gy - 4, 0, 0, { damage: 2, life: 40, fromBoss: true }));
                }
                if (boss.phase === 2) spawnRocks(boss, ctx, 3);
            }
            if (boss.timer >= 24) enterRecover(boss, boss.phase === 1 ? 40 : 26);
            break;
        }
        case 'stunned': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= 80) enterRecover(boss, 10);
            break;
        }
        case 'recover': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= boss.recover) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        case 'stagger': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= 100) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        default:
            break;
    }
}

// ---------- 第三章：暗影领主 ----------

function updateShadowlord(boss, ctx, pc, bc) {
    const b = boss.body;
    switch (boss.state) {
        case 'intro':
            b.vx = 0;
            if (boss.timer >= 90) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        case 'idle': {
            boss.facing = pc.x < bc.x ? -1 : 1;
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            const idleTime = boss.phase === 1 ? boss.def.idlePhase1 : boss.phase === 2 ? boss.def.idlePhase2 : boss.def.idlePhase3;
            if (boss.timer >= idleTime) {
                const r = ctx.rng.next();
                const dist = Math.abs(pc.x - bc.x);
                if (dist < 60 || r < 0.35) startAction(boss, 'combo', ctx);
                else if (r < 0.7) startAction(boss, 'teleport', ctx);
                else startAction(boss, 'charge', ctx);
            }
            break;
        }
        case 'windup': {
            boss.facing = pc.x < bc.x ? -1 : 1;
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= boss.windup) {
                boss.timer = 0;
                if (boss.action === 'combo') {
                    boss.state = 'combo';
                    boss.comboStep = 0;
                    boss.stepTimer = 0;
                } else if (boss.action === 'teleport') {
                    boss.state = 'teleport';
                    const targetX = pc.x + (pc.x < bc.x ? 60 : -60);
                    boss.teleportTarget = clampToArena(boss, targetX - b.w / 2);
                    ctx.hooks.onBossTeleport?.(boss, 'out');
                } else {
                    boss.state = 'charge';
                    b.vx = boss.facing * 5.2;
                    ctx.hooks.onBossAttack?.(boss, 'charge');
                }
            }
            break;
        }
        case 'combo': {
            b.vx *= 0.8;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.stepTimer++;
            const stepLen = boss.phase >= 3 ? 18 : 22;
            const activeStart = boss.phase >= 3 ? 6 : 8;
            boss.attackBox = boss.stepTimer >= activeStart && boss.stepTimer < activeStart + 6
                ? { x: boss.facing > 0 ? b.x + b.w : b.x - 44, y: b.y - 6, w: 44, h: b.h + 6 }
                : null;
            if (boss.stepTimer === activeStart) {
                b.vx = boss.facing * 3;
                ctx.hooks.onBossAttack?.(boss, 'slash');
            }
            if (boss.stepTimer >= stepLen) {
                boss.comboStep++;
                boss.stepTimer = 0;
                if (boss.comboStep >= (boss.phase >= 2 ? 3 : 2)) {
                    boss.attackBox = null;
                    enterRecover(boss, boss.phase >= 3 ? 14 : 24);
                } else {
                    boss.facing = pc.x < center(b).x ? -1 : 1;
                }
            }
            break;
        }
        case 'teleport': {
            if (boss.timer === 14) {
                b.x = boss.teleportTarget;
                b.px = b.x;
                boss.facing = pc.x < b.x + b.w / 2 ? -1 : 1;
                ctx.hooks.onBossTeleport?.(boss, 'in');
            }
            if (boss.timer >= 22) {
                boss.state = 'slashWave';
                boss.timer = 0;
            }
            break;
        }
        case 'slashWave': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer === 1) {
                const c = center(b);
                ctx.projectiles.push(createProjectile('wave', c.x + boss.facing * 14, c.y, boss.facing * 3.6, 0, { damage: 2, life: 120, fromBoss: true }));
                if (boss.phase >= 3) {
                    ctx.projectiles.push(createProjectile('wave', c.x + boss.facing * 14, c.y - 16, boss.facing * 3.6, -0.5, { damage: 2, life: 120, fromBoss: true }));
                }
                ctx.hooks.onBossAttack?.(boss, 'wave');
            }
            if (boss.timer >= 16) enterRecover(boss, boss.phase >= 3 ? 12 : 22);
            break;
        }
        case 'charge': {
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            boss.attackBox = { x: b.x - 2, y: b.y, w: b.w + 4, h: b.h };
            const edge = boss.arena && (b.x <= boss.arena.left + 0.5 || b.x >= boss.arena.right - b.w - 0.5);
            if (b.hitWall !== 0 || edge || boss.timer > 60) {
                boss.attackBox = null;
                enterRecover(boss, boss.phase >= 3 ? 12 : 20);
            }
            break;
        }
        case 'recover': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= boss.recover) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        case 'stagger': {
            b.vx = 0;
            b.vy = Math.min(b.vy + 0.3, 6);
            moveBody(b, ctx.map, ctx.movers);
            if (boss.timer >= 90) {
                boss.state = 'idle';
                boss.timer = 0;
            }
            break;
        }
        default:
            break;
    }
}

/**
 * 玩家攻击命中 Boss。
 * @returns {'none'|'hit'|'kill'}
 */
export function hitBoss(boss, hit) {
    if (!boss || boss.dead || !boss.active) return 'none';
    const b = boss.body;
    const mult = boss.state === 'stagger' ? 1.5 : 1;
    boss.hp -= hit.damage * mult;
    boss.flash = 6;
    boss.poise -= hit.def?.finisher ? 3 : 1;
    if (boss.poise <= 0 && boss.state !== 'stagger') {
        boss.poise = boss.def.poise;
        boss.state = 'stagger';
        boss.timer = 0;
        boss.attackBox = null;
    }
    void b;
    void sign;
    if (boss.hp <= boss.maxHp * (boss.type === 'shadowlord' ? 2 / 3 : 0.5) && boss.phase === 1) {
        boss.phase = 2;
        boss.poise = boss.def.poise;
        if (boss.state !== 'stagger') {
            boss.state = 'stagger';
            boss.timer = 0;
            boss.attackBox = null;
        }
    }
    if (boss.type === 'shadowlord' && boss.hp <= boss.maxHp / 3 && boss.phase === 2) {
        boss.phase = 3;
        boss.poise = boss.def.poise;
        boss.state = 'stagger';
        boss.timer = 0;
    }
    if (boss.hp <= 0) {
        boss.hp = 0;
        boss.dead = true;
        boss.deathTimer = 0;
        boss.attackBox = null;
        return 'kill';
    }
    return 'hit';
}

export function bossHurtbox(boss) {
    return boss ? boss.body : null;
}

export function bossAttackHitsPlayer(boss, player) {
    if (!boss || !boss.attackBox || boss.dead) return false;
    return rectsOverlap(boss.attackBox, player.body);
}

export { createEnemy };
