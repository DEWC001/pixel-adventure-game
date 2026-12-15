// 攻击特效：按武器区分的弧光 / 突刺 / 冲击环 / 地面冲击波 / 残影。数据与更新在此，绘制需要 ctx
import { WEAPONS } from '../data/weapons.js';

export function createVfx(max = 160) {
    const list = [];
    return {
        list,
        add(effect) {
            if (list.length >= max) list.shift();
            effect.t = 0;
            list.push(effect);
            return effect;
        },
        update() {
            for (let i = list.length - 1; i >= 0; i--) {
                const e = list[i];
                e.t++;
                if (e.type === 'shock') {
                    e.x += e.dir * e.speed;
                    e.y = e.groundY;
                }
                if (e.t >= e.life) list.splice(i, 1);
            }
        },
        clear() {
            list.length = 0;
        }
    };
}

// ---------- 基础特效 ----------

function pt(player) {
    const b = player.body;
    return { cx: b.x + b.w / 2, cy: b.y + b.h / 2, f: player.facing, p: player };
}

function arc(vfx, o) {
    vfx.add({ type: 'arc', r0: 6, r1: 24, a0: -1.6, a1: 0.7, width: 6, colors: ['#ffffff', '#ffffff'], life: 10, grow: 4, ...o });
}

function thrust(vfx, o) {
    vfx.add({ type: 'thrust', angle: 0, length: 24, width: 6, colors: ['#ffffff', '#ffffff'], life: 8, ...o });
}

function burst(vfx, o) {
    vfx.add({ type: 'burst', r0: 2, r1: 12, colors: ['#ffffff'], life: 8, spokes: 4, ...o });
}

function ring(vfx, o) {
    vfx.add({ type: 'ring', r0: 2, r1: 18, color: '#ffffff', life: 12, ...o });
}

export function groundShock(vfx, o) {
    vfx.add({ type: 'shock', speed: 3, height: 16, color: '#ffbe0b', life: 40, ...o });
}

function ghost(vfx, o) {
    vfx.add({ type: 'ghost', life: 14, ...o });
}

const DIR = f => (f > 0 ? 0 : Math.PI);
const UP = -Math.PI / 2;
const DOWN = Math.PI / 2;

// ---------- 每种攻击的出手特效 ----------

