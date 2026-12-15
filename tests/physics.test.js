import test from 'node:test';
import assert from 'node:assert/strict';
import { moveEntityWithPlatforms } from '../src/physics.js';

const platform = { x: 0, y: 100, width: 300, height: 20 };

function makeEntity(overrides = {}) {
    return {
        x: 50,
        y: 0,
        width: 32,
        height: 48,
        velocityX: 0,
        velocityY: 0,
        ...overrides
    };
}

test('下落实体落在平台顶部', () => {
    const entity = makeEntity({ y: 45, velocityY: 10 });
    const landed = moveEntityWithPlatforms(entity, [platform], { gravity: 1, worldWidth: 800 });

    assert.equal(landed, true);
    assert.equal(entity.y, platform.y - entity.height);
    assert.equal(entity.velocityY, 0);
});

test('从平台下方向上跳时可以穿过平台', () => {
    const entity = makeEntity({ y: 120, velocityY: -15 });
    const landed = moveEntityWithPlatforms(entity, [platform], { gravity: 1, worldWidth: 800 });

    assert.equal(landed, false);
    assert.equal(entity.y, 120 - 15 + 1);
});

test('平台下方下落的实体不会被平台接住', () => {
    const entity = makeEntity({ y: 150, velocityY: 5 });
    const landed = moveEntityWithPlatforms(entity, [platform], { gravity: 1, worldWidth: 800 });

    assert.equal(landed, false);
    assert.equal(entity.velocityY, 6);
});

test('高速下落穿过多个平台时落在最高的那一块上', () => {
    const entity = makeEntity({ y: 0, velocityY: 400 });
    const platforms = [
        { x: 0, y: 300, width: 300, height: 20 },
        { x: 0, y: 200, width: 300, height: 20 }
    ];

    const landed = moveEntityWithPlatforms(entity, platforms, { gravity: 0, worldWidth: 800 });

    assert.equal(landed, true);
    assert.equal(entity.y, 200 - entity.height);
});

test('水平方向会被限制在世界范围内', () => {
    const entity = makeEntity({ x: -50, velocityX: 0 });
    moveEntityWithPlatforms(entity, [], { gravity: 0, worldWidth: 800 });
    assert.equal(entity.x, 0);

    entity.x = 900;
    moveEntityWithPlatforms(entity, [], { gravity: 0, worldWidth: 800 });
    assert.equal(entity.x, 800 - entity.width);
});

test('站在平台顶部时每帧都会被稳定接住', () => {
    const entity = makeEntity({ y: platform.y - 48, velocityY: 0 });
    const landed = moveEntityWithPlatforms(entity, [platform], { gravity: 0.8, worldWidth: 800 });

    assert.equal(landed, true);
    assert.equal(entity.y, platform.y - 48);
    assert.equal(entity.velocityY, 0);
});
