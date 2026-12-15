import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneManager } from '../src/core/scene.js';

function scene(name, overlay = false) {
    const calls = [];
    const s = {
        name,
        overlay,
        calls,
        enter: () => calls.push('enter'),
        exit: () => calls.push('exit'),
        update: () => calls.push('update'),
        drawUI: () => calls.push('ui')
    };
    // 覆盖层没有世界层
    if (!overlay) s.drawWorld = () => calls.push('world');
    return s;
}

test('只绘制最上层完整场景及其上的覆盖层，营地不会被画在关卡上面', () => {
    const m = createSceneManager();
    const camp = scene('camp');
    const level = scene('level');
    const pause = scene('pause', true);
    m.push(camp);
    m.push(level);
    m.push(pause);
    camp.calls.length = 0;
    level.calls.length = 0;
    pause.calls.length = 0;
    m.drawWorld({});
    m.drawUI({});
    m.update({});
    assert.deepEqual(camp.calls, [], '被压在下面的营地不应再绘制或更新');
    assert.deepEqual(level.calls, ['world', 'ui'], '关卡应绘制世界与 HUD');
    assert.deepEqual(pause.calls, ['ui', 'update'], '覆盖层只绘制 UI 并接收更新');
    m.pop();
    level.calls.length = 0;
    pause.calls.length = 0;
    m.update({});
    assert.deepEqual(level.calls, ['update'], '关闭覆盖层后关卡恢复更新');
});

test('完整场景之间用替换导航，栈不会越堆越长', () => {
    const m = createSceneManager();
    const camp = scene('camp');
    m.push(camp);
    m.replace(scene('level'));
    assert.equal(m.size, 1);
    assert.deepEqual(camp.calls, ['enter', 'exit']);
    m.push(scene('results', true));
    assert.equal(m.size, 2);
    const staleLevel = m.stack[0];
    m.replace(scene('camp2'));
    assert.equal(m.size, 1, '结算面板回营地后栈里只剩营地，旧关卡要被清掉');
    assert.equal(m.top.name, 'camp2');
    assert.deepEqual(staleLevel.calls, ['enter', 'exit']);
});