const EMIT = {
    // 空手：拳风冲击环 + 速度线
    jab(v, { cx, cy, f }, particles) {
        burst(v, { x: cx + f * 13, y: cy - 2, r1: 11, colors: ['#fff3b0', '#ffbe0b'], life: 7 });
        thrust(v, { x: cx + f * 3, y: cy - 2, angle: DIR(f), length: 15, width: 7, colors: ['#ffbe0b', '#fff3b0'], life: 6 });
        particles.burst(cx + f * 16, cy - 2, 3, { speed: 2.5, angle: DIR(f), spread: 0.5, colors: ['#fff3b0'], life: 7, dirX: f * 2 });
    },
    jab2(v, { cx, cy, f }, particles) {
        burst(v, { x: cx + f * 13, y: cy + 2, r1: 11, colors: ['#fff3b0', '#ffbe0b'], life: 7 });
        thrust(v, { x: cx + f * 3, y: cy + 2, angle: DIR(f), length: 15, width: 7, colors: ['#ffbe0b', '#fff3b0'], life: 6 });
        particles.burst(cx + f * 16, cy + 2, 3, { speed: 2.5, angle: DIR(f), spread: 0.5, colors: ['#fff3b0'], life: 7, dirX: f * 2 });
    },
    heavyPunch(v, { cx, cy, f }, particles) {
        burst(v, { x: cx + f * 15, y: cy - 1, r0: 4, r1: 30, colors: ['#fff3b0', '#ffbe0b'], life: 12, spokes: 8 });
        ring(v, { x: cx + f * 15, y: cy - 1, r1: 26, color: '#ffbe0b', life: 10 });
        thrust(v, { x: cx + f * 2, y: cy - 1, angle: DIR(f), length: 24, width: 12, colors: ['#ffbe0b', '#ffffff'], life: 8 });
        particles.burst(cx + f * 20, cy - 1, 10, { speed: 3.5, angle: DIR(f), spread: 1.2, colors: ['#fff3b0', '#ffbe0b', '#ffffff'], life: 12, dirX: f * 2 });
    },
    upper(v, { cx, cy }, particles) {
        thrust(v, { x: cx, y: cy - 4, angle: UP, length: 30, width: 12, colors: ['#ffbe0b', '#fff3b0'], life: 9 });
        burst(v, { x: cx, y: cy - 26, r1: 12, colors: ['#fff3b0', '#ffbe0b'], life: 8 });
        particles.burst(cx, cy - 20, 6, { speed: 2.5, angle: UP, spread: 1.2, colors: ['#fff3b0'], life: 10, gravity: 0.1 });
    },
    dive(v, { cx, cy }, particles) {
        thrust(v, { x: cx, y: cy + 4, angle: DOWN, length: 30, width: 12, colors: ['#ffbe0b', '#fff3b0'], life: 9 });
        particles.burst(cx, cy + 20, 6, { speed: 2, angle: DOWN, spread: 1.4, colors: ['#fff3b0'], life: 10 });
    },

    // 小刀：细而快的青色弧光
    slashThin(v, o) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 8, r1: 28, a0: -1.8, a1: 0.8, width: 6, colors: ['#3fc1c9', '#bfefff'], life: 9, grow: 3 });
    },
    slashThin2(v, o) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 8, r1: 28, a0: 0.8, a1: -1.8, width: 6, colors: ['#3fc1c9', '#bfefff'], life: 9, grow: 3 });
    },
    slashCross(v, o) {
        EMIT.slashThin(v, o);
        EMIT.slashThin2(v, o);
        ghost(v, { x: o.p.body.x, y: o.p.body.y, f: o.f, frame: o.p.poseFrame, color: '#3fc1c9' });
    },
    slashCrossHeavy(v, o, particles) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 7, r1: 34, a0: -2.0, a1: 0.9, width: 11, colors: ['#3fc1c9', '#bfefff'], life: 14, grow: 5 });
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 7, r1: 34, a0: 0.9, a1: -2.0, width: 11, colors: ['#3fc1c9', '#bfefff'], life: 14, grow: 5 });
        burst(v, { x: o.cx + o.f * 22, y: o.cy - 2, r1: 16, colors: ['#bfefff', '#ffffff'], life: 10, spokes: 6 });
        ghost(v, { x: o.p.body.x, y: o.p.body.y, f: o.f, frame: o.p.poseFrame, color: '#3fc1c9' });
        ghost(v, { x: o.p.body.x - o.f * 10, y: o.p.body.y, f: o.f, frame: o.p.poseFrame, color: '#3fc1c9', life: 10 });
        particles.burst(o.cx + o.f * 24, o.cy - 2, 6, { speed: 3, angle: DIR(o.f), spread: 1.0, colors: ['#bfefff', '#ffffff'], life: 10, dirX: o.f * 2 });
    },
    slashThinUp(v, o) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 6, r1: 26, a0: -2.9, a1: -0.3, width: 7, colors: ['#3fc1c9', '#bfefff'], life: 10, grow: 3 });
    },

    // 大刀：宽而重的琥珀色弧光 + 地面冲击波
    cleave(v, o, particles) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 5, r1: 42, a0: -2.3, a1: 1.1, width: 16, colors: ['#e76f51', '#ffbe0b'], life: 16, grow: 6 });
        particles.burst(o.cx + o.f * 20, o.cy, 5, { speed: 2, angle: DIR(o.f), spread: 1.6, colors: ['#ffbe0b', '#ffd166'], life: 14, gravity: 0.08 });
    },
    cleaveHeavy(v, o, particles) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 4, r1: 52, a0: -2.5, a1: 1.3, width: 22, colors: ['#e76f51', '#ffbe0b'], life: 22, grow: 8 });
        burst(v, { x: o.cx + o.f * 26, y: o.cy, r0: 4, r1: 28, colors: ['#ffbe0b', '#ffd166'], life: 14, spokes: 8 });
        ghost(v, { x: o.p.body.x, y: o.p.body.y, f: o.f, frame: o.p.poseFrame, color: '#ffbe0b', life: 12 });
        if (o.p.body.onGround) {
            const gy = o.p.body.y + o.p.body.h;
            groundShock(v, { x: o.cx + o.f * 10, y: gy, groundY: gy, dir: o.f, color: '#ffbe0b', height: 14 });
            groundShock(v, { x: o.cx - o.f * 6, y: gy, groundY: gy, dir: -o.f, color: '#ffbe0b', height: 10, speed: 2 });
        }
        particles.burst(o.cx + o.f * 22, o.cy + 6, 12, { speed: 3.5, angle: -Math.PI / 2, spread: 2.4, colors: ['#ffbe0b', '#e76f51', '#ffd166'], life: 16, gravity: 0.2 });
    },
    cleaveUp(v, o, particles) {
        arc(v, { x: o.cx, y: o.cy, f: o.f, r0: 5, r1: 36, a0: -3.0, a1: -0.1, width: 15, colors: ['#e76f51', '#ffbe0b'], life: 16, grow: 5 });
        particles.burst(o.cx, o.cy - 20, 6, { speed: 2.5, angle: UP, spread: 1.6, colors: ['#ffbe0b'], life: 12 });
    },
    cleaveDown(v, o, particles) {
        thrust(v, { x: o.cx, y: o.cy + 4, angle: DOWN, length: 34, width: 16, colors: ['#e76f51', '#ffbe0b'], life: 12 });
        particles.burst(o.cx, o.cy + 24, 6, { speed: 2, angle: DOWN, spread: 1.0, colors: ['#ffbe0b'], life: 10 });
    },

    // 长枪：细长的冰蓝突刺轨迹 + 尖端涟漪
    thrust(v, o, particles) {
        thrust(v, { x: o.cx + o.f * 4, y: o.cy, angle: DIR(o.f), length: 38, width: 6, colors: ['#3a86ff', '#cfe8ff'], life: 7 });
        burst(v, { x: o.cx + o.f * 36, y: o.cy, r0: 1, r1: 7, colors: ['#cfe8ff', '#ffffff'], life: 6, spokes: 3 });
        particles.burst(o.cx + o.f * 30, o.cy, 3, { speed: 2, angle: DIR(o.f), spread: 0.3, colors: ['#cfe8ff'], life: 6, dirX: o.f * 3 });
    },
    thrust2(v, o) {
        thrust(v, { x: o.cx + o.f * 4, y: o.cy - 1, angle: DIR(o.f), length: 37, width: 5, colors: ['#3a86ff', '#cfe8ff'], life: 7 });
        burst(v, { x: o.cx + o.f * 39, y: o.cy - 1, r0: 1, r1: 8, colors: ['#cfe8ff', '#ffffff'], life: 6, spokes: 3 });
    },
    thrustHeavy(v, o, particles) {
        thrust(v, { x: o.cx + o.f * 2, y: o.cy, angle: DIR(o.f), length: 54, width: 11, colors: ['#3a86ff', '#cfe8ff'], life: 13 });
        ring(v, { x: o.cx + o.f * 48, y: o.cy, r1: 16, color: '#cfe8ff', life: 10 });
        ghost(v, { x: o.p.body.x, y: o.p.body.y, f: o.f, frame: o.p.poseFrame, color: '#3a86ff', life: 10 });
        particles.burst(o.cx + o.f * 40, o.cy, 6, { speed: 3, angle: DIR(o.f), spread: 0.5, colors: ['#cfe8ff', '#ffffff'], life: 9, dirX: o.f * 3 });
    },
    thrustUp(v, o) {
        thrust(v, { x: o.cx, y: o.cy - 4, angle: UP, length: 40, width: 6, colors: ['#3a86ff', '#cfe8ff'], life: 9 });
        ring(v, { x: o.cx, y: o.cy - 40, r1: 12, color: '#cfe8ff', life: 8 });
    },
    thrustDown(v, o) {
        thrust(v, { x: o.cx, y: o.cy + 4, angle: DOWN, length: 38, width: 6, colors: ['#3a86ff', '#cfe8ff'], life: 10 });
    }
};

