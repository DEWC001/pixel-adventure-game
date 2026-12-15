// 主题定义：瓦片与装饰的换色映射、背景配色、视差层风格
// remap 的键是原字符，值是主题下替换成的字符

export const THEMES = {
    forest: {
        id: 'forest',
        name: '苔林',
        remap: {},
        fill: { base: 'K', speck: 'k', light: 'n' },
        outline: '#1a1a2e',
        sky: ['#1f6f8b', '#2a9d8f', '#8ecae6', '#bfe3f0'],
        far: '#2a7f8a',
        mid: '#1d5c63',
        near: '#16474d',
        haze: 'rgba(142, 202, 230, 0.25)',
        decor: ['tree', 'bush', 'tuft', 'flower', 'flowerBlue', 'rock', 'mushroom'],
        ambient: '#ffe9a8'
    },
    ruins: {
        id: 'ruins',
        name: '遗迹',
        remap: { G: 'y', L: 'Y', g: 'K', K: 'n', k: 'K', n: 'Y', R: 'O', r: 'o' },
        fill: { base: 'n', speck: 'K', light: 'Y' },
        outline: '#1a1a2e',
        sky: ['#3d3a5c', '#5e548e', '#9f86c0', '#dbe0f5'],
        far: '#4a4470',
        mid: '#352f5a',
        near: '#262246',
        haze: 'rgba(159, 134, 192, 0.25)',
        decor: ['pillar', 'rock', 'tuft', 'torch'],
        ambient: '#ffd166'
    },
    castle: {
        id: 'castle',
        name: '暗影城堡',
        remap: { G: 'P', L: 'p', g: '2', K: '3', k: '2', n: '4', R: 't', r: 'p', B: 'b', q: 'u', Q: 'U' },
        fill: { base: '3', speck: '2', light: '4' },
        outline: '#0d0d14',
        sky: ['#0b1030', '#1d2460', '#3f2b63', '#6d3b7a'],
        far: '#1a1f4d',
        mid: '#141838',
        near: '#0c1028',
        haze: 'rgba(111, 59, 122, 0.25)',
        decor: ['banner', 'torch', 'window'],
        ambient: '#9b5de5'
    }
};

export const THEME_ORDER = ['forest', 'ruins', 'castle'];
