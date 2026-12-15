// 第三章：暗影城堡。3-1 城墙，3-2 影之回廊，3-3 暗影王座 + Boss 暗影领主
import { createLevelBuilder } from './builder.js';

export function build3_1() {
    const b = createLevelBuilder({ id: '3-1', name: '暗影城墙', chapter: 3, theme: 'castle', cols: 260, height: 20, seed: 71 });

    b.block(0, 0, 2, 20);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '暗影城堡：精英敌人更强，掉落更多');
    b.coinRow(12, 14, 4);
    b.enemy('skeleton', 14, 15, { elite: true });
    b.enemy('bat', 20, 11);
    b.enemy('slime', 26, 15, { elite: true });

    // 城垛跳跃
    b.floor(32, 8, 16);
    b.floor(44, 8, 14);
    b.floor(56, 8, 12);
    b.floor(68, 8, 14);
    b.coinRow(44, 13, 4);
    b.coinRow(56, 11, 4);
    b.floor(80, 20, 16);
    b.checkpoint(82, 15);
    b.enemy('plant', 90, 15);
    b.enemy('bat', 94, 11);

    // 尖刺 + 平台
    b.floor(100, 20, 16);
    b.block(100, 13, 20, 2);
    b.sign(98, 15, '按住 S / ↓ 下蹲穿过通风道');
    b.coinRow(103, 15, 10);
    b.oneway(103, 13, 6);
    b.oneway(111, 13, 6);

    b.floor(128, 20, 13);
    b.enemy('thrower', 136, 12, { elite: true });
    b.enemy('skeleton', 142, 12, { elite: true });
    b.oneway(138, 10, 3);
    b.crystal(140, 9);

    // 下行与冲锋兽
    b.floor(148, 6, 15);
    b.floor(154, 6, 17);
    b.floor(160, 30, 17);
    b.checkpoint(162, 16);
    b.enemy('charger', 168, 16, { elite: true });
    b.enemy('charger', 180, 16, { elite: true });

    // 竖直攀爬
    b.oneway(192, 14, 3);
    b.oneway(198, 11, 3);
    b.oneway(204, 8, 3);
    b.oneway(210, 5, 3);
    b.crystal(211, 3);
    b.enemy('bat', 200, 8, { elite: true });
    b.enemy('bat', 206, 6, { elite: true });
    b.coinRow(198, 10, 3);
    b.coinRow(204, 7, 3);

    b.floor(214, 20, 16);
    b.checkpoint(216, 15);
    b.enemy('plant', 222, 15, { elite: true });
    b.enemy('skeleton', 228, 15, { elite: true });
    b.oneway(228, 13, 3);
    b.crystal(230, 12);

    b.floor(240, 20, 16);
    b.enemy('slime', 246, 15, { elite: true });
    b.goal(254, 15);

    return b.build();
}

export function build3_2() {
    const b = createLevelBuilder({ id: '3-2', name: '影之回廊', chapter: 3, theme: 'castle', cols: 260, height: 20, seed: 83 });

    b.block(0, 0, 2, 20);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '回廊里全是精英暗影守卫');
    b.coinRow(12, 14, 4);
    b.enemy('slime', 14, 15, { elite: true });
    b.enemy('bat', 22, 11, { elite: true });

    // 尖刺机关
    b.floor(32, 10, 16);
    b.block(32, 13, 10, 2);
    b.sign(30, 15, '按住 S / ↓ 下蹲钻通风道');
    b.coinRow(33, 15, 7);
    b.oneway(33, 13, 4);
    b.oneway(39, 12, 3);
    b.floor(42, 4, 16);
    b.mover(48, 14, 3, 0, -3, 160);
    b.floor(54, 20, 16);
    b.checkpoint(56, 15);
    b.enemy('skeleton', 62, 15, { elite: true });
    b.enemy('thrower', 68, 15, { elite: true });

    // 竖井
    b.floor(74, 16, 16);
    b.oneway(76, 13, 3);
    b.oneway(82, 10, 3);
    b.oneway(77, 7, 3);
    b.oneway(83, 4, 3);
    b.block(86, 4, 4, 1);
    b.crystal(88, 2);
    b.enemy('bat', 80, 6, { elite: true });
    b.oneway(92, 8, 3);
    b.oneway(97, 11, 3);
    b.floor(92, 20, 16);
    b.checkpoint(94, 15);
    b.enemy('plant', 100, 15, { elite: true });
    b.enemy('slime', 106, 15, { elite: true });

    // 冲刺链
    b.floor(112, 4, 16);
    b.floor(124, 4, 14);
    b.floor(136, 4, 14);
    b.floor(148, 24, 16);
    b.checkpoint(150, 15);
    b.enemy('charger', 156, 15, { elite: true });
    b.enemy('skeleton', 164, 15, { elite: true });
    b.enemy('bat', 168, 11);
    b.oneway(156, 13, 3);
    b.crystal(158, 12);

    b.floor(172, 4, 16);
    b.floor(182, 30, 16);
    b.enemy('thrower', 190, 15, { elite: true });
    b.enemy('skeleton', 196, 15, { elite: true });
    b.enemy('plant', 204, 15, { elite: true });

    b.floor(218, 42, 16);
    b.checkpoint(220, 15);
    b.enemy('charger', 226, 15, { elite: true });
    b.oneway(244, 13, 3);
    b.crystal(246, 11);
    b.goal(254, 15);

    return b.build();
}

export function build3_3() {
    const b = createLevelBuilder({ id: '3-3', name: '暗影王座', chapter: 3, theme: 'castle', cols: 180, height: 20, seed: 97 });

    b.block(0, 0, 2, 20);
    b.floor(2, 30, 16);
    b.spawn(4, 15);
    b.sign(8, 15, '王座就在前方，暗影领主在等你');
    b.coinRow(10, 14, 5);
    b.enemy('skeleton', 12, 15, { elite: true });
    b.enemy('bat', 18, 11, { elite: true });
    b.enemy('thrower', 24, 15, { elite: true });

    b.floor(32, 6, 14);
    b.floor(38, 4, 12);
    b.floor(42, 4, 14);
    b.floor(46, 24, 16);
    b.checkpoint(48, 15);
    b.enemy('charger', 54, 15, { elite: true });
    b.enemy('slime', 60, 15, { elite: true });
    b.enemy('skeleton', 66, 15, { elite: true });

    b.floor(70, 24, 16);
    b.block(70, 13, 10, 2);
    b.sign(68, 15, '按住 S / ↓ 下蹲穿过密道');
    b.coinRow(72, 15, 8);
    b.oneway(73, 13, 5);
    b.oneway(81, 13, 5);
    b.enemy('plant', 92, 15, { elite: true });

    b.floor(94, 6, 16);
    b.floor(106, 30, 16);
    b.checkpoint(108, 15);
    b.enemy('skeleton', 114, 15, { elite: true });
    b.enemy('thrower', 122, 15, { elite: true });
    b.enemy('charger', 130, 15, { elite: true });
    b.potion(118, 14);

    // 通往王座的台阶
    b.floor(136, 6, 14);
    b.floor(142, 6, 12);
    b.checkpoint(144, 11);
    b.floor(148, 32, 16);
    b.boss('shadowlord', 168, 16, 148, 180);

    return b.build();
}

export const CHAPTER3 = [build3_1(), build3_2(), build3_3()];
