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

export const CHAPTER1 = [build1_1()];
