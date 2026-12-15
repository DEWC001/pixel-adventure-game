import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER_SHEET } from '../src/data/sprites/player.js';
import { ENEMY_SPRITES } from '../src/data/sprites/enemies.js';
import { ITEM_SPRITES } from '../src/data/sprites/items.js';
import { TILE_SPRITES, DECOR_SPRITES } from '../src/data/sprites/tiles.js';
import { WEAPON_SPRITES } from '../src/data/sprites/weapons.js';
import { PALETTE } from '../src/data/palette.js';

function checkFrame(name, w, h, rows) {
    assert.equal(rows.length, h, `${name} 行数应为 ${h}`);
    rows.forEach((row, i) => {
        assert.equal(row.length, w, `${name} 第 ${i} 行长度应为 ${w}`);
        for (const ch of row) {
            assert.ok(ch === '.' || PALETTE[ch], `${name} 第 ${i} 行出现未定义的调色板字符 "${ch}"`);
        }
    });
}

function checkSheet(label, w, h, frames) {
    for (const [name, rows] of Object.entries(frames)) checkFrame(`${label}/${name}`, w, h, rows);
}

test('勇者像素图：每帧 16×26 且只使用全局调色板', () => {
    checkSheet('player', PLAYER_SHEET.w, PLAYER_SHEET.h, PLAYER_SHEET.frames);
    for (const key of ['idle', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'jump', 'fall', 'dash', 'hurt', 'windup', 'strike', 'follow', 'up', 'down']) {
        assert.ok(PLAYER_SHEET.frames[key], `缺少帧 ${key}`);
    }
    for (const pose of ['windup', 'strike', 'follow', 'up', 'down']) {
        assert.ok(Array.isArray(PLAYER_SHEET.hands[pose]), `缺少手部锚点 ${pose}`);
    }
});

test('敌人像素图：尺寸与调色板合法', () => {
    for (const [id, sheet] of Object.entries(ENEMY_SPRITES)) {
        checkSheet(id, sheet.w, sheet.h, sheet.frames);
    }
});

test('道具 / 瓦片 / 装饰 / 武器像素图合法', () => {
    for (const [name, f] of Object.entries(ITEM_SPRITES.frames)) checkFrame(`items/${name}`, f.w, f.h, f.rows);
    for (const [name, f] of Object.entries(TILE_SPRITES.frames)) checkFrame(`tiles/${name}`, f.w, f.h, f.rows);
    for (const [name, f] of Object.entries(DECOR_SPRITES.frames)) checkFrame(`decor/${name}`, f.w, f.h, f.rows);
    for (const [id, s] of Object.entries(WEAPON_SPRITES)) {
        checkFrame(`weapon/${id}`, s.w, s.h, s.rows);
        assert.ok(s.pivot[0] < s.w && s.pivot[1] < s.h, `${id} 的 pivot 超出范围`);
    }
});