/** 攻击进入判定帧时调用 */
export function spawnAttackVfx(vfx, particles, player, attack) {
    const emit = EMIT[attack.def.vfx];
    if (!emit) return;
    emit(vfx, pt(player), particles);
}

/** 命中时的接触点特效：所有武器都有白色火花，再叠加各自的颜色粒子 */
export function spawnHitVfx(vfx, particles, contact, attack, result, facing = 1) {
    const colors = attack.weapon.colors;
    const heavy = Boolean(attack.def.finisher) || attack.def.hitstop >= 5;
    const count = result === 'kill' ? 22 : heavy ? 16 : 6;
    particles.burst(contact.x, contact.y, count, {
        speed: heavy ? 4 : 2.8,
        speedVar: 2,
        life: heavy ? 16 : 10,
        colors: ['#ffffff', ...colors],
        size: heavy ? 2 : 1,
        sizeVar: 1
    });
    if (result === 'blocked') {
        burst(vfx, { x: contact.x, y: contact.y, r1: 10, colors: ['#ffffff', '#dee2e6'], life: 8, spokes: 6 });
        return;
    }
    burst(vfx, { x: contact.x, y: contact.y, r0: 2, r1: heavy ? 22 : 12, colors: ['#ffffff', colors[0]], life: heavy ? 12 : 7, spokes: heavy ? 8 : 5 });
    if (attack.weapon.id === 'greatsword') {
        particles.burst(contact.x, contact.y + 10, 6, { speed: 2.5, angle: -Math.PI / 2, spread: 2.6, colors: ['#dee2e6', '#8a93a8'], life: 14, gravity: 0.2 });
    }
    if (attack.weapon.id === 'spear') {
        const angle = attack.dir === 'up' ? UP : attack.dir === 'down' ? DOWN : DIR(facing);
        thrust(vfx, { x: contact.x, y: contact.y, angle, length: 18, width: 4, colors: ['#cfe8ff', '#ffffff'], life: 6 });
    }
    if (attack.dir === 'down' || attack.dir === 'up') {
        ring(vfx, { x: contact.x, y: contact.y, r1: 18, color: colors[0], life: 10 });
    }
}

