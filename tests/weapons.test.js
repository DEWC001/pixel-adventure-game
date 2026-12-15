import test from 'node:test';
import assert from 'node:assert/strict';
import { weaponTypes, weaponPrices, createWeapon } from '../src/weapons.js';

test('每种武器都有攻击间隔与挥砍时长', () => {
    for (const [type, stats] of Object.entries(weaponTypes)) {
        const weapon = createWeapon(type);
        assert.equal(weapon.type, type);
        assert.equal(weapon.damage, stats.damage);
        assert.ok(weapon.cooldown > 0);
        assert.ok(weapon.swingDuration > 0);
    }
});

test('空手耐久无限，其他武器耐久有限', () => {
    assert.equal(createWeapon('fist').durability, Infinity);
    assert.equal(Number.isFinite(createWeapon('knife').durability), true);
    assert.equal(Number.isFinite(createWeapon('greatsword').durability), true);
    assert.equal(Number.isFinite(createWeapon('spear').durability), true);
});

test('未知武器类型回退为空手且范围与空手一致', () => {
    const weapon = createWeapon('not-a-weapon');
    assert.equal(weapon.type, 'fist');
    assert.equal(weapon.range, weaponTypes.fist.range);
    assert.equal(weapon.damage, weaponTypes.fist.damage);
});

test('商店中三种武器都有价格', () => {
    assert.deepEqual(Object.keys(weaponPrices).sort(), ['greatsword', 'knife', 'spear']);
    assert.equal(weaponPrices.knife, 200);
    assert.equal(weaponPrices.greatsword, 400);
    assert.equal(weaponPrices.spear, 800);
});
