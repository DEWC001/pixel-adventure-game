// 玩家状态机：idle / run / air / dash / dashEnd / attack / hurt（dead 为标志位）
// 所有手感相关数值来自 data/tuning.js；通过 hooks 向外发射事件（音效、特效、判定）
import { createBody, moveBody } from '../engine/physics.js';
import { approach, sign, clamp } from '../core/math.js';
import { T, getTile } from '../engine/tilemap.js';
import { PLAYER, SPRING } from '../data/tuning.js';
import { WEAPONS } from '../data/weapons.js';
import { SPEED_CHEAT_MUL, MOON_JUMP_MUL, MOON_GRAVITY_MUL } from './cheats.js';
import { PLAYER_SHEET } from '../data/sprites/player.js';
import { WEAPON_SPRITES } from '../data/sprites/weapons.js';

export function createPlayer(x, y, stats = {}) {
    const body = createBody(x, y, PLAYER.hitboxW, PLAYER.hitboxH);
    const maxHp = PLAYER.maxHealthBase + (stats.maxHealthLevel || 0);
    const player = {
        body,
        facing: 1,
        state: 'idle',
        stateTime: 0,
        jumpsLeft: 2,
        coyote: 0,
        jumpCutDone: true,
        dashTime: 0,
        dashCooldown: 0,
        airDashLeft: 1,
        dashDir: 1,
        attack: null,
        hp: maxHp,
        maxHp,
        invuln: 0,
        hurtTime: 0,
        dead: false,
        deathTime: 0,
        weapon: 'fist',
        durability: Infinity,
        baseRunSpeed: PLAYER.runSpeed * (1 + PLAYER.speedPerLevel * (stats.speedLevel || 0)),
        baseJumpVel: PLAYER.jumpVel * (1 + PLAYER.jumpPerLevel * (stats.jumpLevel || 0)),
        runSpeed: PLAYER.runSpeed * (1 + PLAYER.speedPerLevel * (stats.speedLevel || 0)),
        jumpVel: PLAYER.jumpVel * (1 + PLAYER.jumpPerLevel * (stats.jumpLevel || 0)),
        gravityMul: 1,
        attackBonus: stats.attackLevel || 0,
        animTime: 0,
        poseFrame: 'idle',
        handPose: 'idle',
        weaponAngle: 0,
        weaponExtend: 0,
        weaponVisible: 'back',
        comboHits: 0,
        comboTimer: 0,
        safeX: x,
        safeY: y,
        stepTimer: 0,
        god: false,
        trail: []
    };
    setWeapon(player, stats.weapon || 'fist');
    if (stats.cheats) applyCheatStats(player, stats.cheats);
    return player;
}

/** 把作弊开关折算成玩家数值（速度 / 月面跳 / 无敌） */
export function applyCheatStats(player, cheats) {
    const c = cheats || {};
    player.runSpeed = player.baseRunSpeed * (c.speed ? SPEED_CHEAT_MUL : 1);
    player.jumpVel = player.baseJumpVel * (c.moon ? MOON_JUMP_MUL : 1);
    player.gravityMul = c.moon ? MOON_GRAVITY_MUL : 1;
    player.god = Boolean(c.god);
}

export function setWeapon(player, id) {
    const def = WEAPONS[id] || WEAPONS.fist;
    player.weapon = def.id;
    player.durability = def.durability;
    if (player.state === 'attack') endAttack(player);
}

/** 回复耐久（检查点 / 关卡开始），空手为无限 */
export function refillDurability(player, ratio) {
    const def = WEAPONS[player.weapon];
    if (!Number.isFinite(def.durability)) return;
    player.durability = Math.min(def.durability, player.durability + Math.ceil(def.durability * ratio));
}

/** 消耗一次耐久，耗尽则回到空手 */
export function consumeDurability(player, hooks) {
    const def = WEAPONS[player.weapon];
    if (!Number.isFinite(def.durability)) return false;
    player.durability -= 1;
    if (player.durability <= 0) {
        hooks.onWeaponBreak?.(player, def);
        setWeapon(player, 'fist');
        return true;
    }
    return false;
}

export function setState(player, state) {
    if (player.state === state) return;
    player.state = state;
    player.stateTime = 0;
}

