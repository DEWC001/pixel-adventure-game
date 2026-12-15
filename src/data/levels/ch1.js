// 第一章：苔林。1-1 教学关，1-2 树冠平台关，1-3 洞窟 + Boss 苔岩巨像
import { createLevelBuilder } from './builder.js';

export function build1_1() {
    const b = createLevelBuilder({ id: '1-1', name: '苔林入口', chapter: 1, theme: 'forest', cols: 240, height: 18, seed: 11 });

    b.block(0, 0, 2, 18);
    b.floor(2, 22, 15);
    b.spawn(4, 14);
    b.sign(7, 14, 'A / D 移动    K / W 跳跃');
    b.sign(12, 14, '空格 / J 攻击    L / Shift 冲刺');
    b.coinRow(9, 13, 3);
    b.enemy('slime', 17, 14);

    // 浅坑：掉下去没危险，练习跳跃
    b.floor(24, 4, 17);
    b.coinRow(25, 15, 2);
    b.floor(28, 14, 15);
    b.block(28, 12, 8, 2);
    b.sign(26, 14, '按住 S / ↓ 下蹲，可以钻进低洞');
    b.coinRow(29, 14, 5);
    b.enemy('slime', 33, 14);
    b.enemy('slime', 38, 14);

    // 台阶与蝙蝠
    b.floor(42, 10, 14);
    b.coinRow(44, 12, 4);
    b.enemy('bat', 49, 10);

    // 深坑 4 格：二段跳教学
    b.sign(51, 13, '空中再按一次跳跃 = 二段跳');
    b.floor(56, 16, 13);
    b.oneway(59, 10, 4);
    b.coinRow(59, 9, 4);
    b.oneway(65, 7, 4);
    b.coinRow(65, 6, 4);
    b.crystal(66, 4);
    b.enemy('skeleton', 69, 12);
    b.checkpoint(71, 12);

    // 下坡与尖刺
    b.floor(72, 6, 14);
    b.floor(78, 6, 15);
    b.floor(84, 4, 15);
    b.spikes(84, 14, 4);
    b.oneway(83, 12, 6);
    b.coinRow(84, 11, 4);
    b.floor(88, 12, 15);
    b.sign(90, 14, 'S + K 从单向平台向下跳');
    b.enemy('thrower', 95, 14);

    // 6 格深坑：冲刺教学
    b.sign(99, 14, 'L / Shift 冲刺可以跨过更宽的沟');
    b.floor(106, 20, 15);
    b.spring(109, 14);
    b.oneway(108, 8, 3);
    b.oneway(113, 6, 3);
    b.coinRow(108, 7, 3);
    b.coinRow(113, 5, 3);
    b.crystal(114, 4);
    b.enemy('bat', 116, 9);
    b.enemy('bat', 120, 8);
    b.checkpoint(123, 14);

    // 易碎墙与炮台花
    b.floor(126, 24, 15);
    b.sign(129, 14, '冲刺或攻击可以打碎木箱');
    b.breakable(132, 12, 2, 3);
    b.enemy('plant', 138, 14);
    b.enemy('slime', 142, 14);
    b.enemy('slime', 145, 14);
    b.potion(144, 13);
    b.enemy('skeleton', 148, 14);

    // 平台跳跃段
    b.floor(150, 4, 15);
    b.floor(154, 15, 17);
    b.oneway(155, 13, 3);
    b.oneway(160, 11, 3);
    b.oneway(165, 13, 3);
    b.coinRow(155, 12, 3);
    b.coinRow(160, 10, 3);
    b.coinRow(165, 12, 3);
    b.floor(169, 20, 15);
    b.enemy('thrower', 176, 14);
    b.enemy('bat', 180, 10);
    b.oneway(174, 12, 4);

    // 隐藏水晶：单向平台下的凹槽
    b.oneway(184, 14, 6);
    b.floor(184, 6, 17);
    b.crystal(186, 15);
    b.sign(190, 14, '传闻有水晶藏在平台之下');

    // 终点前的台阶
    b.floor(190, 20, 15);
    b.floor(203, 3, 15);
    b.spikes(203, 14, 3);
    b.floor(210, 10, 14);
    b.checkpoint(212, 13);
    b.floor(220, 10, 13);
    b.goal(232, 12);
    b.floor(230, 10, 13);

    return b.build();
}

