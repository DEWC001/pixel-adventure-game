// 敌人像素图。每个敌人一个 sheet，帧名以 "类型_动作" 命名
import { frame } from './helpers.js';

const slime0 = frame(14, 10, [
    '.....0000.....',
    '...00GGGG00...',
    '..0GGGGGGGG0..',
    '.0GG0GGGG0GG0.',
    '.0GG0GGGG0GG0.',
    '0GGGGGGGGGGGG0',
    '0GGLLGGGGGGGG0',
    '0gGGGGGGGGGGg0',
    '.0gggggggggg0.',
    '..0000000000..'
]);

const slime1 = frame(14, 10, [
    '..............',
    '..............',
    '..............',
    '....000000....',
    '..00GGGGGG00..',
    '.0GG0GGGG0GG0.',
    '0GGGGGGGGGGGG0',
    '0gggggggggggg0',
    '.000000000000.',
    '..............'
]);

const slime2 = frame(14, 10, [
    '......00......',
    '.....0GG0.....',
    '....0GGGG0....',
    '...0GGGGGG0...',
    '..0GG0GG0GG0..',
    '.0GGGGGGGGGG0.',
    '0GGLLGGGGGGGg0',
    '0gGGGGGGGGGg0.',
    '.0ggggggggg0..',
    '..000000000...'
]);

const bat0 = frame(16, 10, [
    '.00..........00.',
    '0PP0........0PP0',
    '0PPP0......0PPP0',
    '.0PPP0.00.0PPP0.',
    '..0PPPPPPPPPP0..',
    '...0PPPPPPPP0...',
    '....0PR0R0P0....',
    '.....0PPPP0.....',
    '......0000......',
    '................'
]);

const bat1 = frame(16, 10, [
    '................',
    '................',
    '......0000......',
    '.....0PPPP0.....',
    '....0PR0R0P0....',
    '...0PPPPPPPP0...',
    '..0PP0PPPP0PP0..',
    '.0PPP0.00.0PPP0.',
    '0PP0........0PP0',
    '00............00'
]);

const skeletonHead = [
    '.....0000.....',
    '....055550....',
    '...05555550...',
    '...05050550...',
    '...05555550...',
    '....055550....',
    '.....0550.....'
];

const skeletonIdle = frame(14, 26, [
    ...skeletonHead,
    '.....0440.....',
    '....055550....',
    '...05555550...',
    '...05055050...',
    '...05555550...',
    '...05055050...',
    '...05555550...',
    '....055550....',
    '.....0550.....',
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '...055.0550...',
    '...000.0000...'
]);

const skeletonWalk = frame(14, 26, [
    ...skeletonIdle.slice(0, 17),
    '...05..050....',
    '..05...050....',
    '..05....050...',
    '.055....0550..',
    '.000....0000..',
    '..............'
]);

// 举盾：盾在身前（右侧，3 像素宽 + 轮廓）
const skeletonGuard = frame(14, 26, [
    ...skeletonHead,
    '.....0440.0BB0',
    '....0555500BB0',
    '...05555550BB0',
    '...05055050BB0',
    '...05555550BB0',
    '...05055050BB0',
    '...05555550BB0',
    '....0555500BB0',
    '.....0550.0BB0',
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '....05.050....',
    '...055.0550...',
    '...000.0000...',
    '..............'
]);

// 砍击：盾放低，锈剑向前
const skeletonAttack = frame(14, 26, [
    ...skeletonHead,
    '.....0440.....',
    '....055550....',
    '...05555503330',
    '...05055050330',
    '...05555550030',
    '...05055050...',
    '...05555550...',
    '....0555500BB0',
    '.....05500BBB0',
    '....05.050BBB0',
    '....05.050BBB0',
    '....05.0500BB0',
    '....05.050....',
    '...055.0550...',
    '...000.0000...',
    '..............'
]);

const throwerIdle = frame(14, 24, [
    '......0000....',
    '.....0aaaa0...',
    '.0.0aAAAAa0.0i',
    '.0a0aA0A0Aa0ai',
    '.0.0aAAAAa0.0K',
    '...0aAAAAa0..K',
    '....0aaaa0...K',
    '.....0440....K',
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
    '..............',
    '..............'
]);

