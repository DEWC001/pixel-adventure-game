// 商城升级规则（沿用旧版数值）
export const UPGRADE_RULES = {
    speed: {
        key: 'speed',
        label: '移动速度',
        baseCost: 100,
        costStep: 50,
        maxLevel: 4
    },
    jump: {
        key: 'jump',
        label: '跳跃高度',
        baseCost: 100,
        costStep: 50,
        maxLevel: 5
    },
    attack: {
        key: 'attack',
        label: '攻击力',
        baseCost: 120,
        costStep: 60,
        maxLevel: 5
    },
    maxHealth: {
        key: 'maxHealth',
        label: '最大生命',
        baseCost: 120,
        costStep: 60,
        maxLevel: 10
    }
};

export const UPGRADE_KEYS = ['speed', 'jump', 'attack', 'maxHealth'];

export function createUpgradeLevels() {
    return { speed: 0, jump: 0, attack: 0, maxHealth: 0 };
}

export function getUpgradeCost(type, levels) {
    const rule = UPGRADE_RULES[type];
    if (!rule) return Infinity;
    const level = levels?.[type] || 0;
    return rule.baseCost + rule.costStep * level;
}

export function isUpgradeMaxed(type, levels) {
    const rule = UPGRADE_RULES[type];
    if (!rule) return true;
    return (levels?.[type] || 0) >= rule.maxLevel;
}