export function centerX(player) {
    return player.body.x + player.body.w / 2;
}

export function centerY(player) {
    return player.body.y + player.body.h / 2;
}

export function isInvulnerable(player) {
    return player.god || player.invuln > 0 || (player.state === 'dash' && player.dashTime <= PLAYER.dashIFrames);
}

/**
 * 主更新。ctx = { input, map, movers, hooks }
 */
export function updatePlayer(p, ctx) {
    const { input, map, movers, hooks } = ctx;
    const b = p.body;
    p.stateTime++;
    p.animTime++;
    if (p.comboTimer > 0) {
        p.comboTimer--;
        if (p.comboTimer === 0) p.comboHits = 0;
    }

    // 轨迹（围巾 / 残影）
    p.trail.unshift({ x: b.x + b.w / 2, y: b.y + 6, facing: p.facing });
    if (p.trail.length > 10) p.trail.pop();

    if (p.dead) {
        p.deathTime++;
        b.vx = approach(b.vx, 0, 0.2);
        b.vy = Math.min(b.vy + PLAYER.fallGravity, PLAYER.maxFall);
        moveBody(b, map, movers);
        if (p.deathTime === PLAYER.deathFrames) hooks.onDeathComplete?.(p);
        updateAnim(p);
        return;
    }

    if (p.invuln > 0) p.invuln--;
    if (p.dashCooldown > 0) p.dashCooldown--;

    const axis = input.axisX();
    if (b.onGround) {
        p.coyote = PLAYER.coyoteFrames;
        p.jumpsLeft = 2;
        p.airDashLeft = 1;
    } else if (p.coyote > 0) {
        p.coyote--;
        // 走下平台后土狼时间用完：只保留一次空中跳跃
        if (p.coyote === 0 && p.jumpsLeft === 2 && p.state !== 'dash') p.jumpsLeft = 1;
    }

    if (p.state === 'hurt') {
        p.hurtTime--;
        b.vx = approach(b.vx, 0, 0.15);
        applyGravity(p, input);
        moveBody(b, map, movers);
        if (b.landed) hooks.onLand?.(p);
        if (p.hurtTime <= 0) setState(p, b.onGround ? 'idle' : 'air');
        updateAnim(p);
        return;
    }

    if (p.state === 'dash' || p.state === 'dashEnd') {
        updateDash(p, ctx, axis);
        updateAnim(p);
        return;
    }

    // ---------- 下蹲：按住下键蹲伏，碰撞盒缩到 14px，可钻一格低洞 ----------
    const wantCrouch = input.held.down && b.onGround && !p.dead && p.state !== 'dash' && p.state !== 'dashEnd' && p.state !== 'hurt';
    if (wantCrouch && !p.crouched) {
        b.y += b.h - PLAYER.crouchH;
        b.h = PLAYER.crouchH;
        p.crouched = true;
    } else if (p.crouched && !wantCrouch && headroomClear(p, map)) {
        const bottom = b.y + b.h;
        b.y = bottom - PLAYER.hitboxH;
        b.h = PLAYER.hitboxH;
        p.crouched = false;
    }

    const attacking = p.state === 'attack';
    const inRecovery = attacking && p.attack.phase === 'recovery';
    const groundAttackLock = attacking && b.onGround;

    // ---------- 水平移动 ----------
    if (groundAttackLock) {
        b.vx = approach(b.vx, 0, PLAYER.decel);
    } else {
        const target = axis * p.runSpeed * (p.crouched ? PLAYER.crouchSpeedMul : 1);
        let rate;
        if (b.onGround) {
            rate = axis !== 0 && b.vx !== 0 && sign(axis) !== sign(b.vx)
                ? PLAYER.turnDecel
                : (axis !== 0 ? PLAYER.accel : PLAYER.decel);
        } else {
            const reversing = axis !== 0 && b.vx !== 0 && sign(axis) !== sign(b.vx);
            rate = axis !== 0
                ? (reversing ? PLAYER.airTurnAccel : PLAYER.airAccel) * (attacking ? 0.5 : 1)
                : (attacking ? 0 : PLAYER.airDecel);
        }
        b.vx = approach(b.vx, target, rate);
        if (axis !== 0 && !attacking) p.facing = axis;
    }

    // ---------- 跳跃（缓冲 + 土狼时间） ----------
    const jumpPressed = (!attacking || inRecovery) && input.consume('jump');
    if (jumpPressed) {
        if (b.onGround || p.coyote > 0) {
            if (input.held.down && b.onGround && !b.groundMover && b.groundTile === T.ONEWAY) {
                // 下穿单向平台
                b.dropTimer = 12;
                b.onGround = false;
                p.coyote = 0;
                p.jumpsLeft = 1;
                if (attacking) endAttack(p, hooks);
                setState(p, 'air');
                hooks.onDropThrough?.(p);
            } else {
                if (attacking) endAttack(p, hooks);
                doJump(p, hooks, false);
            }
        } else if (p.jumpsLeft > 0) {
            if (attacking) endAttack(p, hooks);
            doJump(p, hooks, true);
        }
    }
    // 可变跳高
    if (!input.held.jump && b.vy < 0 && !p.jumpCutDone) {
        b.vy *= PLAYER.jumpCut;
        p.jumpCutDone = true;
    }

    // ---------- 攻击 ----------
    if (p.state === 'attack') updateAttack(p, ctx);
    else if (input.consume('attack')) startAttack(p, hooks, pickDirection(input, b), false);

    // ---------- 冲刺（攻击后摇可用冲刺取消） ----------
    if (p.state !== 'attack' || p.attack.phase === 'recovery') {
        if (input.consume('dash') && canDash(p)) {
            if (p.state === 'attack') endAttack(p, hooks);
            startDash(p, hooks, axis);
            applyGravity(p, input);
            moveBody(b, map, movers);
            updateAnim(p);
            return;
        }
    }

    applyGravity(p, input);
    moveBody(b, map, movers);

    if (b.landed) {
        hooks.onLand?.(p);
        if (p.state === 'air') setState(p, 'idle');
        else if (p.state === 'attack' && p.attack && p.attack.air) {
            hooks.onAttackLand?.(p, p.attack);
            endAttack(p, hooks);
        }
    }

    if (p.state === 'idle' || p.state === 'run') {
        const moving = Math.abs(b.vx) > 0.35 && axis !== 0;
        setState(p, moving ? 'run' : (b.onGround ? 'idle' : 'air'));
        if (p.state === 'run') {
            p.stepTimer++;
            if (p.stepTimer % 11 === 0) hooks.onStep?.(p);
        }
    } else if (p.state === 'idle' && !b.onGround) {
        setState(p, 'air');
    }

    // 记录安全落点（尖刺后回到这里）
    if (b.onGround && !b.groundMover && b.groundTile !== T.SPIKE) {
        p.safeX = b.x;
        p.safeY = b.y;
    }

    // 弹簧
    if (b.landed && b.groundTile === T.SPRING) {
        b.vy = -SPRING.bounceVel;
        b.onGround = false;
        p.jumpCutDone = true;
        p.jumpsLeft = 1;
        setState(p, 'air');
        hooks.onSpring?.(p);
    }

    updateAnim(p);
}

