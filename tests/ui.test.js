import test from 'node:test';
import assert from 'node:assert/strict';
import * as ui from '../src/ui.js';

const canvas = { width: 800, height: 600 };

function pressKey(key) {
    ui.handleKeyboardInput({ key, preventDefault() {} });
}

test('欢迎页输入名称后可以开始游戏', () => {
    assert.equal(ui.showWelcome, true);
    // 点击开始按钮但名称为空时不会开始
    ui.handleClick(400, 443, canvas, {});
    assert.equal(ui.showWelcome, true);

    for (const char of 'Hero') pressKey(char);
    assert.equal(ui.playerName, 'Hero');

    ui.handleClick(400, 443, canvas, {});
    assert.equal(ui.showWelcome, false);
});

test('商城按钮、升级按钮与关闭按钮的坐标一致', () => {
    const levels = { speed: 0, jump: 0, attack: 0, maxHealth: 0 };
    const state = { score: 500, playerHealth: 10, maxHealth: 10, upgradeLevels: levels };

    // 打开商城
    ui.handleClick(640, 40, canvas, state);
    assert.equal(ui.showShop, true);

    // 移动速度升级（第一行）
    const speedAction = ui.handleClick(285, 227, canvas, state);
    assert.deepEqual(speedAction, { action: 'upgrade', upgradeType: 'speed', cost: 100 });

    // 满级后不再返回购买动作
    const maxed = { ...levels, speed: 4 };
    assert.equal(ui.handleClick(285, 227, canvas, { ...state, upgradeLevels: maxed }), null);

    // 金币不足时不会购买
    assert.equal(ui.handleClick(285, 227, canvas, { ...state, score: 10 }), null);

    // 小刀（右侧第一行）
    assert.deepEqual(ui.handleClick(515, 227, canvas, state), {
        action: 'buyWeapon',
        weaponType: 'knife',
        cost: 200
    });

    // 满血时不能购买药水
    assert.equal(ui.handleClick(515, 371, canvas, state), null);
    // 受伤后可以购买药水
    assert.deepEqual(ui.handleClick(515, 371, canvas, { ...state, playerHealth: 5 }), {
        action: 'buyPotion',
        cost: 100
    });

    // 关闭商城
    ui.handleClick(400, 455, canvas, state);
    assert.equal(ui.showShop, false);
});

test('菜单、继续、排行榜与 Esc 面板逻辑', () => {
    // 打开暂停菜单
    ui.handleClick(740, 40, canvas, {});
    assert.equal(ui.showMenu, true);

    // 继续游戏
    ui.handleClick(400, 266, canvas, {});
    assert.equal(ui.showMenu, false);

    // Esc 打开菜单，再按一次关闭
    ui.togglePauseMenu();
    assert.equal(ui.showMenu, true);
    ui.togglePauseMenu();
    assert.equal(ui.showMenu, false);

    // 打开排行榜并通过关闭按钮关闭
    ui.handleClick(740, 560, canvas, {});
    assert.equal(ui.showRankings, true);
    ui.handleClick(400, 470, canvas, {});
    assert.equal(ui.showRankings, false);

    // 商城中按 Esc 只会关闭面板
    ui.handleClick(640, 40, canvas, {});
    assert.equal(ui.showShop, true);
    ui.togglePauseMenu();
    assert.equal(ui.showShop, false);
    assert.equal(ui.showMenu, false);
});

test('暂停菜单重新开始会返回 restart 动作', () => {
    ui.closePanels();
    ui.handleClick(740, 40, canvas, {});
    const action = ui.handleClick(400, 322, canvas, {});
    assert.deepEqual(action, { action: 'restart' });
    assert.equal(ui.showMenu, false);
});
