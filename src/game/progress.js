// 进度存档：解锁、最佳时间、水晶、金币、升级、武器、设置。storage 可注入便于测试
export const SAVE_KEY = 'pixelAdventure.progress.v1';
export const MAX_POTIONS = 3;
export const BOARD_SIZE = 10;
export const LEVEL_COUNT_FALLBACK = 9; // 与 LEVELS 数量一致；cheats.js 在拿不到关卡表时使用

export function defaultProgress() {
    return {
        version: 1,
        name: '',
        coins: 0,
        unlocked: 1,
        best: {},
        crystals: {},
        boards: {},
        upgrades: { speed: 0, jump: 0, attack: 0, maxHealth: 0 },
        weapons: { fist: true },
        weapon: 'fist',
        potions: 0,
        cheats: { god: false, money: false, speed: false, moon: false, onehit: false },
        settings: { shake: true, sfx: true, bgm: true },
        totalDeaths: 0,
        totalClears: 0
    };
}

function mergeDefaults(saved) {
    const base = defaultProgress();
    if (!saved || typeof saved !== 'object') return base;
    const out = { ...base, ...saved };
    out.settings = { ...base.settings, ...(saved.settings || {}) };
    out.upgrades = { ...base.upgrades, ...(saved.upgrades || {}) };
    out.weapons = { ...base.weapons, ...(saved.weapons || {}) };
    out.best = { ...(saved.best || {}) };
    out.crystals = { ...(saved.crystals || {}) };
    out.boards = { ...(saved.boards || {}) };
    const savedCheats = saved.cheats || {};
    out.cheats = { ...base.cheats };
    for (const key of Object.keys(out.cheats)) out.cheats[key] = Boolean(savedCheats[key]);
    out.coins = Number.isFinite(out.coins) ? Math.max(0, Math.floor(out.coins)) : 0;
    out.unlocked = Number.isFinite(out.unlocked) ? Math.max(1, Math.floor(out.unlocked)) : 1;
    out.potions = Number.isFinite(out.potions) ? Math.max(0, Math.min(MAX_POTIONS, Math.floor(out.potions))) : 0;
    if (!out.weapons[out.weapon]) out.weapon = 'fist';
    return out;
}

export function loadProgress(storage) {
    try {
        const raw = storage ? storage.getItem(SAVE_KEY) : null;
        return mergeDefaults(raw ? JSON.parse(raw) : null);
    } catch (error) {
        console.warn('进度读取失败，使用默认进度', error);
        return defaultProgress();
    }
}

export function saveProgress(progress, storage) {
    if (!storage) return false;
    try {
        storage.setItem(SAVE_KEY, JSON.stringify(progress));
        return true;
    } catch (error) {
        console.warn('进度保存失败', error);
        return false;
    }
}

/** 结算一次通关：返回是否刷新最佳时间 */
export function recordLevelClear(progress, { levelId, time, coins = 0, crystals = [], deaths = 0, levelIndex = 0, name = '' }) {
    const previous = progress.best[levelId];
    const newBest = !Number.isFinite(previous) || time < previous;
    if (newBest) progress.best[levelId] = time;
    progress.coins += coins;
    progress.totalClears += 1;
    progress.totalDeaths += deaths;
    const owned = progress.crystals[levelId] || [false, false, false];
    crystals.forEach((c, i) => {
        if (c) owned[i] = true;
    });
    progress.crystals[levelId] = owned;
    progress.unlocked = Math.max(progress.unlocked, levelIndex + 2);

    const entry = { name: name || '无名勇者', time: Math.round(time * 100) / 100, coins, date: new Date().toISOString().slice(0, 10) };
    const board = (progress.boards[levelId] || []).slice();
    board.push(entry);
    board.sort((a, b) => a.time - b.time);
    progress.boards[levelId] = board.slice(0, BOARD_SIZE);
    return { newBest, best: progress.best[levelId], rank: board.indexOf(entry) + 1 };
}

function isInfiniteCoins(progress) {
    return Boolean(progress && progress.cheats && progress.cheats.money);
}

/** 是否付得起（无限金币作弊时永远付得起） */
export function canAfford(progress, cost) {
    return isInfiniteCoins(progress) || progress.coins >= cost;
}

/** 扣钱（无限金币作弊时不扣） */
export function payCoins(progress, cost) {
    if (!isInfiniteCoins(progress)) progress.coins = Math.max(0, progress.coins - cost);
}

export function buyUpgrade(progress, type, cost) {
    if (!canAfford(progress, cost)) return { ok: false, reason: '金币不足' };
    payCoins(progress, cost);
    progress.upgrades[type] = (progress.upgrades[type] || 0) + 1;
    return { ok: true, cost };
}

export function buyWeapon(progress, id, price) {
    if (progress.weapons[id]) return { ok: false, reason: '已拥有' };
    if (!canAfford(progress, price)) return { ok: false, reason: '金币不足' };
    payCoins(progress, price);
    progress.weapons[id] = true;
    progress.weapon = id;
    return { ok: true, cost: price };
}

export function buyPotion(progress, price) {
    if (progress.potions >= MAX_POTIONS) return { ok: false, reason: '药水已满' };
    if (!canAfford(progress, price)) return { ok: false, reason: '金币不足' };
    payCoins(progress, price);
    progress.potions += 1;
    return { ok: true, cost: price };
}

export function crystalCount(progress) {
    let n = 0;
    for (const list of Object.values(progress.crystals)) {
        n += list.filter(Boolean).length;
    }
    return n;
}
