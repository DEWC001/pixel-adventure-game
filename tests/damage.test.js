import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDamage, checkAttackRange } from '../src/damage.js';

test('伤害为攻击力加成加武器伤害，且至少为1', () => {
    const attacker = { attackPower: 2 };
    assert.equal(calculateDamage(attacker, {}, { damage: 3 }), 5);
    assert.equal(calculateDamage({ attackPower: 0 }, {}, { damage: 0 }), 1);
    assert.equal(calculateDamage({}, {}, null), 1);
});

test('攻击范围朝右时命中右侧目标', () => {
    const attacker = { x: 100, y: 100, width: 32, height: 48, facingLeft: false };
    const weapon = { range: 60 };
    assert.equal(checkAttackRange(attacker, { x: 150, y: 110, width: 40, height: 40 }, weapon), true);
    assert.equal(checkAttackRange(attacker, { x: 60, y: 110, width: 30, height: 40 }, weapon), false);
});

test('攻击范围朝左时命中左侧目标', () => {
    const attacker = { x: 100, y: 100, width: 32, height: 48, facingLeft: true };
    const weapon = { range: 60 };
    assert.equal(checkAttackRange(attacker, { x: 15, y: 110, width: 40, height: 40 }, weapon), true);
    assert.equal(checkAttackRange(attacker, { x: 150, y: 110, width: 40, height: 40 }, weapon), false);
});