/** 站起空间检查：站起后多出来的那一段是否被实心块挡住 */
function headroomClear(p, map) {
    const b = p.body;
    const bottom = b.y + b.h;
    const topStanding = bottom - PLAYER.hitboxH;
    const ty0 = Math.floor(topStanding / 16);
    const ty1 = Math.floor((bottom - b.h - 0.001) / 16);
    const tx0 = Math.floor(b.x / 16);
    const tx1 = Math.floor((b.x + b.w - 0.001) / 16);
    for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
            if (getTile(map, tx, ty) === T.SOLID || getTile(map, tx, ty) === T.BREAK || getTile(map, tx, ty) === T.SPRING) return false;
        }
    }
    return true;
}

function applyGravity(p, input) {
    const b = p.body;
    if (p.state === 'dash') {
        b.vy = 0;
        return;
    }
    let g = (b.vy < 0 ? PLAYER.gravity : PLAYER.fallGravity) * (p.gravityMul || 1);
    if (!b.onGround && Math.abs(b.vy) < PLAYER.apexWindow && input.held.jump) g *= PLAYER.apexGravityScale;
    b.vy = Math.min(b.vy + g, PLAYER.maxFall);
}

function doJump(p, hooks, isDouble) {
    const b = p.body;
    b.vy = -(isDouble ? PLAYER.doubleJumpVel : p.jumpVel);
    b.onGround = false;
    b.groundMover = null;
    p.jumpCutDone = false;
    p.coyote = 0;
    p.jumpsLeft = isDouble ? p.jumpsLeft - 1 : 1;
    setState(p, 'air');
    hooks.onJump?.(p, isDouble);
}

