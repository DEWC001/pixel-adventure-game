// 作弊码：纯逻辑，不依赖 DOM。界面在 src/scenes/cheatOverlay.js
import { MAX_POTIONS, LEVEL_COUNT_FALLBACK } from './progress.js';
import { WEAPONS } from '../data/weapons.js';

export const SPEED_CHEAT_MUL = 1.6;
export const MOON_JUMP_MUL = 1.25;
export const MOON_GRAVITY_MUL = 0.65;
export const ONEHIT_DAMAGE_MUL = 99;

export const CHEATS = [
    { code: 'GODMODE', aliases: ['GOD', 'IDDQD'], id: 'god', name: '无敌', kind: 'toggle', desc: '不受任何伤害，掉坑与尖刺都不判定死亡' },
    { code: 'MONEY', aliases: ['GOLD', 'RICH'], id: 'money', name: '无限金币', kind: 'toggle', desc: '金币显示为 ∞，营地消费不扣钱' },
    { code: 'SPEED', aliases: ['FAST'], id: 'speed', name: '疾风', kind: 'toggle', desc: '移动速度 ×1.6' },
    { code: 'MOON', aliases: ['JUMP', 'LOWGRAV'], id: 'moon', name: '月面跳', kind: 'toggle', desc: '跳得更高（×1.25）、下落更慢（×0.65）' },
    { code: 'ONEHIT', aliases: ['KILL', 'KILLALL'], id: 'onehit', name: '一击必杀', kind: 'toggle', desc: '攻击伤害 ×99' },
    { code: 'UNLOCKALL', aliases: ['UNLOCK', 'OPEN'], id: 'unlock', name: '解锁全部关卡', kind: 'instant', desc: '九关直接可选' },
    { code: 'FULLHEAL', aliases: ['HEAL', 'FULL'], id: 'heal', name: '补给', kind: 'instant', desc: '回满生命与武器耐久，药水补到 3 瓶' }
];

export function defaultCheats() {
    return { god: false, money: false, speed: false, moon: false, onehit: false };
}

/** 输入归一化：只保留字母数字并转大写（允许玩家输入空格 / 连字符） */
export function normalizeCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function findCheat(raw) {
    const code = normalizeCode(raw);
    if (!code) return null;
    for (const cheat of CHEATS) {
        if (cheat.code === code || cheat.aliases.includes(code)) return cheat;
    }
    return null;
}

export function isCheatOn(progress, id) {
    return Boolean(progress && progress.cheats && progress.cheats[id]);
}

/** 当前作弊状态折算成数值倍率 */
export function getCheatEffects(cheats) {
    const c = cheats || {};
    return {
        speedMul: c.speed ? SPEED_CHEAT_MUL : 1,
        jumpMul: c.moon ? MOON_JUMP_MUL : 1,
        gravityMul: c.moon ? MOON_GRAVITY_MUL : 1,
        damageMul: c.onehit ? ONEHIT_DAMAGE_MUL : 1,
        god: Boolean(c.god)
    };
}

export function activeCheatNames(cheats) {
    return CHEATS.filter(cheat => cheat.kind === 'toggle' && cheats && cheats[cheat.id]).map(cheat => cheat.name);
}

/**
 * 提交一个作弊码。
 * @param {string} raw 玩家输入
 * @param {{progress: object, level?: object|null, levelCount?: number}} context level 为当前关卡运行时（可选）
 * @returns {{ok: boolean, message: string, cheat?: object, active?: boolean}}
 */
export function applyCheat(raw, context) {
    const { progress, level = null, levelCount = LEVEL_COUNT_FALLBACK } = context;
    const cheat = findCheat(raw);
    if (!cheat) {
        return { ok: false, message: `无效的作弊码：${normalizeCode(raw) || '（空）'}` };
    }
    if (!progress.cheats) progress.cheats = defaultCheats();

    if (cheat.kind === 'toggle') {
        const on = !progress.cheats[cheat.id];
        progress.cheats[cheat.id] = on;
        return { ok: true, active: on, cheat, message: `${cheat.name}：${on ? '已开启' : '已关闭'}` };
    }
    if (cheat.id === 'unlock') {
        progress.unlocked = Math.max(progress.unlocked || 1, levelCount);
        return { ok: true, cheat, message: `已解锁全部 ${levelCount} 关` };
    }
    if (cheat.id === 'heal') {
        if (level && level.player) {
            const player = level.player;
            player.hp = player.maxHp;
            const def = WEAPONS[player.weapon];
            if (def && Number.isFinite(def.durability)) player.durability = def.durability;
            level.potions = MAX_POTIONS;
        }
        progress.potions = MAX_POTIONS;
        return { ok: true, cheat, message: '生命、武器耐久与药水已补满' };
    }
    return { ok: false, message: '未知的作弊码' };
}