// ---------- 刀光拖尾 ----------
export function drawBladeTrail(ctx, trail, camX, camY) {
    if (trail.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < trail.length - 1; i++) {
        const a = trail[i];
        const b = trail[i + 1];
        const fade = 1 - a.t / 12;
        const ax = Math.round(a.x - camX);
        const ay = Math.round(a.y - camY);
        const bx = Math.round(b.x - camX);
        const by = Math.round(b.y - camY);
        ctx.globalAlpha = fade * 0.75;
        ctx.strokeStyle = a.color;
        ctx.lineWidth = Math.max(1, a.width * fade);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.globalAlpha = fade * 0.55;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, a.width * fade * 0.35);
        ctx.stroke();
    }
    ctx.restore();
}

// ---------- 绘制 ----------

function mirrorAngle(a, f) {
    return f > 0 ? a : Math.PI - a;
}

export function drawVfx(ctx, vfx, camX, camY, drawGhost, filter = null) {
    for (const e of vfx.list) {
        if (filter && !filter(e)) continue;
        const k = e.t / e.life;
        const alpha = Math.max(0, 1 - k * k);
        const x = e.x - camX;
        const y = e.y - camY;
        ctx.save();
        ctx.globalCompositeOperation = e.type === 'ghost' ? 'source-over' : 'lighter';
        switch (e.type) {
            case 'arc': drawArc(ctx, e, x, y, k, alpha); break;
            case 'thrust': drawThrust(ctx, e, x, y, k, alpha); break;
            case 'burst': drawBurst(ctx, e, x, y, k, alpha); break;
            case 'ring': drawRing(ctx, e, x, y, k, alpha); break;
            case 'shock': drawShock(ctx, e, x, y, k, alpha); break;
            case 'ghost': if (drawGhost) drawGhost(e, alpha); break;
            default: break;
        }
        ctx.restore();
    }
}