function canDash(p) {
    return p.dashCooldown <= 0 && (p.body.onGround || p.airDashLeft > 0);
}

function startDash(p, hooks, axis) {
    const b = p.body;
    p.dashDir = axis !== 0 ? axis : p.facing;
    p.facing = p.dashDir;
    p.dashTime = 0;
    p.dashCooldown = PLAYER.dashCooldown;
    if (!b.onGround) p.airDashLeft--;
    p.jumpCutDone = true;
    p.jumpsLeft = Math.min(p.jumpsLeft, 1);
    setState(p, 'dash');
    hooks.onDashStart?.(p);
}

function updateDash(p, ctx, axis) {
    const { input, map, movers, hooks } = ctx;
    const b = p.body;

    if (p.state === 'dash') {
        p.dashTime++;
        b.vx = p.dashDir * PLAYER.dashSpeed;
        b.vy = 0;

        // 冲刺攻击
        if (input.wasPressed('attack')) {
            input.consume('attack');
            startAttack(p, hooks, 'side', true);
            b.vx = p.dashDir * PLAYER.dashSpeed * 0.75;
            applyGravity(p, input);
            moveBody(b, map, movers);
            return;
        }
        // 冲刺跳：保留大部分水平速度
        if (input.consume('jump')) {
            if (b.onGround || p.coyote > 0) doJump(p, hooks, false);
            else if (p.jumpsLeft > 0) doJump(p, hooks, true);
            else input.buffer.jump = 0;
            if (p.state !== 'dash') {
                b.vx = p.dashDir * PLAYER.dashSpeed * 0.85;
                applyGravity(p, input);
                moveBody(b, map, movers);
                return;
            }
        }
        applyGravity(p, input);
        moveBody(b, map, movers);
        if (b.hitWall !== 0 || p.dashTime >= PLAYER.dashFrames) {
            setState(p, 'dashEnd');
            b.vx = p.dashDir * p.runSpeed * 0.8;
        }
        if (b.landed) hooks.onLand?.(p);
        return;
    }

    // dashEnd：短暂后摇，可微调方向
    b.vx = approach(b.vx, axis * p.runSpeed, PLAYER.airAccel * 2);
    applyGravity(p, input);
    moveBody(b, map, movers);
    if (b.landed) hooks.onLand?.(p);
    if (p.stateTime >= PLAYER.dashEndLag) setState(p, b.onGround ? 'idle' : 'air');
}

function pickDirection(input, b) {
    if (b.onGround) return 'side';
    if (input.held.up) return 'up';
    if (input.held.down) return 'down';
    return 'side';
}

export function startAttack(p, hooks, dir, isDash) {
    const wdef = WEAPONS[p.weapon];
    const list = dir === 'side' ? wdef.combo : [wdef[dir]];
    p.attack = {
        weapon: wdef,
        list,
        index: 0,
        def: list[0],
        dir,
        air: !p.body.onGround,
        phase: 'startup',
        t: 0,
        tracker: new Set(),
        dash: isDash,
        queued: false,
        hits: 0,
        id: Math.random()
    };
    setState(p, 'attack');
    hooks.onAttackStart?.(p, p.attack);
}

function beginActive(p, hooks) {
    const a = p.attack;
    a.phase = 'active';
    a.t = 0;
    if (a.dir === 'side') p.body.vx += p.facing * (a.def.lunge ?? a.weapon.lunge);
    hooks.onAttackActive?.(p, a);
}

