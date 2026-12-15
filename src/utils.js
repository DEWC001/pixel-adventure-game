// 通用小工具

/**
 * 生成 [min, max] 之间的随机整数（包含两端）。
 * 当上限小于下限时返回 min，避免出现非法范围时产生 NaN。
 */
export function randomInt(min, max) {
    if (max < min) return Math.round(min);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function rectsOverlapX(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x;
}

export function rectsOverlap(a, b) {
    return rectsOverlapX(a, b) &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y;
}
