// 可复现的伪随机数（xorshift32），关卡装饰与掉落使用固定种子，便于测试与录像复现
export function createRng(seed = 1) {
    let state = (seed >>> 0) || 1;

    return {
        next() {
            state ^= state << 13;
            state >>>= 0;
            state ^= state >>> 17;
            state ^= state << 5;
            state >>>= 0;
            return state / 4294967296;
        },
        int(min, max) {
            return min + Math.floor(this.next() * (max - min + 1));
        },
        range(min, max) {
            return min + this.next() * (max - min);
        },
        pick(list) {
            return list[Math.floor(this.next() * list.length)];
        }
    };
}

// 两个整数的稳定哈希，用于瓦片变化等与位置绑定、不需要真正随机的场合
export function hash2(x, y, salt = 0) {
    let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
