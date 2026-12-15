// 道具、地形物件与 HUD 图标
import { frame } from './helpers.js';

const coin0 = frame(8, 8, [
    '..0000..',
    '.0yyYy0.',
    '0yYffYy0',
    '0yfYffy0',
    '0yffYfy0',
    '0yYffYy0',
    '.0yyyy0.',
    '..0000..'
]);
const coin1 = frame(8, 8, [
    '...00...',
    '..0yy0..',
    '.0yYYy0.',
    '.0yYfy0.',
    '.0yffy0.',
    '.0yyy0..',
    '..0yy0..',
    '...00...'
]);
const coin2 = frame(8, 8, [
    '...00...',
    '..0yy0..',
    '...0yy0.',
    '...0yf0.',
    '...0yf0.',
    '...0y0..',
    '..0yy0..',
    '...00...'
]);

const potion = frame(8, 10, [
    '..0000..',
    '...00...',
    '..0ww0..',
    '.0wRRw0.',
    '0wRRRRw0',
    '0wRRRRw0',
    '0wRRRrw0',
    '.0rrrr0.',
    '..0000..',
    '........'
]);

const crystal0 = frame(10, 14, [
    '....00....',
    '...0Ci0...',
    '..0Ciii0..',
    '.0Ciiiii0.',
    '0Ciiiiiii0',
    '0iiiiiiii0',
    '0iiiiiiii0',
    '.0iiiiii0.',
    '.0iiiiii0.',
    '..0iiii0..',
    '..0iiii0..',
    '...0ii0...',
    '....00....',
    '..........'
]);
const crystal1 = frame(10, 14, [
    '....00....',
    '...0ii0...',
    '..0iCii0..',
    '.0iCiiii0.',
    '0iCiiiiii0',
    '0iiiiiiCi0',
    '0iiiiiCii0',
    '.0iiiCii0.',
    '.0iiiiii0.',
    '..0iiii0..',
    '..0iiii0..',
    '...0ii0...',
    '....00....',
    '..........'
]);
const crystalEmpty = frame(10, 14, [
    '....00....',
    '...0110...',
    '..012210..',
    '.01222210.',
    '0122222210',
    '0122222210',
    '0122222210',
    '.01222210.',
    '.01222210.',
    '..012210..',
    '..012210..',
    '...0110...',
    '....00....',
    '..........'
]);

const heart = frame(7, 6, [
    '.00.00.',
    '0RR0RR0',
    '0RRRRR0',
    '0RRRRR0',
    '.0RRR0.',
    '..000..'
]);

const flagOff = frame(12, 24, [
    '....00......',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '...0UUU0....',
    '..0UUUUU0...',
    '..0000000...'
]);
const flagOn = frame(12, 24, [
    '....00000000',
    '....0GGGGGG0',
    '....0GLLLLG0',
    '....0GLLLLG0',
    '....0GLLLLG0',
    '....0GGGGGG0',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '....040.....',
    '...0UUU0....',
    '..0UUUUU0...',
    '..0000000...'
]);

const sign = frame(12, 12, [
    '.0000000000.',
    '0nKKKKKKKKn0',
    '0KnnnnnnnKK0',
    '0KnKKKKKnKK0',
    '0KnnnnnnnKK0',
    '0KnKKKnKKKK0',
    '0KnnnnnnnKK0',
    '.0000000000.',
    '....0KK0....',
    '....0KK0....',
    '....0KK0....',
    '...000000...'
]);

// 终点拱门 32×40：程序拼装，保证每行恰好 32 列
function buildGate(portalChar, glintChar) {
    const W = 32;
    const rows = [];
    const dots = n => '.'.repeat(n);
    const rep = (ch, n) => ch.repeat(n);
    const portal = (width, y) => {
        let s = '';
        for (let x = 0; x < width; x++) {
            s += (glintChar && (x * 3 + y * 5) % 11 === 0) ? glintChar : portalChar;
        }
        return s;
    };
    const insets = [8, 6, 5, 4, 3, 2, 2, 1, 1];
    for (let y = 0; y < 9; y++) {
        const i = insets[y];
        const pw = 16 - 2 * i;
        if (y <= 3) {
            rows.push(dots(i) + '0' + rep('U', 2) + rep('5', 10 + pw) + rep('U', 2) + '0' + dots(i));
        } else if (y === 4) {
            rows.push(dots(i) + '0' + rep('U', 2) + rep('5', 4) + rep('0', pw) + rep('5', 4) + rep('U', 2) + '0' + dots(i));
        } else {
            rows.push(dots(i) + '0' + rep('U', 2) + rep('5', 4) + '0' + portal(pw, y) + '0' + rep('5', 4) + rep('U', 2) + '0' + dots(i));
        }
    }
    for (let y = 9; y < 30; y++) {
        rows.push('0' + rep('U', 2) + rep('5', 4) + '0' + portal(16, y) + '0' + rep('5', 4) + rep('U', 2) + '0');
    }
    rows.push('0' + rep('U', 2) + rep('5', 26) + rep('U', 2) + '0');
    rows.push('.0' + rep('U', 2) + rep('5', 24) + rep('U', 2) + '0.');
    rows.push('..0' + rep('U', 2) + rep('5', 22) + rep('U', 2) + '0..');
    rows.push('...0' + rep('U', 2) + rep('5', 20) + rep('U', 2) + '0...');
    rows.push('......0' + rep('U', 18) + '0......');
    rows.push(dots(7) + rep('0', 18) + dots(7));
    rows.push(dots(4) + rep('0', 24) + dots(4));
    rows.push('...0' + rep('U', 24) + '0...');
    rows.push('..0' + rep('U', 2) + rep('5', 22) + rep('U', 2) + '0..');
    rows.push(dots(2) + rep('0', 28) + dots(2));
    return frame(W, 40, rows);
}

