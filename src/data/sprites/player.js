// 勇者像素图：16×26，朝右。由头部 / 围巾 / 躯干 / 腿部拼装，围巾尾迹在渲染层用程序绘制
import { frame, stack, shiftDown, shiftRight } from './helpers.js';

const HEAD = [
    '................',
    '......0000......',
    '.....0hhhh0.....',
    '....0hhhhhh0....',
    '....0hhhhhh0....',
    '....0cccccc0....',
    '....0hsss0s0....',
    '....0hsssss0....',
    '.....0ssss0.....'
];

const HEAD_DASH = shiftRight(HEAD, 1);

const SCARF = '....0RRRRRR0....';

const T_STAND = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '...0sBBBBBBs0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

const T_RUN_A = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBs0...',
    '...0sBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

const T_RUN_B = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0sBBBBBBB0...',
    '...0BBBBBBBs0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

// 手在身后（挥剑前摇）
const T_WINDUP = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '..0sBBBBBBBB0...',
    '...0BBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

// 手向前伸出（命中帧）
const T_STRIKE = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBBs0..',
    '...0BBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

// 手落在前下方（收招）
const T_FOLLOW = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '...0BBBBBBBs0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

// 手举过头顶（上挑，包含围巾行）
const T_UP = [
    '....0RRRRRs0....',
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '...0sBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

// 手垂向下方（空中下劈）
const T_DOWN = [
    '....0BBBBBB0....',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBBs0...'
];

// 双手张开（受击）
const T_HURT = [
    '....0BBBBBB0....',
    '..s0BBBBBBBB0s..',
    '...0BBBBBBBB0...',
    '...0BBBBBBBB0...',
    '....0kkkkkk0....',
    '....0BBBBBB0....'
];

const L_STAND = [
    '...0222002220...',
    '...0222002220...',
    '...0222002220...',
    '...0222002220...',
    '...0222002220...',
    '...0KKK00KKK0...',
    '...0KKK00KKK0...',
    '..0KKKK00KKKK0..',
    '..000000000000..',
    '................'
];

// 近侧腿（亮）在前，远侧腿（暗）在后
const L_NEAR_FWD = [
    '...0112002220...',
    '..01120.02220...',
    '..01110.02220...',
    '.01110...02220..',
    '.01110...02220..',
    '.0kkk0...0KKK0..',
    '0kkkk0...0KKKK0.',
    '0kkkk0...0KKKK0.',
    '000000...000000.',
    '................'
];

const L_FAR_FWD = [
    '...0222001110...',
    '..02220.01110...',
    '..02220.01110...',
    '..02220...01110.',
    '..02220...01110.',
    '..0KKK0...0kkk0.',
    '.0KKKK0...0kkkk0',
    '.0KKKK0...0kkkk0',
    '.000000...000000',
    '................'
];

const L_PASS = [
    '....0220110.....',
    '....0220110.....',
    '....0220110.....',
    '....0220110.....',
    '....0220110.....',
    '....0KK0kk0.....',
    '...0KKKK0kkk0...',
    '...0KKKK0kkk0...',
    '...0000000000...',
    '................'
];

const L_JUMP = [
    '...0222002220...',
    '...0222.02220...',
    '...0KKK.0KKK0...',
    '..0KKKK.0KKKK0..',
    '..00000.000000..',
    '................',
    '................',
    '................',
    '................',
    '................'
];

const L_FALL = [
    '...0222002220...',
    '..02220.02220...',
    '..02220.02220...',
    '.02220..02220...',
    '.02220..02220...',
    '.0KKK0..0KKK0...',
    '0KKKK0..0KKKK0..',
    '0KKKK0..0KKKK0..',
    '000000..000000..',
    '................'
];

// 蹲姿：头/躯干整体下移，腿折叠，身高 14px
const CROUCH_HEAD = shiftDown(HEAD, 11);
const CROUCH_SCARF = '....0RRRRRR0....';
const CROUCH_TORSO = [
    '...0BBBBBBBB0...',
    '..0BBBBBBBBBB0..',
    '..0sBBBBBBBBs0..',
    '...0kkkkkkkk0...',
    '..0KKKK00KKKK0..'
];
const CROUCH_TORSO_B = [
    '...0BBBBBBBB0...',
    '..0BBBBBBBBBB0..',
    '..0sBBBBBBBBs0..',
    '...0kkkkkkkk0...',
    '.0KKK0..0KKKK0..'
];
const CROUCH_WINDUP = [
    '...0BBBBBBBB0...',
    '..0sBBBBBBBB0...',
    '...0BBBBBBBB0...',
    '...0kkkkkkkk0...',
    '..0KKKK00KKKK0..'
];
const CROUCH_STRIKE = [
    '...0BBBBBBBB0...',
    '..0BBBBBBBBs0...',
    '...0BBBBBBBB0...',
    '...0kkkkkkkk0...',
    '..0KKKK00KKKK0..'
];

// 冲刺：双腿向后拖
const L_DASH = [
    '...0222002220...',
    '..0112.002220...',
    '.0111.0022220...',
    '.0kkk.00KKKK0...',
    '0kkkk0.0KKKK0...',
    '000000.000000...',
    '................',
    '................',
    '................',
    '................'
];

const W = 16;
const H = 26;

function upper(head, torso) {
    return stack(head, [SCARF], torso);
}

function pose(head, torso, legs, bob = 0) {
    const top = bob ? shiftDown(upper(head, torso), 1) : upper(head, torso);
    const legsRows = bob ? legs.slice(0, 9) : legs;
    return frame(W, H, stack(top, legsRows));
}

const frames = {
    idle: pose(HEAD, T_STAND, L_STAND),
    idle2: pose(HEAD, T_STAND, L_STAND, 1),
    run0: pose(HEAD, T_RUN_A, L_NEAR_FWD),
    run1: pose(HEAD, T_RUN_A, L_NEAR_FWD, 1),
    run2: pose(HEAD, T_RUN_B, L_PASS),
    run3: pose(HEAD, T_RUN_B, L_FAR_FWD),
    run4: pose(HEAD, T_RUN_B, L_FAR_FWD, 1),
    run5: pose(HEAD, T_RUN_A, L_PASS),
    jump: pose(HEAD, T_RUN_B, L_JUMP),
    fall: pose(HEAD, T_RUN_A, L_FALL),
    dash: pose(HEAD_DASH, T_WINDUP, L_DASH),
    hurt: pose(HEAD, T_HURT, L_FALL),
    windup: pose(HEAD, T_WINDUP, L_FAR_FWD),
    windup_air: pose(HEAD, T_WINDUP, L_JUMP),
    strike: pose(HEAD, T_STRIKE, L_NEAR_FWD),
    strike_air: pose(HEAD, T_STRIKE, L_JUMP),
    follow: pose(HEAD, T_FOLLOW, L_NEAR_FWD),
    follow_air: pose(HEAD, T_FOLLOW, L_JUMP),
    up: pose(HEAD, T_UP, L_JUMP),
    down: pose(HEAD, T_DOWN, L_JUMP),
    crouch: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_TORSO)),
    crouchWalk0: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_TORSO)),
    crouchWalk1: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_TORSO_B)),
    crouch_windup: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_WINDUP)),
    crouch_strike: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_STRIKE)),
    crouch_follow: frame(W, H, stack(CROUCH_HEAD, [CROUCH_SCARF], CROUCH_STRIKE))
};

// 各姿势的手部锚点（武器握点），单位为精灵像素
const hands = {
    idle: [11.5, 13.5],
    run: [11.5, 13.5],
    windup: [3.5, 12.5],
    strike: [12.5, 12.5],
    follow: [11.5, 13.5],
    up: [10.5, 9.5],
    down: [11.5, 15.5],
    crouch: [11.5, 23.5],
    crouch_windup: [3.5, 22.5],
    crouch_strike: [12.5, 22.5],
    crouch_follow: [11.5, 23.5]
};

// 围巾根部（颈部）位置
const scarfRoot = [6.5, 9.5];

export const PLAYER_SHEET = { name: 'player', w: W, h: H, frames, hands, scarfRoot };
