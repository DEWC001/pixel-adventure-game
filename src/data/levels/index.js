// 关卡注册表：顺序即解锁顺序
import { CHAPTER1 } from './ch1.js';
import { CHAPTER2 } from './ch2.js';
import { CHAPTER3 } from './ch3.js';
import { validateLevel } from './builder.js';

function buildAll() {
    return [...CHAPTER1, ...CHAPTER2, ...CHAPTER3];
}

export const LEVELS = buildAll();

export function getLevelIndex(id) {
    return LEVELS.findIndex(level => level.id === id);
}

export function getLevelById(id) {
    return LEVELS.find(level => level.id === id) || null;
}

/** 校验全部关卡，返回 { id, errors } 列表 */
export function validateAllLevels() {
    return LEVELS.map(level => ({ id: level.id, errors: validateLevel(level, LEVELS) }));
}