const gate = buildGate('i', 'C');
const gateLocked = buildGate('2', null);

const bossGate = frame(16, 32, [
    '0000000000000000',
    '0qqqqqqqqqqqqqq0',
    '0q000000000000q0',
    '0q0uuuuuuuuuu0q0',
    '0q0u00000000u0q0',
    '0q0u0qqqqqq0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0q0qq0q0u0q0',
    '0q0u0q0qq0q0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0qqqqqq0u0q0',
    '0q0u00000000u0q0',
    '0q0uuuuuuuuuu0q0',
    '0q000000000000q0',
    '0qqqqqqqqqqqqqq0',
    '0q000000000000q0',
    '0q0uuuuuuuuuu0q0',
    '0q0u00000000u0q0',
    '0q0u0qqqqqq0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0q0qq0q0u0q0',
    '0q0u0q0qq0q0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0q0000q0u0q0',
    '0q0u0qqqqqq0u0q0',
    '0q0u00000000u0q0',
    '0q0uuuuuuuuuu0q0',
    '0q000000000000q0',
    '0qqqqqqqqqqqqqq0',
    '0000000000000000'
]);

const bomb = frame(8, 8, [
    '...0y...',
    '..03...',
    '.0qq0..',
    '0qqqq0.',
    '0qqqqq0',
    '0q6qqq0',
    '0qqqqq0',
    '.00000.'
]);

const rock = frame(10, 10, [
    '...0000...',
    '..0QQQQ0..',
    '.0QQ3QQQ0.',
    '0QQQQQ3QQ0',
    '0Q3QQQQQQ0',
    '0QQQQ3QQQ0',
    '0QQQQQQQQ0',
    '.0QQ3QQQ0.',
    '..0QQQQ0..',
    '...0000...'
]);

const spearProjectile = frame(12, 3, [
    '........000.',
    '0KKKKKKKK0i0',
    '........000.'
]);

const wave = frame(16, 8, [
    '00000000........',
    '0PPPPPP00000000.',
    '0PPePPPPPPPPPP00',
    '0PePPPePPPPPPPP0',
    '0PPPPPPPPPPPPPP0',
    '000000000PPPPPP0',
    '........00000000',
    '................'
]);

const fistIcon = frame(10, 10, [
    '...0000...',
    '..0ssss0..',
    '.0ssssss0.',
    '0sSssSss0.',
    '0sssssss0.',
    '0sSssssS0.',
    '.0ssssss0.',
    '.0sSssSs0.',
    '..0ssss0..',
    '...0000...'
]);

const keyIcon = frame(8, 8, [
    '.00.....',
    '0yy0....',
    '0yy0....',
    '.00.....',
    '.0y0....',
    '..0y0...',
    '.0y0....',
    '..0.....'
]);

const sparkle = frame(5, 5, [
    '..6..',
    '.6Y6.',
    '6YwY6',
    '.6Y6.',
    '..6..'
]);

export const ITEM_SPRITES = {
    name: 'items',
    frames: {
        coin0: { w: 8, h: 8, rows: coin0 },
        coin1: { w: 8, h: 8, rows: coin1 },
        coin2: { w: 8, h: 8, rows: coin2 },
        potion: { w: 8, h: 10, rows: potion },
        crystal0: { w: 10, h: 14, rows: crystal0 },
        crystal1: { w: 10, h: 14, rows: crystal1 },
        crystalEmpty: { w: 10, h: 14, rows: crystalEmpty },
        heart: { w: 7, h: 6, rows: heart },
        flagOff: { w: 12, h: 24, rows: flagOff },
        flagOn: { w: 12, h: 24, rows: flagOn },
        sign: { w: 12, h: 12, rows: sign },
        gate: { w: 32, h: 40, rows: gate },
        gateLocked: { w: 32, h: 40, rows: gateLocked },
        bossGate: { w: 16, h: 32, rows: bossGate },
        bomb: { w: 8, h: 8, rows: bomb },
        rock: { w: 10, h: 10, rows: rock },
        spearProjectile: { w: 12, h: 3, rows: spearProjectile },
        wave: { w: 16, h: 8, rows: wave },
        fistIcon: { w: 10, h: 10, rows: fistIcon },
        keyIcon: { w: 8, h: 8, rows: keyIcon },
        sparkle: { w: 5, h: 5, rows: sparkle }
    }
};