const throwerThrow = frame(14, 24, [
    '......0000....',
    '.....0aaaa0...',
    '.0.0aAAAAa0...',
    '.0a0aA0A0Aa0..',
    '.0.0aAAAAa0...',
    '...0aAAAAa0...',
    '....0aaaa0....',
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
    '..............',
    '..............'
]);

const plantIdle = frame(14, 16, [
    '.....0000.....',
    '...00RRRR00...',
    '..0RRRRRRRR0..',
    '.0RR0RRRR0RR0.',
    '.0RRRR00RRRR0.',
    '.0RRRR00RRRR0.',
    '..0RRRRRRRR0..',
    '...00RRRR00...',
    '.....0gg0.....',
    '.0G0.0gg0.0G0.',
    '0GG0.0gg0.0GG0',
    '0GG0.0gg0.0GG0',
    '.00.00gg00.00.',
    '....0ggg0.....',
    '...0ggggg0....',
    '...0000000....'
]);

const plantOpen = frame(14, 16, [
    '.....0000.....',
    '..00RR00RR00..',
    '.0RRRR00RRRR0.',
    '0RR0RR00RR0RR0',
    '0RRRRR00RRRRR0',
    '0RRRRR00RRRRR0',
    '.0RRRR00RRRR0.',
    '..00RRRRRR00..',
    '.....0gg0.....',
    '.0G0.0gg0.0G0.',
    '0GG0.0gg0.0GG0',
    '0GG0.0gg0.0GG0',
    '.00.00gg00.00.',
    '....0ggg0.....',
    '...0ggggg0....',
    '...0000000....'
]);

const chargerBody = (legs) => frame(24, 16, [
    '........................',
    '......00000000..........',
    '....00KKKKKKKK00........',
    '...0KKKKKKKKKKKK0.......',
    '..0KKKKKKKKKKKKKK000....',
    '.0KKKKKKKKKKKKKKKKKK00..',
    '.0KK0KKKKKKKKKKKKKKKKK0.',
    '0KKKKKKKKKKKKKKKKKK0050.',
    '0KKKKKKKKKKKKKKKKK0.55..',
    '0kKKKKKKKKKKKKKKKKK0....',
    '.0kkKKKKKKKKKKKKKKK0....',
    '..0kkkkkkkkkkkkkk00.....',
    ...legs
]);

const chargerIdle = chargerBody([
    '..0kk0..0kk0..0kk0......',
    '..0kk0..0kk0..0kk0......',
    '.00000..00000..00000....',
    '........................'
]);

const chargerWalk = chargerBody([
    '.0kk0...0kk0..0kk0......',
    '..0kk0..0kk0...0kk0.....',
    '.00000..00000...00000...',
    '........................'
]);

const chargerCharge = frame(24, 16, [
    '........................',
    '........................',
    '....00000000............',
    '..00KKKKKKKK00..........',
    '.0KKKKKKKKKKKK000.......',
    '0KKKKKKKKKKKKKKKKK00....',
    '0KK0KKKKKKKKKKKKKKKK00..',
    '0KKKKKKKKKKKKKKKKKK050..',
    '0KKKKKKKKKKKKKKKKKK055..',
    '0kKKKKKKKKKKKKKKKKK0....',
    '0kkKKKKKKKKKKKKKKKK0....',
    '0kkkkkkkkkkkkkkkk00.....',
    '.0kk0.0kk0..0kk0........',
    '.0kk0.0kk0..0kk0........',
    '00000.00000..00000......',
    '........................'
]);

export const ENEMY_SPRITES = {
    slime: { name: 'slime', w: 14, h: 10, frames: { idle: slime0, squash: slime1, hop: slime2 } },
    bat: { name: 'bat', w: 16, h: 10, frames: { up: bat0, down: bat1 } },
    skeleton: { name: 'skeleton', w: 14, h: 26, frames: { idle: skeletonIdle, walk: skeletonWalk, guard: skeletonGuard, attack: skeletonAttack } },
    thrower: { name: 'thrower', w: 14, h: 24, frames: { idle: throwerIdle, throw: throwerThrow } },
    plant: { name: 'plant', w: 14, h: 16, frames: { idle: plantIdle, open: plantOpen } },
    charger: { name: 'charger', w: 24, h: 16, frames: { idle: chargerIdle, walk: chargerWalk, charge: chargerCharge } }
};