export function build1_2() {
    const b = createLevelBuilder({ id: '1-2', name: '树冠之间', chapter: 1, theme: 'forest', cols: 260, height: 24, seed: 23 });

    b.block(0, 0, 2, 24);
    b.floor(2, 30, 20);
    b.spawn(4, 19);
    b.sign(7, 19, '沿着树冠往上跳，上面有意想不到的东西');
    b.coinRow(10, 18, 3);
    b.enemy('slime', 16, 19);
    b.enemy('slime', 22, 19);
    b.potion(26, 18);

    // 攀爬段
    b.floor(32, 26, 20);
    b.enemy('bat', 40, 14);
    b.oneway(36, 17, 4);
    b.oneway(42, 14, 4);
    b.oneway(48, 11, 4);
    b.oneway(54, 8, 4);
    b.coinRow(36, 16, 4);
    b.coinRow(42, 13, 4);
    b.coinRow(48, 10, 4);
    b.coinRow(54, 7, 4);
    b.crystal(55, 6);

    // 高空跨沟：冲刺到对面树冠
    b.sign(57, 7, '冲刺 (L/Shift) 飞到对面的树冠');
    b.oneway(64, 8, 4);
    b.enemy('bat', 62, 5);
    b.mover(70, 8, 3, 0, -3, 180);
    b.oneway(76, 6, 4);
    b.crystal(78, 4);
    b.coinRow(76, 5, 4);

    // 下降
    b.oneway(82, 9, 3);
    b.oneway(87, 12, 3);
    b.oneway(92, 15, 3);
    b.floor(96, 30, 20);
    b.checkpoint(100, 19);
    b.enemy('thrower', 105, 19);
    b.enemy('slime', 112, 19);
    b.coinArc(108, 18, 5);

    // 高地与深坑
    b.block(116, 17, 10, 2);
    b.sign(114, 19, '按住 S / ↓ 下蹲钻低洞');
    b.coinRow(117, 19, 8);
    b.floor(132, 20, 18);
    b.enemy('skeleton', 140, 17);
    b.enemy('plant', 147, 17);
    b.floor(158, 24, 20);
    b.enemy('bat', 165, 13);
    b.enemy('bat', 172, 12);
    b.oneway(162, 16, 4);
    b.oneway(168, 13, 4);
    b.coinRow(162, 15, 4);
    b.coinRow(168, 12, 4);
    b.crystal(170, 10);

    // 横向移动平台
    b.mover(186, 17, 3, 4, 0, 200);
    b.oneway(196, 14, 4);
    b.oneway(202, 11, 4);
    b.coinRow(196, 13, 4);
    b.coinRow(202, 10, 4);

    // 高台
    b.floor(206, 20, 16);
    b.checkpoint(208, 15);
    b.enemy('skeleton', 214, 15);
    b.enemy('thrower', 220, 15);
    b.potion(216, 14);

    // 终点
    b.floor(232, 28, 18);
    b.enemy('slime', 240, 17);
    b.enemy('slime', 245, 17);
    b.oneway(248, 15, 3);
    b.coinRow(248, 14, 3);
    b.goal(254, 17);

    return b.build();
}

export function build1_3() {
    const b = createLevelBuilder({ id: '1-3', name: '根须洞窟', chapter: 1, theme: 'forest', cols: 200, height: 20, seed: 37 });

    b.block(0, 0, 2, 20);
    b.block(2, 0, 198, 2);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '洞窟里到处是尖刺，小心脚下');
    b.coinRow(12, 14, 4);
    b.enemy('slime', 18, 15);

    b.floor(32, 6, 16);
    b.spikes(34, 15, 2);
    b.oneway(33, 13, 4);
    b.floor(38, 20, 16);
    b.enemy('skeleton', 46, 15);
    b.enemy('bat', 52, 11);

    // 竖井攀爬
    b.floor(58, 24, 16);
    b.oneway(60, 13, 3);
    b.oneway(66, 10, 3);
    b.oneway(61, 7, 3);
    b.oneway(67, 4, 3);
    b.coinRow(60, 12, 3);
    b.coinRow(66, 9, 3);
    b.block(70, 6, 14, 1);
    b.enemy('bat', 72, 3);
    b.enemy('bat', 78, 4);
    b.oneway(86, 9, 3);
    b.oneway(91, 12, 3);
    b.floor(88, 24, 16);
    b.checkpoint(90, 15);
    b.enemy('plant', 100, 15);
    b.enemy('slime', 106, 15);

    // 木箱墙
    b.block(102, 13, 10, 2);
    b.sign(100, 15, '按住 S / ↓ 下蹲钻低洞');
    b.coinRow(103, 15, 6);
    b.floor(112, 30, 16);
    b.sign(115, 15, '木箱挡住了去路');
    b.breakable(118, 13, 2, 3);
    b.enemy('skeleton', 126, 15);
    b.floor(130, 3, 16);
    b.spikes(130, 15, 3);
    b.oneway(129, 13, 5);
    b.coinRow(129, 12, 5);

    // Boss 竞技场
    b.floor(142, 8, 16);
    b.checkpoint(144, 15);
    b.sign(147, 15, '前方传来沉重的脚步声……');
    b.floor(150, 50, 16);
    b.boss('golem', 176, 16, 150, 200);

    return b.build();
}

export const CHAPTER1 = [build1_1(), build1_2(), build1_3()];
