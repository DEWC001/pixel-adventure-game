import test from 'node:test';
import assert from 'node:assert/strict';
import {
    UPGRADE_RULES,
    createUpgradeLevels,
    getUpgradeCost,
    isUpgradeMaxed
} from '../src/upgrades.js';

test('升级等级从零开始', () => {
    assert.deepEqual(createUpgradeLevels(), {
        speed: 0,
        jump: 0,
        attack: 0,
        maxHealth: 0
    });
});

test('升级价格随等级递增', () => {
    const levels = createUpgradeLevels();
    assert.equal(getUpgradeCost('speed', levels), 100);
    levels.speed = 1;
    assert.equal(getUpgradeCost('speed', levels), 150);
    levels.speed = 3;
    assert.equal(getUpgradeCost('speed', levels), 250);
});

test('攻击与生命升级使用各自的价格规则', () => {
    const levels = createUpgradeLevels();
    assert.equal(getUpgradeCost('attack', levels), 120);
    assert.equal(getUpgradeCost('maxHealth', levels), 120);
    levels.attack = 2;
    levels.maxHealth = 2;
    assert.equal(getUpgradeCost('attack', levels), 240);
    assert.equal(getUpgradeCost('maxHealth', levels), 240);
});

test('达到最高等级后被标记为满级', () => {
    const levels = createUpgradeLevels();
    const maxSpeed = UPGRADE_RULES.speed.maxLevel;
    levels.speed = maxSpeed - 1;
    assert.equal(isUpgradeMaxed('speed', levels), false);
    levels.speed = maxSpeed;
    assert.equal(isUpgradeMaxed('speed', levels), true);
    assert.equal(isUpgradeMaxed('unknown', levels), true);
});
