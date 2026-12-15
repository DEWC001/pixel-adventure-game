// 武器定义：每把武器有独立的连段（startup 前摇 / active 判定 / recovery 后摇 / cancel 可取消帧）
// box 为判定盒：以玩家中心为原点，x 向前为正，y 向下为正
// vfx 决定攻击特效类型，sfx 决定音效

const side = (o) => o;

export const WEAPONS = {
    fist: {
        id: 'fist',
        name: '空手',
        damage: 1,
        durability: Infinity,
        price: 0,
        swing: 'thrust',
        colors: ['#fff3b0', '#ffbe0b'],
        trail: '#ffe9a8',
        lunge: 0.9,
        combo: [
            side({ startup: 2, active: 3, recovery: 5, cancel: 2, box: { x: 2, y: -9, w: 16, h: 12 }, kb: { x: 1.6, y: 0 }, stun: 10, hitstop: 3, shake: 1.2, vfx: 'jab', sfx: 'swingLight' }),
            side({ startup: 2, active: 3, recovery: 5, cancel: 2, box: { x: 2, y: -7, w: 17, h: 12 }, kb: { x: 1.8, y: 0 }, stun: 10, hitstop: 3, shake: 1.2, vfx: 'jab2', sfx: 'swingLight' }),
            side({ startup: 4, active: 4, recovery: 9, cancel: 3, box: { x: 1, y: -11, w: 20, h: 18 }, kb: { x: 4.4, y: -2.4 }, launch: true, stun: 20, hitstop: 5, shake: 2.6, vfx: 'heavyPunch', sfx: 'swingHeavy', finisher: true })
        ],
        up: { startup: 3, active: 5, recovery: 9, cancel: 4, box: { x: -8, y: -28, w: 16, h: 20 }, kb: { x: 0.5, y: -4 }, launch: true, stun: 18, hitstop: 4, shake: 2, vfx: 'upper', sfx: 'swingLight' },
        down: { startup: 3, active: 9, recovery: 6, cancel: 3, box: { x: -7, y: 8, w: 14, h: 18 }, kb: { x: 0, y: 2 }, stun: 12, hitstop: 4, shake: 2, vfx: 'dive', pogo: 0.95, sfx: 'swingLight' },
        dash: { mult: 1.4, vfx: 'heavyPunch', sfx: 'swingHeavy' }
    },
    knife: {
        id: 'knife',
        name: '小刀',
        damage: 2,
        durability: 60,
        price: 200,
        swing: 'slash',
        colors: ['#a8dadc', '#3fc1c9'],
        trail: '#bfefff',
        lunge: 1.3,
        combo: [
            side({ startup: 2, active: 2, recovery: 4, cancel: 1, box: { x: 2, y: -10, w: 18, h: 14 }, kb: { x: 1.4, y: 0 }, stun: 8, hitstop: 2, shake: 1, vfx: 'slashThin', sfx: 'slashLight' }),
            side({ startup: 2, active: 2, recovery: 4, cancel: 1, box: { x: 2, y: -8, w: 19, h: 14 }, kb: { x: 1.4, y: 0 }, stun: 8, hitstop: 2, shake: 1, vfx: 'slashThin2', sfx: 'slashLight' }),
            side({ startup: 2, active: 3, recovery: 5, cancel: 2, box: { x: 2, y: -10, w: 21, h: 16 }, kb: { x: 2, y: -0.5 }, stun: 10, hitstop: 3, shake: 1.3, vfx: 'slashCross', sfx: 'slashLight' }),
            side({ startup: 4, active: 4, recovery: 10, cancel: 4, box: { x: 1, y: -11, w: 25, h: 18 }, kb: { x: 3.6, y: -1.5 }, launch: true, stun: 18, hitstop: 5, shake: 2.4, vfx: 'slashCrossHeavy', sfx: 'slashHeavy', finisher: true })
        ],
        up: { startup: 3, active: 4, recovery: 8, cancel: 3, box: { x: -9, y: -30, w: 18, h: 22 }, kb: { x: 0.5, y: -4 }, launch: true, stun: 16, hitstop: 3, shake: 1.8, vfx: 'slashThinUp', sfx: 'slashLight' },
        down: { startup: 3, active: 8, recovery: 6, cancel: 3, box: { x: -7, y: 8, w: 14, h: 18 }, kb: { x: 0, y: 2 }, stun: 12, hitstop: 3, shake: 1.8, vfx: 'dive', pogo: 1.0, sfx: 'slashLight' },
        dash: { mult: 2.0, vfx: 'slashCross', sfx: 'slashHeavy' }
    },
    greatsword: {
        id: 'greatsword',
        name: '大刀',
        damage: 4,
        durability: 50,
        price: 400,
        swing: 'slash',
        colors: ['#ffbe0b', '#e76f51'],
        trail: '#ffd166',
        lunge: 1.0,
        combo: [
            side({ startup: 8, active: 5, recovery: 14, cancel: 5, box: { x: 1, y: -14, w: 28, h: 26 }, kb: { x: 3.4, y: -1 }, stun: 20, hitstop: 6, shake: 3.5, guardBreak: true, vfx: 'cleave', sfx: 'slashHeavy' }),
            side({ startup: 9, active: 6, recovery: 20, cancel: 6, box: { x: 0, y: -16, w: 32, h: 30 }, kb: { x: 6, y: -3.6 }, launch: true, stun: 28, hitstop: 8, shake: 5, guardBreak: true, groundShock: true, vfx: 'cleaveHeavy', sfx: 'slashHeavy', finisher: true })
        ],
        up: { startup: 7, active: 6, recovery: 16, cancel: 6, box: { x: -10, y: -32, w: 20, h: 24 }, kb: { x: 1, y: -5 }, launch: true, stun: 24, hitstop: 7, shake: 4, guardBreak: true, vfx: 'cleaveUp', sfx: 'slashHeavy' },
        down: { startup: 5, active: 12, recovery: 10, cancel: 5, box: { x: -8, y: 8, w: 16, h: 22 }, kb: { x: 0, y: 3 }, stun: 20, hitstop: 7, shake: 4, groundShock: true, vfx: 'cleaveDown', pogo: 0.9, sfx: 'slashHeavy' },
        dash: { mult: 1.5, vfx: 'cleaveHeavy', sfx: 'slashHeavy' }
    },
    spear: {
        id: 'spear',
        name: '长枪',
        damage: 3,
        durability: 70,
        price: 800,
        swing: 'thrust',
        colors: ['#a8dadc', '#3a86ff'],
        trail: '#cfe8ff',
        lunge: 1.8,
        combo: [
            side({ startup: 4, active: 3, recovery: 7, cancel: 3, box: { x: 3, y: -6, w: 30, h: 8 }, kb: { x: 2.2, y: 0 }, stun: 12, hitstop: 3, shake: 1.4, vfx: 'thrust', sfx: 'thrust' }),
            side({ startup: 3, active: 3, recovery: 7, cancel: 3, box: { x: 3, y: -7, w: 32, h: 10 }, kb: { x: 2.4, y: 0 }, stun: 12, hitstop: 3, shake: 1.4, vfx: 'thrust2', sfx: 'thrust' }),
            side({ startup: 6, active: 4, recovery: 12, cancel: 5, box: { x: 3, y: -6, w: 40, h: 10 }, kb: { x: 5, y: -1 }, stun: 22, hitstop: 6, shake: 3, pierce: true, vfx: 'thrustHeavy', sfx: 'thrustHeavy', finisher: true })
        ],
        up: { startup: 5, active: 5, recovery: 10, cancel: 5, box: { x: -5, y: -36, w: 10, h: 30 }, kb: { x: 0.5, y: -5 }, launch: true, stun: 20, hitstop: 5, shake: 2.5, vfx: 'thrustUp', sfx: 'thrust' },
        down: { startup: 3, active: 12, recovery: 6, cancel: 3, box: { x: -4, y: 8, w: 8, h: 28 }, kb: { x: 0, y: 2 }, stun: 14, hitstop: 4, shake: 2, vfx: 'thrustDown', pogo: 1.1, sfx: 'thrust' },
        dash: { mult: 1.6, vfx: 'thrustHeavy', sfx: 'thrustHeavy' }
    }
};

export const WEAPON_ORDER = ['fist', 'knife', 'greatsword', 'spear'];

/** 计算某次攻击的实际伤害 */
export function attackDamage(weaponDef, attackDef, attackBonus, isDashAttack) {
    const base = weaponDef.damage + attackBonus;
    const mult = isDashAttack ? (weaponDef.dash?.mult || 1) : 1;
    return Math.max(1, Math.round(base * mult));
}
