// 武器像素图：全部朝右，握把在左侧。pivot 为旋转中心
import { frame } from './helpers.js';

export const WEAPON_SPRITES = {
    knife: {
        w: 14,
        h: 5,
        pivot: [3, 2],
        rows: frame(14, 5, [
            '...00000000...',
            '.0KK0iiiiiC0..',
            '.0KK0iiiiiC0..',
            '...00000000...',
            '..............'
        ])
    },
    greatsword: {
        w: 24,
        h: 7,
        pivot: [2, 3],
        rows: frame(24, 7, [
            '....0000000000000000....',
            '.0.0444444444444450....',
            '0yK0444444444444450....',
            '0yK0555555555555550....',
            '.0.0444444444444450....',
            '....0000000000000000....',
            '........................'
        ])
    },
    spear: {
        w: 26,
        h: 5,
        pivot: [2, 2],
        rows: frame(26, 5, [
            '..................000.....',
            '.0KKKKKKKKKKKKKKKK0ii0....',
            '0nKKKKKKKKKKKKKKKKK0ii0...',
            '.0KKKKKKKKKKKKKKKK0ii0....',
            '..................000.....'
        ])
    }
};