function drawArc(ctx, e, x, y, k, alpha) {
    const reveal = Math.min(1, k / 0.35);
    const R1 = e.r1 + e.grow * k;
    const N = 16;
    const sweep = (e.a1 - e.a0) * reveal;
    const shape = (widthScale) => {
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
            const s = i / N;
            const a = mirrorAngle(e.a0 + sweep * s, e.f);
            ctx.lineTo(x + Math.cos(a) * R1, y + Math.sin(a) * R1);
        }
        for (let i = N; i >= 0; i--) {
            const s = i / N;
            const a = mirrorAngle(e.a0 + sweep * s, e.f);
            const w = e.width * widthScale * Math.pow(Math.sin(Math.PI * s), 0.7);
            const r = R1 - w;
            ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        ctx.closePath();
    };
    // 外晕（加法发光后像刀光在空气里发亮）
    ctx.globalAlpha = alpha * 0.22;
    ctx.fillStyle = e.colors[0];
    shape(2.2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = e.colors[0];
    shape(1);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = e.colors[1];
    shape(0.4);
    ctx.fill();
}

function drawThrust(ctx, e, x, y, k, alpha) {
    const L = e.length * Math.min(1, k / 0.3);
    const cos = Math.cos(e.angle);
    const sin = Math.sin(e.angle);
    const px = -sin;
    const py = cos;
    const tipX = x + cos * L;
    const tipY = y + sin * L;
    const poly = (w) => {
        ctx.beginPath();
        ctx.moveTo(x + px * w, y + py * w);
        ctx.lineTo(x - px * w, y - py * w);
        ctx.lineTo(tipX, tipY);
        ctx.closePath();
    };
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = e.colors[0];
    poly(e.width / 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = e.colors[1];
    poly(e.width * 0.22);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
}

function drawBurst(ctx, e, x, y, k, alpha) {
    const ease = 1 - Math.pow(1 - k, 2);
    const r = e.r0 + (e.r1 - e.r0) * ease;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = e.colors[0];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = e.colors[1] || '#ffffff';
    ctx.lineWidth = 1;
    for (let i = 0; i < e.spokes; i++) {
        const a = (i / e.spokes) * Math.PI * 2 + k * 0.6;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
        ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15);
        ctx.stroke();
    }
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = '#ffffff';
    const c = Math.max(1, 3 * (1 - k));
    ctx.fillRect(Math.round(x - c), Math.round(y - c), Math.round(c * 2), Math.round(c * 2));
}

function drawRing(ctx, e, x, y, k, alpha) {
    const ease = 1 - Math.pow(1 - k, 2);
    const r = e.r0 + (e.r1 - e.r0) * ease;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2 * (1 - k) + 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
}

function drawShock(ctx, e, x, y, k, alpha) {
    const h = e.height * (1 - k * 0.6);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = e.color;
    for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 6;
        const hh = h * (i === 1 ? 1 : 0.6);
        ctx.beginPath();
        ctx.moveTo(x + off - 4, y);
        ctx.lineTo(x + off, y - hh);
        ctx.lineTo(x + off + 4, y);
        ctx.closePath();
        ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillRect(Math.round(x - 1), Math.round(y - h), 2, Math.round(h * 0.6));
}

/** 武器配置表供其它模块查询颜色 */
export { WEAPONS };
