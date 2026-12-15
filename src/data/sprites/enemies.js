// 敌人像素图（网络热梗表情包风格）：
// 史莱姆=滑稽斜眼、蝙蝠=阴险坏笑、骷髅兵=熊猫人、投矛手=蘑菇头、炮台花=金馆长笑、冲锋兽=柴犬斜眼
import { frame } from './helpers.js';

// ---------- 滑稽斜眼（史莱姆） ----------
const slime0 = frame(14, 10, [
    '.....0000.....',
    '...00ffff00...',
    '..0ffffffff0..',
    '.0f0ff0ff0fff0',
    '.0ff0ff0ff0ff0',
    '0f66ff66ff66f0',
    '0f66ff66ff66f0',
    '0ffff666666ff0',
    '0yfff666666fy0',
    '.000000000000.'
]);

const slime1 = frame(14, 10, [
    '..............',
    '..............',
    '..............',
    '....000000....',
    '..00ffffff00..',
    '.0f0ff0ff0ff0.',
    '0ff0ff0ff0fff0',
    '0f66ff66ff66f0',
    '0yfff666666fy0',
    '.000000000000.'
]);

const slime2 = frame(14, 10, [
    '......00......',
    '.....0ff0.....',
    '....0ffff0....',
    '...0ff0ff0....',
    '..0f0ff0ff0...',
    '..0f66f66f0...',
    '.0ff66ff66f0..',
    '.0fff6666ff0..',
    '.0yff6666fy0..',
    '..000000000...'
]);

// ---------- 阴险坏笑（蝙蝠） ----------
const bat0 = frame(16, 10, [
    '.00..........00.',
    '0PP0........0PP0',
    '0PPP0......0PPP0',
    '.0PPP0.00.0PPP0.',
    '..0PPPPPPPPPP0..',
    '...0P00PP00PP0..',
    '....0Pf0ff0P0...',
    '.....0f6666f0...',
    '......00f000....',
    '.......0000.....'
]);

const bat1 = frame(16, 10, [
    '................',
    '................',
    '......0000......',
    '.....0PPPP0.....',
    '....0P00PP00P...',
    '...0Pf0ff0fPP0..',
    '..0PP0f6666f0P0.',
    '.0PPP0.00.0PPP0.',
    '0PP0..0000..0PP0',
    '00....0000....00'
]);

// ---------- 熊猫人（骷髅兵） ----------
const pandaHead = [
    '..00......00..',
    '.0110....0110.',
    '...0vvvvvv0...',
    '..0v0vvvv0v0..',
    '..0v0vvvv0v0..',
    '...0vvvvvv0...',
    '....0vvvv0....'
];

const pandaTorso = [
    '.....0440.....',
    '....0vvvv0....',
    '...0vvvvvv0...',
    '...0v0vv0v0...',
    '...0vvvvvv0...',
    '...0v0vv0v0...',
    '...0vvvvvv0...',
    '....0vvvv0....',
    '.....0vv0.....'
];

function withShield(rows) {
    return rows.map((row, i) => (i < 8 ? row.slice(0, 10) + '0BB0' : row));
}

function withSword(rows) {
    return rows.map((row, i) => {
        if (i >= 1 && i <= 3) return row.slice(0, 10) + '0330';
        if (i >= 6) return row.slice(0, 10) + '0BB0';
        return row;
    });
}

const pandaLegsIdle = [
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '...055.0550...',
    '...000.0000...',
    '..............'
];

const pandaLegsWalk = [
    '...05..050....',
    '..05...050....',
    '..05....050...',
    '.055....0550..',
    '.000....0000..',
    '..............',
    '..............'
];

const skeletonIdle = frame(14, 26, [...pandaHead, ...pandaTorso, ...pandaLegsIdle]);
const skeletonWalk = frame(14, 26, [...pandaHead, ...pandaTorso, ...pandaLegsWalk]);
const skeletonGuard = frame(14, 26, [...pandaHead, ...withShield(pandaTorso), ...pandaLegsIdle]);
const skeletonAttack = frame(14, 26, [...pandaHead, ...withSword(pandaTorso), ...pandaLegsIdle]);

// ---------- 蘑菇头（投矛手） ----------
const mushroomHead = [
    '.....0000.....',
    '....0kkkkk0...',
    '...0kkkkkkk0..',
    '..0kkkkkkkkk0.',
    '..0k0000000k0.',
    '..0ssssssss0..',
    '...0s0ss0ss0..',
    '....0ssssss0..'
];

