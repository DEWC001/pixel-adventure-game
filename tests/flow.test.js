import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneManager } from '../src/core/scene.js';
import { createInput } from '../src/core/input.js';
import { defaultProgress } from '../src/game/progress.js';
import { createLevelScene } from '../src/scenes/level.js';
import { createResultsOverlay } from '../src/scenes/overlays.js';
import { LEVELS } from '../src/data/levels/index.js';
import { resyncSchedule } from '../src/engine/audio.js';

function makeHarness(levelId = '1-1') {
    const scenes = createSceneManager();
    const input = createInput(null);
    const g = {
        input,
        progress: defaultProgress(),
        save: () => {},
        audio: { playBgm() {}, stopBgm() {}, sfx() {}, setSettings() {} },
        pointer: { x: 0, y: 0, clicked: false },
        scenes,
        debug: false
    };
    scenes.push(createLevelScene(g), { levelId });
    return { g, scenes, input };
}

function resultsData(level, nextIndex = 1) {
    return {
        level,
        time: 95.2,
        coins: 61,
        crystals: [true, true, true],
        deaths: 3,
        newBest: true,
        best: 95.2,
        rank: 1,
        nextIndex
    };
}

// 结算面板按钮中心坐标
const NEXT_BTN = { x: 176, y: 204 };
const RETRY_BTN = { x: 244, y: 204 };
const CAMP_BTN = { x: 308, y: 204 };

function click(g, overlay, x, y) {
    g.pointer.x = x;
    g.pointer.y = y;
    g.pointer.clicked = true;
    overlay.update();
    g.pointer.clicked = false;
}

test('结算面板：点"下一关"进入下一关（回归：缺导入导致点击无反应）', () => {
    const { g, scenes } = makeHarness('1-1');
    const overlay = createResultsOverlay(g, resultsData(LEVELS[0], 1));
    scenes.push(overlay);
    assert.equal(scenes.size, 2);
    assert.doesNotThrow(() => click(g, overlay, NEXT_BTN.x, NEXT_BTN.y));
    assert.equal(scenes.size, 1, '旧关卡与结算面板都应被替换');
    assert.equal(scenes.top.getLevel().def.id, '1-2');
});

test('结算面板：按 Enter 也能进入下一关', () => {
    const { g, scenes, input } = makeHarness('1-1');
    const overlay = createResultsOverlay(g, resultsData(LEVELS[0], 1));
    scenes.push(overlay);
    input.keydown('Enter');
    overlay.update();
    input.tick();
    assert.equal(scenes.top.getLevel().def.id, '1-2');
});

test('结算面板："重试"回到同一关，"回营地"离开关卡', () => {
    const a = makeHarness('1-1');
    const ov1 = createResultsOverlay(a.g, resultsData(LEVELS[0], 1));
    a.scenes.push(ov1);
    click(a.g, ov1, RETRY_BTN.x, RETRY_BTN.y);
    assert.equal(a.scenes.size, 1);
    assert.equal(a.scenes.top.getLevel().def.id, '1-1');

    const b = makeHarness('1-1');
    const ov2 = createResultsOverlay(b.g, resultsData(LEVELS[0], 1));
    b.scenes.push(ov2);
    click(b.g, ov2, CAMP_BTN.x, CAMP_BTN.y);
    assert.equal(b.scenes.size, 1);
    assert.equal(typeof b.scenes.top.getLevel, 'undefined', '应回到营地而不是关卡');
});

test('最后一关结算：没有下一关时点空白处不会跳转', () => {
    const { g, scenes } = makeHarness('3-3');
    const lastIndex = LEVELS.length - 1;
    const overlay = createResultsOverlay(g, resultsData(LEVELS[lastIndex], LEVELS.length));
    scenes.push(overlay);
    click(g, overlay, NEXT_BTN.x, NEXT_BTN.y);
    assert.equal(scenes.size, 2, '越界索引不应替换场景');
    assert.equal(scenes.top, overlay, '仍停留在结算面板');
    assert.equal(scenes.stack[0].getLevel().def.id, '3-3');
});

test('音序器掉队（后台节流）时不补播积压音符', () => {
    // 正常节奏：下一次调度时间还领先当前时间，保持不变
    assert.equal(resyncSchedule(15.1, 15.0), 15.1);
    // 掉队：nextTime 远落后于现在（后台被节流后回来），直接对齐到现在附近，而不是把积压的音符全部补播
    const t = resyncSchedule(10.0, 15.0);
    assert.ok(t > 15.0 && t < 15.2, `应对齐到当前时间附近，实际 ${t}`);
    // 刚好略滞后（1 帧多）也视为掉队
    assert.ok(resyncSchedule(14.99, 15.0) > 15.0);
});