function updateAttack(p, ctx) {
    const a = p.attack;
    const { input, hooks } = ctx;
    const b = p.body;
    a.t++;
    if (input.wasPressed('attack')) a.queued = true;

    if (a.phase === 'startup') {
        if (a.t >= a.def.startup) beginActive(p, hooks);
    } else if (a.phase === 'active') {
        hooks.onHitbox?.(p, a);
        if (a.t >= a.def.active) {
            a.phase = 'recovery';
            a.t = 0;
            hooks.onAttackActiveEnd?.(p, a);
        }
    } else {
        const cancellable = a.t >= a.def.cancel;
        if (cancellable && a.queued && a.index + 1 < a.list.length) {
            input.consume('attack');
            a.index++;
            a.def = a.list[a.index];
            a.phase = 'startup';
            a.t = 0;
            a.queued = false;
            a.air = !b.onGround;
            a.tracker = new Set(); // 每一段独立结算命中
            hooks.onAttackStart?.(p, a);
            return;
        }
        if (a.t >= a.def.recovery) endAttack(p, hooks);
    }
}

export function endAttack(p, hooks) {
    if (!p.attack) return;
    const a = p.attack;
    p.attack = null;
    setState(p, p.body.onGround ? 'idle' : 'air');
    if (hooks) hooks.onAttackEnd?.(p, a);
}

/** 下劈命中后弹起：刷新二段跳与空中冲刺 */
export function pogo(p, hooks, power) {
    const b = p.body;
    b.vy = -p.jumpVel * (power ?? 1);
    b.onGround = false;
    p.jumpsLeft = 2;
    p.airDashLeft = 1;
    p.jumpCutDone = true;
    setState(p, 'air');
    hooks.onPogo?.(p);
}

/** 受击。返回是否真的受伤 */
export function hurtPlayer(p, hooks, amount, sourceX) {
    if (p.dead || p.god) return false;
    if (isInvulnerable(p)) return false;
    p.hp = Math.max(0, p.hp - amount);
    p.invuln = PLAYER.hurtInvuln;
    p.hurtTime = PLAYER.hurtStun;
    p.attack = null;
    p.comboHits = 0;
    p.comboTimer = 0;
    const dir = sign(centerX(p) - sourceX) || -p.facing;
    p.body.vx = dir * PLAYER.hurtKbX;
    p.body.vy = PLAYER.hurtKbY;
    p.body.onGround = false;
    p.body.groundMover = null;
    setState(p, 'hurt');
    hooks.onHurt?.(p, amount);
    if (p.hp <= 0) killPlayer(p, hooks);
    return true;
}

export function killPlayer(p, hooks) {
    if (p.dead) return;
    p.dead = true;
    p.deathTime = 0;
    p.hp = 0;
    p.attack = null;
    p.body.vx = -p.facing * 1.5;
    p.body.vy = -3.5;
    p.body.onGround = false;
    setState(p, 'hurt');
    hooks.onDeath?.(p);
}

/** 在检查点复活 */
export function respawn(p, x, y) {
    const b = p.body;
    b.x = x;
    b.y = y;
    b.px = x;
    b.py = y;
    b.vx = 0;
    b.vy = 0;
    b.onGround = false;
    b.groundMover = null;
    p.hp = p.maxHp;
    p.dead = false;
    p.deathTime = 0;
    p.invuln = 90;
    p.hurtTime = 0;
    p.attack = null;
    p.jumpsLeft = 2;
    p.coyote = 0;
    p.airDashLeft = 1;
    p.dashCooldown = 0;
    p.trail.length = 0;
    p.safeX = x;
    p.safeY = y;
    setState(p, 'idle');
    p.state = 'air';
}

export function heal(p, amount) {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    return p.hp - before;
}

// ---------- 动画状态 ----------

const SLASH_ANGLES = {
    startup: [-2.3, -1.5],
    active: [-1.5, 0.55],
    recovery: [0.55, 1.05]
};
const SLASH_DUR = phase => (phase === 'recovery' ? 6 : 0);
const THRUST_EXT = {
    startup: [-5, -3],
    active: [-3, 9],
    recovery: [9, 0]
};

