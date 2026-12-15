import test from 'node:test';
import assert from 'node:assert/strict';
import {
    bombs,
    generateFallingBomb,
    updateBombs,
    checkBombCollision,
    clearBombs
} from '../src/bombs.js';

test('炸弹数量受上限控制，并在当前视野附近生成', () => {
    clearBombs();
    for (let i = 0; i < 4; i++) {
        assert.equal(generateFallingBomb(2000, 1000, 0), true);
    }
    assert.equal(generateFallingBomb(2000, 1000, 0), false);
    assert.equal(bombs.length, 4);

    for (const bomb of bombs) {
        assert.ok(bomb.x >= 0);
        assert.ok(bomb.x <= 2000 - 32);
        assert.equal(bomb.y, 0);
    }
    clearBombs();
});

test('炸弹越过回收线后被移除', () => {
    clearBombs();
    generateFallingBomb(2000, 1000, 500);
    updateBombs(510);
    assert.equal(bombs.length, 1);
    updateBombs(510);
    assert.equal(bombs.length, 1);
    updateBombs(510);
    assert.equal(bombs.length, 0);
});

test('命中玩家后炸弹会被消耗', () => {
    clearBombs();
    generateFallingBomb(2000, 1000, 0);
    bombs[0].x = 100;
    bombs[0].y = 100;

    const hit = checkBombCollision({ x: 100, y: 100, width: 32, height: 48 });
    assert.ok(hit);
    assert.equal(bombs.length, 0);

    const missed = checkBombCollision({ x: 500, y: 500, width: 32, height: 48 });
    assert.equal(missed, null);
    clearBombs();
});
