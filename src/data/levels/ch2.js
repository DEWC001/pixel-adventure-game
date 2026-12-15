// 第二章：遗迹。2-1 废弃矿坑，2-2 沉没回廊，2-3 守护者大厅 + Boss 遗迹守卫者
import { createLevelBuilder } from './builder.js';

export function build2_1() {
    const b = createLevelBuilder({ id: '2-1', name: '废弃矿坑', chapter: 2, theme: 'ruins', cols: 260, height: 22, seed: 41 });

    b.block(0, 0, 2, 22);
    b.floor(2, 34, 18);
    b.spawn(4, 17);
    b.sign(8, 17, '遗迹矿坑：冲锋兽会撞碎挡路的墙');
    b.coinRow(12, 16, 4);
    b.enemy('slime', 16, 17);
    b.enemy('charger', 24, 17);
    b.sign(27, 17, '冲刺 (L/Shift) 也能撞碎木箱');
    b.breakable(30, 15, 2, 3);

    // 尖刺与移动平台
    b.floor(36, 6, 18);
    b.spikes(38, 17, 3);
    b.oneway(37, 15, 4);
    b.mover(46, 16, 3, 3, 0, 180);
    b.mover(56, 14, 3, 0, -3, 150);
    b.mover(64, 16, 3, 3, 0, 180);
    b.coinRow(45, 14, 3);
    b.coinRow(63, 14, 3);
    b.floor(72, 24, 18);
    b.checkpoint(74, 17);
    b.enemy('thrower', 80, 17);
    b.coinArc(78, 16, 5);
    b.enemy('skeleton', 88, 17);

    // 弹簧
    b.floor(96, 30, 18);
    b.block(116, 15, 10, 2);
    b.sign(112, 17, '按住 S / ↓ 下蹲钻过低洞，S + 冲刺 = 滑铲');
    b.coinRow(118, 17, 7);
    b.spring(104, 17);
    b.oneway(102, 10, 3);
    b.oneway(108, 7, 3);
    b.crystal(109, 5);
    b.enemy('bat', 112, 9);
    b.enemy('bat', 118, 8);
    b.coinRow(102, 9, 3);
    b.coinRow(108, 6, 3);

    // 高地
    b.floor(130, 30, 16);
    b.checkpoint(132, 15);
    b.enemy('plant', 138, 15);
    b.enemy('charger', 146, 15);
    b.breakable(152, 13, 2, 3);
    b.potion(142, 14);

    // 下行台阶与尖刺
    b.floor(160, 6, 17);
    b.floor(166, 6, 18);
    b.floor(172, 6, 19);
    b.floor(178, 10, 19);
    b.spikes(180, 18, 4);
    b.oneway(179, 16, 4);
    b.coinRow(179, 15, 4);

    b.floor(188, 30, 18);
    b.enemy('skeleton', 196, 17);
    b.enemy('thrower', 204, 17);
    b.enemy('slime', 210, 17);
    b.oneway(198, 15, 3);
    b.crystal(200, 13);

    // 终点
    b.floor(224, 36, 18);
    b.checkpoint(226, 17);
    b.enemy('charger', 232, 17);
    b.enemy('skeleton', 240, 17);
    b.oneway(246, 15, 3);
    b.crystal(248, 14);
    b.goal(254, 17);

    return b.build();
}

