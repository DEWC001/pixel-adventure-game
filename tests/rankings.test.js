import test from 'node:test';
import assert from 'node:assert/strict';

test('排行榜会过滤非法数据、按时间排序并只保留前10名', async () => {
    const store = new Map();
    global.localStorage = {
        getItem: key => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, value)
    };

    store.set('gameRankings', JSON.stringify([
        { name: '慢速玩家', time: 100, score: 5000 },
        { name: '   ', time: 50, score: 1 }, // 空名称会被过滤
        { name: 'bad', time: 'oops', score: 100 }, // 非法数据会被过滤
        null
    ]));

    const rankings = await import('../src/rankings.js?rankings-test=1');

    assert.equal(rankings.getRankings().length, 1);
    assert.equal(rankings.getRankings()[0].name, '慢速玩家');

    for (let i = 0; i < 12; i++) {
        rankings.addRanking(`玩家${i}`, 60 - i, i * 10);
    }

    const result = rankings.getRankings();
    assert.equal(result.length, 10);
    // 新加入的最快记录是玩家11（49秒），应排在最前
    assert.equal(result[0].name, '玩家11');
    assert.ok(result[0].time <= result[result.length - 1].time);
    assert.ok(store.has('gameRankings'));
});

test('同名同时间的记录可以分别保存，分数更高者排前', async () => {
    const store = new Map();
    global.localStorage = {
        getItem: key => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, value)
    };

    const rankings = await import('../src/rankings.js?rankings-test=2');
    rankings.addRanking('勇者', 30, 100);
    rankings.addRanking('勇者', 30, 500);

    const result = rankings.getRankings();
    assert.equal(result.length, 2);
    assert.equal(result[0].score, 500);
});
