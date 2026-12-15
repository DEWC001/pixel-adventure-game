// 排行榜系统模块

/**
 * 排行榜数据结构
 * @typedef {Object} RankingEntry
 * @property {string} name - 玩家名称
 * @property {number} time - 通关时间（秒）
 * @property {number} score - 最终分数
 * @property {string} date - 游戏日期
 */

// 排行榜数据
let rankings = [];
const MAX_RANKINGS = 10; // 最多显示10条记录

function normalizeRankings(data) {
    if (!Array.isArray(data)) return [];
    return data
        .filter(entry => entry && typeof entry.name === 'string' && entry.name.trim().length > 0 && Number.isFinite(entry.time) && Number.isFinite(entry.score))
        .map(entry => ({
            name: entry.name.slice(0, 20),
            time: Math.max(0, Math.floor(entry.time)),
            score: Math.max(0, Math.floor(entry.score)),
            date: typeof entry.date === 'string' ? entry.date : ''
        }));
}

function sortRankings(list) {
    // 用时越短越靠前；用时相同时金币更多者靠前
    return list.sort((a, b) => a.time - b.time || b.score - a.score);
}

/**
 * 加载排行榜数据
 */
export function loadRankings() {
    try {
        const storedRankings = localStorage.getItem('gameRankings');
        rankings = storedRankings ? normalizeRankings(JSON.parse(storedRankings)) : [];
    } catch (error) {
        console.error('Failed to load rankings:', error);
        rankings = [];
    }
}

/**
 * 保存排行榜数据
 */
export function saveRankings() {
    try {
        localStorage.setItem('gameRankings', JSON.stringify(rankings));
    } catch (error) {
        console.error('Failed to save rankings:', error);
    }
}

/**
 * 添加新的排行榜记录
 * @param {string} name - 玩家名称
 * @param {number} time - 通关时间（秒）
 * @param {number} score - 最终分数
 */
export function addRanking(name, time, score) {
    const newRanking = {
        name: (name || '无名勇者').slice(0, 20),
        time: Math.max(0, Math.floor(Number(time) || 0)),
        score: Math.max(0, Math.floor(Number(score) || 0)),
        date: new Date().toISOString().split('T')[0]
    };

    rankings.push(newRanking);
    rankings = sortRankings(rankings);

    // 只保留前MAX_RANKINGS条记录
    if (rankings.length > MAX_RANKINGS) {
        rankings = rankings.slice(0, MAX_RANKINGS);
    }

    saveRankings();
}

/**
 * 获取排行榜数据
 * @returns {Array<RankingEntry>} 排行榜数据
 */
export function getRankings() {
    return rankings;
}

/**
 * 清空排行榜数据
 */
export function clearRankings() {
    rankings = [];
    saveRankings();
}

// 初始加载排行榜数据
loadRankings();