export function build2_2() {
    const b = createLevelBuilder({ id: '2-2', name: '沉没回廊', chapter: 2, theme: 'ruins', cols: 260, height: 20, seed: 53 });

    b.block(0, 0, 2, 20);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '回廊的机关平台会不停移动');
    b.coinRow(12, 14, 4);
    b.enemy('slime', 14, 15);
    b.enemy('bat', 22, 11);

    // 移动平台链
    b.mover(36, 14, 3, 0, -2, 160);
    b.oneway(43, 12, 3);
    b.mover(50, 12, 3, 4, 0, 200);
    b.oneway(58, 10, 3);
    b.mover(66, 12, 3, 0, -3, 180);
    b.coinRow(43, 11, 3);
    b.coinRow(58, 9, 3);
    b.floor(76, 20, 16);
    b.checkpoint(78, 15);
    b.enemy('thrower', 84, 15);
    b.coinArc(82, 14, 5);

    // 尖刺回廊
    b.floor(96, 30, 16);
    b.block(96, 14, 12, 1);
    b.sign(98, 15, '按住 S / ↓ 下蹲钻低洞');
    b.coinRow(100, 15, 8);
    b.oneway(99, 13, 6);
    b.oneway(107, 13, 6);
    b.enemy('skeleton', 120, 15);
    b.checkpoint(122, 15);

    // 高台
    b.floor(132, 20, 13);
    b.enemy('skeleton', 140, 12);
    b.enemy('plant', 148, 12);
    b.oneway(144, 10, 3);
    b.crystal(146, 9);

    // 长沟：冲刺跳
    b.sign(150, 12, '冲刺中按跳跃可以飞得更远');
    b.floor(160, 24, 16);
    b.enemy('bat', 166, 11);
    b.enemy('bat', 172, 10);
    b.enemy('thrower', 176, 15);

    b.floor(190, 30, 16);
    b.checkpoint(192, 15);
    b.enemy('charger', 198, 15);
    b.enemy('skeleton', 206, 15);
    b.oneway(210, 13, 3);
    b.crystal(212, 12);

    // 上升平台
    b.mover(224, 14, 3, 0, -4, 200);
    b.oneway(231, 10, 3);
    b.oneway(237, 7, 3);
    b.crystal(238, 5);
    b.coinRow(231, 9, 3);

    b.floor(244, 16, 16);
    b.enemy('slime', 248, 15);
    b.goal(254, 15);

    return b.build();
}

export function build2_3() {
    const b = createLevelBuilder({ id: '2-3', name: '守护者大厅', chapter: 2, theme: 'ruins', cols: 200, height: 20, seed: 67 });

    b.block(0, 0, 2, 20);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '大厅深处有什么东西醒着');
    b.enemy('skeleton', 14, 15);
    b.enemy('thrower', 20, 15);
    b.coinRow(10, 14, 4);

    b.floor(32, 6, 14);
    b.enemy('plant', 34, 13);
    b.floor(38, 6, 16);
    b.spikes(39, 15, 3);
    b.oneway(38, 13, 5);
    b.floor(44, 26, 16);
    b.checkpoint(46, 15);
    b.enemy('skeleton', 52, 15);
    b.enemy('bat', 58, 11);
    b.enemy('charger', 64, 15);

    // 上升阶梯
    b.floor(70, 8, 14);
    b.floor(78, 8, 12);
    b.floor(86, 8, 10);
    b.enemy('thrower', 82, 11);
    b.enemy('thrower', 90, 9);
    b.coinRow(70, 13, 6);
    b.coinRow(78, 11, 6);
    b.coinRow(86, 9, 6);

    b.floor(94, 30, 16);
    b.block(100, 13, 10, 1);
    b.sign(97, 15, '按住 S / ↓ 下蹲钻低洞');
    b.coinRow(101, 15, 6);
    b.checkpoint(96, 15);
    b.enemy('slime', 100, 15);
    b.enemy('slime', 104, 15);
    b.enemy('skeleton', 110, 15);
    b.enemy('plant', 118, 15);
    b.potion(114, 14);

    b.floor(124, 10, 16);
    b.spikes(126, 15, 4);
    b.oneway(125, 13, 5);
    b.coinRow(125, 12, 5);

    // Boss 竞技场
    b.floor(134, 8, 16);
    b.checkpoint(136, 15);
    b.floor(142, 58, 16);
    b.boss('guardian', 176, 16, 142, 200);

    return b.build();
}

export const CHAPTER2 = [build2_1(), build2_2(), build2_3()];
