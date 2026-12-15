// 关卡运行时：把地图、玩家、敌人、投射物、拾取物、检查点、Boss 串起来
import { createPlayer, updatePlayer, hurtPlayer, killPlayer, respawn, refillDurability, heal, consumeDurability, isInvulnerable, endAttack, pogo, centerX, centerY, weaponTipPos } from './player.js';
import { createEnemy, updateEnemy, hitEnemy, updateProjectile, overlapsPlayer } from './enemies.js';
import { createBoss, updateBoss, hitBoss, bossAttackHitsPlayer } from './bosses.js';
import { createParticles } from '../engine/particles.js';
import { createVfx, spawnAttackVfx, spawnHitVfx, groundShock } from './vfx.js';
import { createRng } from '../core/rng.js';
import { makeHitbox, registerHit, contactPoint } from '../engine/combat.js';
import { attackDamage, WEAPONS } from '../data/weapons.js';
import { parseLevel } from '../data/levels/parse.js';
import { setTile, tilesInRect, rectOverlapsTile, spikeRect, T } from '../engine/tilemap.js';
import { PLAYER, SPIKE } from '../data/tuning.js';
import { rectsOverlap } from '../core/math.js';
import { TILE } from '../core/constants.js';

export function createLevelRuntime(def, options = {}) {
    const data = parseLevel(def);
    const map = data.map;
    const player = createPlayer(data.spawn.x, data.spawn.y, options.stats || {});
    const enemies = data.enemies.map(e => createEnemy(e.type, e.x, e.y, { elite: e.elite }));
    const projectiles = [];
    const pickups = {
        coins: data.coins.map(c => ({ ...c, taken: false, phase: Math.random() * 6 })),
        potions: data.potions.map(c => ({ ...c, taken: false, phase: Math.random() * 6 })),
        crystals: data.crystals.map((c, index) => ({ ...c, index, taken: false, phase: index }))
    };
    const checkpoints = data.checkpoints.map(c => ({ ...c, active: false }));
    let boss = null;
    let spawnPoint = { x: data.spawn.x, y: data.spawn.y };

    const L = {
        def,
        data,
        damageMul: options.damageMul || 1,
        cheats: options.cheats || null,
        map,
        player,
        enemies,
        projectiles,
        pickups,
        movers: data.movers,
        checkpoints,
        goal: data.goal,
        signs: data.signs,
        boss,
        bossGate: null,
        bossDefeated: false,
        bossClearTimer: 0,
        time: 0,
        deaths: 0,
        coins: 0,
        potions: options.potions || 0,
        crystals: [false, false, false],
        hitstop: 0,
        slowTimer: 0,
        tipTrail: [],
        state: 'playing',
        respawnTimer: 0,
        shakeEnabled: options.shake !== false,
        particles: createParticles(),
        vfx: createVfx(),
        rng: createRng(def.seed || 7),
        pixelWidth: def.cols * TILE,
        pixelHeight: def.height * TILE,
        arena: data.boss ? { left: data.boss.arenaLeftPx, right: data.boss.arenaRightPx, trigger: data.boss.arenaLeftPx + TILE } : null,
        signText: null,
        on: options.on || {}
    };

    L.emit = (name, payload) => {
        const handler = L.on[name];
        if (handler) handler(payload, L);
    };

    L.shake = (mag) => {
        if (L.shakeEnabled) L.emit('shake', mag);
    };

    // ---------- 玩家事件 ----------

    const hooks = {
        onJump(p, isDouble) {
            L.particles.burst(centerX(p), p.body.y + p.body.h, isDouble ? 6 : 3, { speed: 1.5, angle: Math.PI / 2, spread: 2.4, colors: ['#dee2e6', '#c5ccd8'], life: 12, gravity: 0.05 });
            L.emit('jump', { double: isDouble });
        },
        onLand(p) {
            L.particles.burst(centerX(p), p.body.y + p.body.h, 4, { speed: 1.6, angle: -Math.PI / 2, spread: 2.6, colors: ['#dee2e6'], life: 10 });
            L.emit('land');
        },
        onStep(p) {
            L.particles.burst(centerX(p) - p.facing * 3, p.body.y + p.body.h, 1, { speed: 0.6, angle: -Math.PI / 2, spread: 1.2, colors: ['#c5ccd8'], life: 8 });
        },
        onDashStart(p) {
            p.ghostTimer = 8;
            L.particles.burst(centerX(p), centerY(p), 6, { speed: 2, angle: p.facing > 0 ? Math.PI : 0, spread: 0.9, colors: ['#ffffff', '#cfe8ff'], life: 10 });
            L.emit('dash');
        },
        onAttackStart(p, a) {
            L.emit('swing', a);
        },
        onAttackActive(p, a) {
            spawnAttackVfx(L.vfx, L.particles, p, a);
            L.emit('attackActive', a);
        },
        onAttackLand(p, a) {
            if (a.def.groundShock) {
                const gy = p.body.y + p.body.h;
                groundShock(L.vfx, { x: centerX(p) + 10, y: gy, groundY: gy, dir: 1, color: '#ffbe0b', height: 12 });
                groundShock(L.vfx, { x: centerX(p) - 10, y: gy, groundY: gy, dir: -1, color: '#ffbe0b', height: 12 });
                L.shake(4);
                L.emit('groundShock');
            }
        },
        onHitbox(p, a) {
            resolveHits(p, a);
        },
        onHurt(p, amount) {
            L.hitstop = Math.max(L.hitstop, 4);
            L.shake(4);
            L.particles.burst(centerX(p), centerY(p), 8, { speed: 3, colors: ['#ff4d4d', '#ffffff'], life: 12 });
            L.emit('hurt', { amount });
        },
        onDeath(p) {
            L.deaths++;
            L.respawnTimer = PLAYER.deathFrames + 36;
            L.emit('death');
        },
        onSpring(p) {
            L.springAnim = {
                tx: Math.floor((p.body.x + p.body.w / 2) / TILE),
                ty: Math.floor((p.body.y + p.body.h) / TILE) + 1,
                t: 0
            };
            L.particles.burst(centerX(p), p.body.y + p.body.h, 6, { speed: 2, angle: -Math.PI / 2, spread: 2, colors: ['#e63946', '#fff3b0'], life: 12 });
            L.emit('spring');
        },
        onWeaponBreak(p) {
            L.particles.burst(centerX(p), centerY(p), 10, { speed: 3, colors: ['#dee2e6', '#8a93a8'], life: 14, gravity: 0.15 });
            L.emit('weaponBreak');
        },
        onPogo(p) {
            L.emit('pogo');
        },
        onEnemyAttack(e) {
            L.emit('enemyAttack', e);
        },
        onEnemyLand(e) {
            L.particles.burst(e.body.x + e.body.w / 2, e.body.y + e.body.h, 3, { speed: 1.2, angle: -Math.PI / 2, spread: 2.4, colors: ['#dee2e6'], life: 8 });
        },
        onEnemyStunned(e) {
            L.shake(3);
            L.particles.burst(e.body.x + e.body.w / 2, e.body.y, 8, { speed: 2.5, colors: ['#fff3b0', '#ffffff'], life: 14 });
            L.emit('enemyStunned', e);
        },
        onBreakTile(tx, ty) {
            L.breakTile(tx, ty);
        },
        onBombExplode(p) {
            L.explode(p);
        },
        onProjectileImpact(p) {
            L.particles.burst(p.x + p.w / 2, p.y + p.h, 6, { speed: 2, colors: ['#8a93a8', '#c5ccd8'], life: 12 });
        },
        onBossWindup(b, action) {
            L.emit('bossWindup', { boss: b, action });
        },
        onBossAttack(b, action) {
            L.emit('bossAttack', { boss: b, action });
            if (action === 'slam') L.shake(2);
        },
        onBossSlam(b) {
            L.shake(6);
            const c = { x: b.body.x + b.body.w / 2, y: b.body.y + b.body.h };
            L.particles.burst(c.x, c.y, 18, { speed: 3.5, angle: -Math.PI / 2, spread: 3, colors: ['#dee2e6', '#8a93a8', '#b7e4c7'], life: 20, gravity: 0.2 });
            L.emit('bossSlam', b);
        },
        onBossSummon(b) {
            for (const side of [-1, 1]) {
                const e = createEnemy('slime', b.body.x + b.body.w / 2 + side * 36, b.body.y + b.body.h);
                e.summoned = true;
                enemies.push(e);
                L.particles.burst(e.body.x + 8, e.body.y + 5, 6, { speed: 2, colors: ['#52b788', '#b7e4c7'], life: 12 });
            }
            L.emit('bossSummon', b);
        },
        onBossStunned(b) {
            L.shake(5);
            L.emit('bossStunned', b);
        },
        onBossTeleport(b, phase) {
            L.particles.burst(b.body.x + b.body.w / 2, b.body.y + b.body.h / 2, 12, { speed: 3, colors: ['#9b5de5', '#1a1a2e', '#ffffff'], life: 16 });
            L.emit('bossTeleport', { boss: b, phase });
        }
    };

    L.hooks = hooks;

    // ---------- 命中处理 ----------

    function resolveHits(p, a) {
        const rect = makeHitbox(centerX(p), centerY(p), p.facing, a.def.box);
        const dmg = Math.max(1, Math.round(attackDamage(a.weapon, a.def, p.attackBonus, a.dash) * (L.damageMul || 1)));
        const dir = a.dir === 'side' ? p.facing : 0;
        L.lastHitbox = { rect, t: 6 };

        for (const { tx, ty } of tilesInRect(map, rect, T.BREAK)) L.breakTile(tx, ty);

        const hit = {
            damage: dmg,
            kbX: a.def.kb.x,
            kbY: a.def.kb.y,
            launch: Boolean(a.def.launch),
            stun: a.def.stun,
            sourceX: centerX(p),
            dir,
            guardBreak: Boolean(a.def.guardBreak),
            def: a.def
        };

        for (const e of enemies) {
            if (e.dead) continue;
            if (!registerHit(a.tracker, e.id, rect, e.body)) continue;
            const contact = contactPoint(rect, e.body);
            const result = hitEnemy(e, hit);
            applyFeedback(p, a, contact, result, dmg);
            if (result === 'kill') killEnemy(e);
            if (a.dir === 'down' && result !== 'blocked' && a.def.pogo) pogo(p, hooks, a.def.pogo);
        }

        if (boss && boss.active && !boss.dead) {
            if (registerHit(a.tracker, boss.id, rect, boss.body)) {
                const contact = contactPoint(rect, boss.body);
                const result = hitBoss(boss, hit);
                applyFeedback(p, a, contact, result, dmg);
                if (result === 'kill') onBossKilled();
                if (a.dir === 'down' && a.def.pogo) pogo(p, hooks, a.def.pogo);
            }
        }
    }

    function applyFeedback(p, a, contact, result, dmg) {
        if (result === 'none') return;
        if (result === 'blocked') {
            spawnHitVfx(L.vfx, L.particles, contact, a, result, p.facing);
            L.hitstop = Math.max(L.hitstop, 2);
            L.emit('block');
            return;
        }
        a.hits++;
        spawnHitVfx(L.vfx, L.particles, contact, a, result, p.facing);
        const heavy = Boolean(a.def.finisher) || a.def.hitstop >= 5;
        L.particles.addText(`-${dmg}`, contact.x, contact.y - 10, { color: heavy ? a.weapon.colors[1] : '#ffffff', size: heavy ? 9 : 7 });
        L.hitstop = Math.max(L.hitstop, result === 'kill' ? a.def.hitstop + 2 : a.def.hitstop);
        L.shake(a.def.shake * (result === 'kill' ? 1.4 : 1));
        p.comboHits++;
        p.comboTimer = 100;
        consumeDurability(p, hooks);
        if (result === 'kill' && (a.def.finisher || a.def.hitstop >= 6)) {
            L.slowTimer = Math.max(L.slowTimer || 0, 14);
        }
        L.emit('hit', { result, heavy, weapon: a.weapon.id, contact });
    }

    L.breakTile = (tx, ty) => {
        if (!setTile(map, tx, ty, T.EMPTY)) return;
        const cx = tx * TILE + 8;
        const cy = ty * TILE + 8;
        L.particles.burst(cx, cy, 10, { speed: 2.5, colors: ['#a26a1b', '#5a3411', '#d9a066'], life: 16, gravity: 0.2, size: 2, sizeVar: 1 });
        L.shake(1.5);
        L.emit('break');
    };

    function killEnemy(e) {
        const cx = e.body.x + e.body.w / 2;
        const cy = e.body.y + e.body.h / 2;
        L.particles.burst(cx, cy, 12, { speed: 3, colors: ['#ffffff', e.elite ? '#ff6b6b' : '#c5ccd8', '#8a93a8'], life: 16, gravity: 0.1 });
        for (let i = 0; i < e.coins; i++) {
            pickups.coins.push({
                x: cx - 4 + L.rng.range(-10, 10),
                y: cy - 8 + L.rng.range(-8, 4),
                taken: false,
                phase: L.rng.range(0, 6),
                dropped: true,
                vy: -2 - L.rng.range(0, 1.5),
                vx: L.rng.range(-1.2, 1.2)
            });
        }
        if (L.rng.next() < 0.12) {
            pickups.potions.push({ x: cx - 4, y: cy - 6, taken: false, phase: 0 });
        }
        L.emit('kill', e);
    }

    L.explode = (p) => {
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        L.particles.burst(cx, cy, 16, { speed: 3.5, colors: ['#ffbe0b', '#e76f51', '#ffffff', '#343a40'], life: 18, gravity: 0.1 });
        L.vfx.add({ type: 'burst', x: cx, y: cy, r0: 4, r1: 26, colors: ['#ffbe0b', '#ffffff'], life: 12, spokes: 8 });
        L.shake(3);
        const dist = Math.hypot(centerX(player) - cx, centerY(player) - cy);
        if (dist < 26) hurtPlayer(player, hooks, p.damage || 2, cx);
        L.emit('explode');
    };

    function onBossKilled() {
        boss.attackBox = null;
        L.bossDefeated = true;
        L.bossClearTimer = 90;
        L.slowTimer = Math.max(L.slowTimer || 0, 30);
        L.shake(6);
        const c = { x: boss.body.x + boss.body.w / 2, y: boss.body.y + boss.body.h / 2 };
        L.particles.burst(c.x, c.y, 40, { speed: 4.5, colors: ['#b7e4c7', '#52b788', '#ffffff', '#8a93a8'], life: 40, gravity: 0.12, size: 2, sizeVar: 1 });
        for (let i = 0; i < boss.def.coins; i++) {
            pickups.coins.push({ x: c.x - 4 + L.rng.range(-24, 24), y: c.y + L.rng.range(-20, 10), taken: false, phase: L.rng.range(0, 6), dropped: true, vy: -3 - L.rng.range(0, 2), vx: L.rng.range(-2, 2) });
        }
        L.emit('bossKilled', boss);
    }

    // ---------- 每帧 ----------

    function damageFromSources() {
        const p = player;
        if (p.dead || isInvulnerable(p)) return;
        for (const e of enemies) {
            if (e.dead || !e.active) continue;
            if (e.attackBox && rectsOverlap(e.attackBox, p.body)) {
                hurtPlayer(p, hooks, e.def.damage || 1, e.body.x + e.body.w / 2);
                return;
            }
            if (rectsOverlap(e.body, p.body)) {
                hurtPlayer(p, hooks, e.def.contact, e.body.x + e.body.w / 2);
                return;
            }
        }
        if (boss && boss.active && !boss.dead && boss.state !== 'intro') {
            if (bossAttackHitsPlayer(boss, p)) {
                hurtPlayer(p, hooks, 2, boss.body.x + boss.body.w / 2);
                return;
            }
            if (rectsOverlap(boss.body, p.body)) {
                hurtPlayer(p, hooks, boss.def.contact, boss.body.x + boss.body.w / 2);
                return;
            }
        }
        for (const proj of projectiles) {
            if (overlapsPlayer(proj, p)) {
                if (proj.type === 'bomb') {
                    L.explode(proj);
                    proj.dead = true;
                } else {
                    hurtPlayer(p, hooks, proj.damage, proj.x + proj.w / 2);
                    if (proj.type !== 'shock' && proj.type !== 'spikeBurst') proj.dead = true;
                }
                return;
            }
        }
        if (rectOverlapsTile(map, p.body, T.SPIKE, spikeRect)) {
            spikeHit();
        }
    }

    function spikeHit() {
        const p = player;
        if (p.god) return;
        p.hp = Math.max(0, p.hp - SPIKE.damage);
        L.emit('hurt', { amount: SPIKE.damage });
        if (p.hp <= 0) {
            killPlayer(p, hooks);
            return;
        }
        endAttack(p, hooks);
        p.body.x = p.safeX;
        p.body.y = p.safeY;
        p.body.vx = 0;
        p.body.vy = 0;
        p.body.px = p.body.x;
        p.body.py = p.body.y;
        p.body.onGround = false;
        p.invuln = 60;
        p.state = 'air';
        p.stateTime = 0;
        L.shake(3);
        L.emit('spike');
    }

    function updatePickups() {
        const box = { x: player.body.x - 2, y: player.body.y - 2, w: player.body.w + 4, h: player.body.h + 4 };
        for (const c of pickups.coins) {
            if (c.dropped && !c.grounded) {
                c.vy += 0.25;
                c.x += c.vx;
                c.y += c.vy;
                c.vx *= 0.96;
                const tx = Math.floor((c.x + 4) / TILE);
                const ty = Math.floor((c.y + 8) / TILE);
                if (map.data[ty * map.cols + tx] === T.SOLID || map.data[ty * map.cols + tx] === T.BREAK) {
                    c.y = ty * TILE - 8;
                    c.grounded = true;
                }
            }
            if (c.taken || !rectsOverlap(box, { x: c.x, y: c.y, w: 8, h: 8 })) continue;
            c.taken = true;
            L.coins++;
            L.particles.burst(c.x + 4, c.y + 4, 4, { speed: 1.5, colors: ['#fff3b0', '#ffbe0b'], life: 10 });
            L.emit('coin');
        }
        for (const c of pickups.potions) {
            if (c.taken || !rectsOverlap(box, { x: c.x, y: c.y, w: 8, h: 10 })) continue;
            c.taken = true;
            if (L.potions < 3) {
                L.potions++;
            } else {
                heal(player, 1);
            }
            L.emit('potion');
        }
        for (const c of pickups.crystals) {
            if (c.taken || !rectsOverlap(box, { x: c.x, y: c.y, w: 10, h: 14 })) continue;
            c.taken = true;
            L.crystals[c.index] = true;
            L.particles.burst(c.x + 5, c.y + 7, 16, { speed: 3, colors: ['#a8dadc', '#3fc1c9', '#ffffff'], life: 24, gravity: 0.05 });
            L.emit('crystal', c.index);
        }
    }

    function updateCheckpointsAndGoal() {
        const p = player;
        const pcx = centerX(p);
        const bottom = p.body.y + p.body.h;
        for (const c of checkpoints) {
            if (c.active) continue;
            if (Math.abs(pcx - c.x) < 16 && Math.abs(bottom - c.y) < 36) {
                c.active = true;
                spawnPoint = { x: c.x - 5, y: c.y - 24 - 2 };
                heal(player, player.maxHp);
                refillDurability(player, 0.5);
                L.particles.burst(c.x, c.y - 16, 12, { speed: 2, colors: ['#52b788', '#b7e4c7', '#ffffff'], life: 20 });
                L.emit('checkpoint', c);
            }
        }
        if (L.goal && !L.data.boss) {
            const g = L.goal;
            const rect = { x: g.x + 8, y: g.y - 40, w: 16, h: 40 };
            if (rectsOverlap(p.body, rect)) {
                L.state = 'cleared';
                L.emit('clear');
            }
        }
    }

    function updateBossTrigger() {
        if (!L.data.boss || boss || L.bossDefeated) return;
        const p = player;
        if (centerX(p) >= L.arena.trigger) {
            const spec = L.data.boss;
            boss = createBoss(spec.type, spec.tx * TILE + TILE / 2, spec.ty * TILE);
            boss.arena = L.arena;
            boss.active = true;
            L.boss = boss;
            L.bossGate = { x: L.arena.left - 8, y: boss.body.y + boss.body.h - 32, w: 16, h: 32 };
            L.emit('bossStart', boss);
        }
    }

    function updateDeathAndRespawn() {
        if (!player.dead) return;
        if (L.respawnTimer > 0) {
            L.respawnTimer--;
            if (L.respawnTimer === 0) {
                respawn(player, spawnPoint.x, spawnPoint.y);
                for (let i = enemies.length - 1; i >= 0; i--) {
                    if (enemies[i].summoned) enemies.splice(i, 1);
                }
                projectiles.length = 0;
                if (boss && !L.bossDefeated) {
                    boss = null;
                    L.boss = null;
                    L.bossGate = null;
                }
                L.emit('respawn');
            }
        }
    }

    L.update = (input) => {
        if (L.state !== 'playing') {
            L.particles.update();
            L.vfx.update();
            return;
        }
        L.time++;
        if (L.lastHitbox) L.lastHitbox.t--;

        for (const m of L.movers) {
            m.px = m.x;
            m.py = m.y;
            m.t = (m.t || 0) + 1;
            const phase = Math.sin((m.t / m.period) * Math.PI * 2);
            const nx = m.originX + m.ax * phase;
            const ny = m.originY + m.ay * phase;
            m.dx = nx - m.x;
            m.dy = ny - m.y;
            m.x = nx;
            m.y = ny;
        }

        if (L.hitstop > 0) {
            L.hitstop--;
            L.particles.update();
            L.vfx.update();
            return;
        }

        const ctx = { input, map, movers: L.movers, player, hooks, rng: L.rng, projectiles, particles: L.particles, vfx: L.vfx, level: L };

        // 药水
        if (input.consume('potion')) {
            if (L.potions > 0 && player.hp < player.maxHp) {
                L.potions--;
                const healed = heal(player, 3);
                L.particles.addText(`+${healed}`, centerX(player), player.body.y - 6, { color: '#7dff8f' });
                L.emit('drink');
            }
        }

        updatePlayer(player, ctx);
        L.clampPlayerToArena();

        // 刀光拖尾：挥动中的武器尖端轨迹
        if (player.state === 'attack' && player.attack && player.weaponVisible === 'hand' && player.weapon !== 'fist') {
            const tip = weaponTipPos(player, 1);
            L.tipTrail.unshift({
                x: tip.x,
                y: tip.y,
                t: 0,
                color: WEAPONS[player.weapon].trail,
                width: player.attack.weapon.swing === 'slash' ? 7 : 4
            });
            if (L.tipTrail.length > 14) L.tipTrail.pop();
        }
        for (let i = L.tipTrail.length - 1; i >= 0; i--) {
            L.tipTrail[i].t++;
            if (L.tipTrail[i].t > 12) L.tipTrail.splice(i, 1);
        }

        // 冲刺残影与冲刺碎墙
        if (player.state === 'dash') {
            player.ghostTimer = (player.ghostTimer || 0) + 1;
            if (player.ghostTimer % 2 === 0) {
                L.vfx.add({ type: 'ghost', x: player.body.x, y: player.body.y, f: player.facing, frame: player.poseFrame, color: '#cfe8ff', life: 12 });
            }
            for (const { tx, ty } of tilesInRect(map, { x: player.body.x + 2, y: player.body.y + 4, w: player.body.w - 4, h: player.body.h - 8 }, T.BREAK)) {
                L.breakTile(tx, ty);
                L.hitstop = Math.max(L.hitstop, 3);
            }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            updateEnemy(e, ctx);
            if (e.dead && e.deathTimer > 40) enemies.splice(i, 1);
        }

        if (boss) updateBoss(boss, ctx);
        if (boss && boss.dead) {
            L.bossClearTimer--;
            if (L.bossClearTimer <= 0 && L.state === 'playing') {
                L.state = 'cleared';
                L.emit('clear');
            }
        }

        for (let i = projectiles.length - 1; i >= 0; i--) {
            updateProjectile(projectiles[i], { map, hooks });
            if (projectiles[i].dead) projectiles.splice(i, 1);
        }

        updatePickups();
        damageFromSources();
        updateCheckpointsAndGoal();
        updateBossTrigger();
        updateDeathAndRespawn();

        // 掉出地图
        if (player.body.y > L.pixelHeight + 48 && !player.dead && !player.god) {
            player.hp = 0;
            killPlayer(player, hooks);
        }

        // 路牌提示
        L.signText = null;
        for (const s of L.signs) {
            const sx = s.tx * TILE + 6;
            const sy = (s.ty + 1) * TILE;
            if (Math.abs(centerX(player) - sx) < 22 && Math.abs(player.body.y + player.body.h - sy) < 40) {
                L.signText = s.text;
            }
        }

        L.particles.update();
        L.vfx.update();
    };

    /** Boss 战期间把玩家限制在竞技场内，防止走出锁定的镜头范围 */
    L.clampPlayerToArena = () => {
        if (!L.arena || !boss || !boss.active || boss.dead) return;
        const b = player.body;
        const minX = L.arena.left + 1;
        const maxX = L.arena.right - b.w - 1;
        if (b.x < minX) {
            b.x = minX;
            if (b.vx < 0) b.vx = 0;
        } else if (b.x > maxX) {
            b.x = maxX;
            if (b.vx > 0) b.vx = 0;
        }
    };

    L.addCoins = (n) => {
        L.coins += n;
    };

    L.activateAllCheckpoints = () => {
        for (const c of checkpoints) c.active = true;
    };

    return L;
}