function updateAnim(p) {
    const b = p.body;
    const t = p.animTime;
    let frame = 'idle';
    let hand = 'idle';
    let angle = 0;
    let extend = 0;
    let visible = 'back';

    switch (p.state) {
        case 'hurt':
            frame = 'hurt';
            visible = 'none';
            break;
        case 'dash':
        case 'dashEnd':
            frame = 'dash';
            visible = 'none';
            break;
        case 'attack': {
            const a = p.attack;
            if (!a) break;
            const pose = a.phase === 'startup' ? 'windup' : a.phase === 'active' ? 'strike' : 'follow';
            const air = a.air && a.dir === 'side';
            if (a.dir === 'up') frame = 'up';
            else if (a.dir === 'down') frame = 'down';
            else frame = pose + (air ? '_air' : '');
            hand = a.dir === 'up' || a.dir === 'down' ? a.dir : pose;
            visible = 'hand';
            const dur = a.phase === 'startup' ? a.def.startup : a.phase === 'active' ? a.def.active : 6;
            const k = clamp(a.t / Math.max(1, dur), 0, 1);
            if (a.weapon.swing === 'slash' && a.dir === 'side') {
                const [from, to] = SLASH_ANGLES[a.phase];
                angle = from + (to - from) * k;
            } else {
                angle = a.dir === 'up' ? -Math.PI / 2 : a.dir === 'down' ? Math.PI / 2 : 0;
                const [from, to] = THRUST_EXT[a.phase];
                extend = from + (to - from) * k;
                if (a.dir !== 'side') {
                    angle = 0;
                }
            }
            break;
        }
        case 'air':
            frame = b.vy < 0 ? 'jump' : 'fall';
            break;
        case 'run':
            frame = 'run' + (Math.floor(t / 4) % 6);
            break;
        default:
            frame = Math.floor(t / 32) % 2 ? 'idle2' : 'idle';
    }

    // 蹲姿覆盖（攻击时也用蹲姿帧，手锚点用蹲姿的）
    if (p.crouched && p.state !== 'dash' && p.state !== 'dashEnd' && p.state !== 'hurt' && !p.dead) {
        if (p.state === 'attack' && p.attack) {
            const a = p.attack;
            const pose = a.phase === 'startup' ? 'windup' : a.phase === 'active' ? 'strike' : 'follow';
            if (a.dir === 'side') {
                p.poseFrame = 'crouch_' + pose;
                p.handPose = 'crouch_' + pose;
            } else {
                p.poseFrame = 'crouch';
                p.handPose = 'crouch';
            }
        } else {
            const moving = Math.abs(b.vx) > 0.35;
            p.poseFrame = moving ? (Math.floor(t / 6) % 2 ? 'crouchWalk1' : 'crouchWalk0') : 'crouch';
            p.handPose = 'crouch';
        }
        if (p.state !== 'attack' && p.state !== 'dash' && p.state !== 'dashEnd') setState(p, b.onGround ? 'crouch' : 'air');
    } else if (p.state === 'crouch') {
        setState(p, b.onGround ? 'idle' : 'air');
    }

    p.handPose = hand;
    p.poseFrame = frame;
    p.weaponAngle = angle;
    p.weaponExtend = extend;
    p.weaponVisible = visible;
}

/** 当前武器尖端的世界坐标（刀光拖尾用），随武器角度/伸缩/朝向变化 */
export function weaponTipPos(player, alpha = 1) {
    const b = player.body;
    const sx = b.px + (b.x - b.px) * alpha - 3;
    const offY = String(player.poseFrame).startsWith('crouch') ? -11 : -1;
    const sy = b.py + (b.y - b.py) * alpha + offY;
    const anchor = PLAYER_SHEET.hands[player.handPose] || PLAYER_SHEET.hands.idle;
    const flip = player.facing < 0;
    const hx = flip ? sx + (PLAYER_SHEET.w - anchor[0]) : sx + anchor[0];
    const hy = sy + anchor[1];
    const angle = flip ? Math.PI - player.weaponAngle : player.weaponAngle;
    const sprite = WEAPON_SPRITES[player.weapon];
    const bladeLen = sprite ? sprite.w - sprite.pivot[0] : 8;
    const ext = player.weaponExtend + bladeLen;
    return {
        x: hx + Math.cos(angle) * ext,
        y: hy + Math.sin(angle) * ext,
        angle,
        hasWeapon: Boolean(sprite)
    };
}

/** 渲染插值用坐标 */
export function renderPos(p, alpha) {
    const b = p.body;
    return {
        x: b.px + (b.x - b.px) * alpha,
        y: b.py + (b.y - b.py) * alpha
    };
}
