// 敌人基础数值（行为逻辑在 src/game/enemies.js）
export const ENEMIES = {
    slime: {
        id: 'slime', name: '史莱姆', w: 14, h: 10, hp: 2, contact: 1, coins: 1,
        speed: 1.2, hopVy: -3.2, idleMin: 40, idleMax: 90, aggro: 110
    },
    bat: {
        id: 'bat', name: '蝙蝠', w: 14, h: 10, hp: 1, contact: 1, coins: 1,
        speed: 1.6, aggro: 130, waveAmp: 10
    },
    skeleton: {
        id: 'skeleton', name: '骷髅兵', w: 12, h: 26, hp: 4, contact: 1, coins: 3,
        speed: 0.6, shield: true, aggro: 70, windup: 26, attackFrames: 10, recover: 30, reach: 20, damage: 2
    },
    thrower: {
        id: 'thrower', name: '投矛手', w: 12, h: 24, hp: 3, contact: 1, coins: 2,
        aggro: 170, windup: 32, cooldown: 90, damage: 2
    },
    plant: {
        id: 'plant', name: '炮台花', w: 14, h: 16, hp: 3, contact: 1, coins: 2,
        aggro: 150, windup: 40, cooldown: 120, damage: 2, static: true
    },
    charger: {
        id: 'charger', name: '冲锋兽', w: 24, h: 16, hp: 5, contact: 1, coins: 4,
        speed: 0.8, chargeSpeed: 4.6, aggro: 150, windup: 30, stun: 60, damage: 2, breakWalls: true
    }
};

export const ENEMY_ORDER = ['slime', 'bat', 'skeleton', 'thrower', 'plant', 'charger'];

/** 精英变体：第三章使用，血量与速度提升，掉落翻倍 */
export const ELITE_MODIFIERS = { hp: 1.6, speed: 1.2, coins: 2, tint: '#ff6b6b' };
