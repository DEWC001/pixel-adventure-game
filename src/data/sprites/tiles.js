// 瓦片与装饰像素图（16×16 瓦片）。实心地块的底纹在渲染层按主题程序生成
import { frame } from './helpers.js';

const grassTop = frame(16, 16, [
    '0G0GG0G0GG0G0GG0',
    'GGGGGGGGGGGGGGGG',
    'GLGGGGGLGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'gGGGgGGGGgGGGGGg',
    'kKKkKKKkKKKKkKKk',
    'KKKKkKKKKKKKKKKK',
    'KkKKKKKkKKKKkKKK',
    'KKKKKKKKKkKKKKKK',
    'KkKKKkKKKKKKKkKK',
    'KKKKKKKKKKkKKKKK',
    'KKkKKKKKKKKKKKkK',
    'KKKKKkKKKKKKKKKK',
    'KkKKKKKKKkKKKKKk',
    'KKKKKKKKKKKKKKKK',
    'KKKKkKKKKKKKKKkK'
]);

const oneway = frame(16, 16, [
    '0000000000000000',
    '0nKnKnKnKnKnKnK0',
    '0KKKKKKKKKKKKKK0',
    '0kkkkkkkkkkkkkk0',
    '0550000000000550',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
]);

const spike = frame(16, 16, [
    '...4.......4....',
    '..040.....040...',
    '..0440....0440..',
    '.04440...04440..',
    '.044440..044440.',
    '0444444044444440',
    '0444444044444440',
    '.00000000000000.',
    '.0qqqqqqqqqqqq0.',
    '.0qQqqqQqqqqQq0.',
    '.00000000000000.',
    '................',
    '................',
    '................',
    '................',
    '................'
]);

const spring0 = frame(16, 16, [
    '..00000000000000',
    '..0RRRRRRRRRRR0.',
    '..0RrrrrrrrrrR0.',
    '..0000000000000.',
    '.....04....40...',
    '.....044..440...',
    '......044440....',
    '.....04444440...',
    '......044440....',
    '.....04444440...',
    '......044440....',
    '....000000000...',
    '...0qqqqqqqqq0..',
    '...0qqqqqqqqq0..',
    '...00000000000..',
    '................'
]);

const spring1 = frame(16, 16, [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..00000000000000',
    '..0RRRRRRRRRRR0.',
    '..0RrrrrrrrrrR0.',
    '..0000000000000.',
    '....000000000...',
    '...0qqqqqqqqq0..',
    '...0qqqqqqqqq0..',
    '...00000000000..',
    '................'
]);

const breakable = frame(16, 16, [
    '0000000000000000',
    '0nKKKKKKKKKKKKn0',
    '0KkKKkKKKKkKKkK0',
    '0KKKKkkKKkkKKKK0',
    '0KkKKKkkkkKKKkK0',
    '0KKKKKkkkKKKKKK0',
    '0KKKKkKKKKkKKKK0',
    '0KkKKkKKKKkKKkK0',
    '0KKKKkkKKkkKKKK0',
    '0KkKKKkkkkKKKkK0',
    '0KKKKKkkkKKKKKK0',
    '0KKKKkKKKKkKKKK0',
    '0KkKKkKKKKkKKkK0',
    '0nKKKKKKKKKKKKn0',
    '0000000000000000',
    '................'
]);

const bush = frame(20, 10, [
    '......0000..........',
    '...000GGGG000.......',
    '..0GGGGGGGGGG0......',
    '.0GGGLLGGGGGGG0.....',
    '0GGGGGGGGGLLGGG00...',
    '0GGGGGGGGGGGGGGGG0..',
    '0GGLLGGGGGGGGGGGGG0.',
    '0gGGGGGGgGGGGGGGGg0.',
    '.0ggggggggggggggg0..',
    '..000000000000000...'
]);

const tuft = frame(6, 4, [
    '..0.0.',
    '.0G0G0',
    '0GGGG0',
    '.0000.'
]);

const flower = frame(4, 6, [
    '.00.',
    '0RR0',
    '0YY0',
    '.00.',
    '.g..',
    '.g..'
]);

const flowerBlue = flower.map(row => row.replace(/R/g, 'm'));

const rock = frame(10, 7, [
    '...0000...',
    '..0QQQQ0..',
    '.0Q5QQQQ0.',
    '0QQQQQ3Q0.',
    '0Q3QQQQQ0.',
    '.0QQQQQ0..',
    '..00000...'
]);

const mushroom = frame(6, 6, [
    '..00..',
    '.0RR0.',
    '0RYYR0',
    '000000',
    '.0ww0.',
    '.0ww0.'
]);

const torch0 = frame(6, 14, [
    '..00..',
    '.0Yy0.',
    '.0yO0.',
    '..00..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..00..'
]);

const torch1 = frame(6, 14, [
    '..00..',
    '.0Oy0.',
    '.0Yy0.',
    '..00..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..0K..',
    '..00..'
]);

const stalactite = frame(8, 12, [
    '00000000',
    '0UUUUUU0',
    '0U3UUUU0',
    '.0UUUU0.',
    '.0UU3U0.',
    '..0UU0..',
    '..0UU0..',
    '..0U30..',
    '...00...',
    '........',
    '........',
    '........'
]);

export const TILE_SPRITES = {
    name: 'tiles',
    frames: {
        grassTop: { w: 16, h: 16, rows: grassTop },
        oneway: { w: 16, h: 16, rows: oneway },
        spike: { w: 16, h: 16, rows: spike },
        spring0: { w: 16, h: 16, rows: spring0 },
        spring1: { w: 16, h: 16, rows: spring1 },
        breakable: { w: 16, h: 16, rows: breakable }
    }
};

export const DECOR_SPRITES = {
    name: 'decor',
    frames: {
        bush: { w: 20, h: 10, rows: bush },
        tuft: { w: 6, h: 4, rows: tuft },
        flower: { w: 4, h: 6, rows: flower },
        flowerBlue: { w: 4, h: 6, rows: flowerBlue },
        rock: { w: 10, h: 7, rows: rock },
        mushroom: { w: 6, h: 6, rows: mushroom },
        torch0: { w: 6, h: 14, rows: torch0 },
        torch1: { w: 6, h: 14, rows: torch1 },
        stalactite: { w: 8, h: 12, rows: stalactite }
    }
};
