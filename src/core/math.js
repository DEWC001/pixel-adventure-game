export function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

export function sign(value) {
    return value < 0 ? -1 : value > 0 ? 1 : 0;
}

/** 让 current 以最多 step 的步长逼近 target */
export function approach(current, target, step) {
    if (current < target) return Math.min(current + step, target);
    if (current > target) return Math.max(current - step, target);
    return target;
}

export function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

export function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** 距离衰减系数：0 时为 1，到达 range 时为 0 */
export function falloff(distance, range) {
    if (range <= 0) return 0;
    return clamp(1 - distance / range, 0, 1);
}

export function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    const millis = Math.floor((Math.max(0, seconds || 0) - total) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(2, '0')}`;
}
