import test from 'node:test';
import assert from 'node:assert/strict';
import {
    generateHealingPotion,
    updatePotions,
    potions,
    checkPotionCollision,
    clearPotions
} from '../src/potions.js';

test('药水会下落到平台并停留', () => {
    clearPotions();
    const potion = generateHealingPotion(100, 0);
    const platforms = [{ x: 0, y: 200, width: 400, height: 20 }];
    const config = { gravity: 0.8, gameWorldWidth: 800, gameWorldHeight: 3000 };

    for (let i = 0; i < 200; i++) {
        updatePotions(platforms, config);
        if (potion.onGround) break;
    }

    assert.equal(potion.onGround, true);
    assert.equal(potion.y, 200 - potion.height);
    assert.equal(potions.length, 1);
    clearPotions();
});

test('药水被拾取后从列表中移除', () => {
    clearPotions();
    const potion = generateHealingPotion(100, 100);
    const player = { x: 100, y: 100, width: 32, height: 48 };

    const picked = checkPotionCollision(player);
    assert.ok(picked);
    assert.equal(potions.length, 0);
    assert.equal(picked.healingAmount, 3);
    clearPotions();
});