const throwerIdleBody = [
    '.....0440.....',
    '....0aaaa0...K',
    '...0aAAAAa0..K',
    '...0aAAAAaa0.K',
    '...0aAAAAa0..K',
    '....0kkkk0...K',
    '....0aaaa0...K',
    '....0a.0a0...K',
    '....0a.0a0...K',
    '....0a.0a0...K',
    '....0a.0a0....',
    '...0aa.0aa0...',
    '...000.0000...',
    '..............',
    '..............',
    '..............'
];

const throwerThrowBody = [
    '.....0440.....',
    '....0aaaa0....',
    '...0aAAAAa0...',
    '...0aAAAAaaa0.',
    '...0aAAAAa0.0.',
    '....0kkkk0....',
    '....0aaaa0....',
    '....0a.0a0....',
    '....0a.0a0....',
    '....0a.0a0....',
    '...0a..0a0....',
    '..0aa..0aa0...',
    '..000..0000...',
    '..............',
    '..............',
    '..............'
];

const throwerIdle = frame(14, 24, [...mushroomHead, ...throwerIdleBody]);
const throwerThrow = frame(14, 24, [...mushroomHead, ...throwerThrowBody]);

// ---------- 金馆长笑（炮台花） ----------
const kimHead = [
    '.....0000.....',
    '...00oooo00...',
    '..0oooooooo0..',
    '.0o0oooo0ooo0.',
    '.0oo0oo0oooo0.',
    '.0o00000000o0.',
    '.0ovvvvvvvvo0.',
    '..0ovvvvvvo0..',
    '..0o0000000o..'
];

const plantStem = [
    '.....0gg0.....',
    '.0G0.0gg0.0G0.',
    '0GG0.0gg0.0GG0',
    '0GG0.0gg0.0GG0',
    '.00.00gg00.00.',
    '....0ggg0.....',
    '...0ggggg0....'
];

const plantIdle = frame(14, 16, [...kimHead, ...plantStem]);

const plantOpen = frame(14, 16, [
    '.....0000.....',
    '...00oooo00...',
    '..0oooooooo0..',
    '.0o0oooo0ooo0.',
    '.0oo0oo0oooo0.',
    '0oo000000000o0',
    '0ovvvvvvvvvvo0',
    '0o0000000000o0',
    '..0ovvvvvvo0..',
    '..0o0000000o..',
    ...plantStem.slice(0, 6)
]);

// ---------- 柴犬斜眼（冲锋兽） ----------
const dogeLegsIdle = [
    '..0kk0..0kk0..0kk0......',
    '..0kk0..0kk0..0kk0......',
    '.00000..00000..00000....',
    '........................'
];

const dogeLegsWalk = [
    '.0kk0...0kk0..0kk0......',
    '..0kk0..0kk0...0kk0.....',
    '.00000..00000...00000...',
    '........................'
];

function dogeBody(legs, charging) {
    const rows = [
        '........................',
        '......00000000..........',
        '....00nnnnnnnn00........',
        '...0nnnnnnnnnnnn0.......',
        '..0nn0nnnnnnnn0nn000....',
        '.0nn0nnnnnnnnnnnnnnn00..',
        '.0nn0nnnnnnnnnnnnnnnnn0.',
        '0nnn0' + 'n'.repeat(12) + 'ww050.',
        '0nnn0' + 'n'.repeat(12) + 'ww055..',
        '0nnnnnnnnnnnnnnnnw00....',
        '.0nnnnnnnnnnnnnnnnn0....',
        '..0kkkkkkkkkkkkkk00.....',
        ...legs
    ];
    if (charging) {
        // 冲锋时整只压低两格
        return frame(24, 16, ['........................', '........................', ...rows.slice(0, 14)]);
    }
    return frame(24, 16, rows);
}

const chargerIdle = dogeBody(dogeLegsIdle, false);
const chargerWalk = dogeBody(dogeLegsWalk, false);
const chargerCharge = dogeBody(dogeLegsIdle, true);

export const ENEMY_SPRITES = {
    slime: { name: 'slime', w: 14, h: 10, frames: { idle: slime0, squash: slime1, hop: slime2 } },
    bat: { name: 'bat', w: 16, h: 10, frames: { up: bat0, down: bat1 } },
    skeleton: { name: 'skeleton', w: 14, h: 26, frames: { idle: skeletonIdle, walk: skeletonWalk, guard: skeletonGuard, attack: skeletonAttack } },
    thrower: { name: 'thrower', w: 14, h: 24, frames: { idle: throwerIdle, throw: throwerThrow } },
    plant: { name: 'plant', w: 14, h: 16, frames: { idle: plantIdle, open: plantOpen } },
    charger: { name: 'charger', w: 24, h: 16, frames: { idle: chargerIdle, walk: chargerWalk, charge: chargerCharge } }
};
