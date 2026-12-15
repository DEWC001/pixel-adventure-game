// 商城升级规则

export const UPGRADE_RULES = {
    speed: {
        label: '移动速度 +2',
        baseCost: 100,
        costStep: 50,
        maxLevel: 4
    },
    jump: {
        label: '跳跃高度 +1',
        baseCost: 100,
        costStep: 50,
        maxLevel: 5
    },
    attack: {
        label: '攻击力 +1',
        baseCost: 120,
        costStep: 60,
        maxLevel: 5
    },
    maxHealth: {
        label: '最大生命值 +1',
        baseCost: 120,
        costStep: 60,
        maxLevel: 10
    }
};

export function createUpgradeLevels() {
    return {
        speed: 0,
        jump: 0,
        attack: 0,
        maxHealth: 0
    };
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
