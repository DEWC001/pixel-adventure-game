// 像素图构建辅助：行补齐、垂直拼接、整体平移、水平翻转

/** 把行数组补齐到 w×h；任何一行超过 w 直接抛错，避免错位静默传播 */
export function frame(w, h, rows) {
    const out = [];
    for (let i = 0; i < h; i++) {
        const row = rows[i] ?? '';
        if (row.length > w) {
            throw new Error(`sprite row ${i} too long (${row.length} > ${w}): "${row}"`);
        }
        out.push(row.padEnd(w, '.'));
    }
    return out;
}

export function stack(...blocks) {
    return blocks.flat();
}

/** 整体下移 dy 行：顶部补空行，底部裁掉 */
export function shiftDown(rows, dy) {
    const out = rows.slice();
    for (let i = 0; i < dy; i++) out.unshift('.'.repeat(rows[0]?.length || 0));
    return out.slice(0, rows.length);
}

/** 整体右移 dx 列 */
export function shiftRight(rows, dx) {
    return rows.map(row => row.slice(dx) + '.'.repeat(dx));
}

export function flipH(rows) {
    return rows.map(row => [...row].reverse().join(''));
}

/** 用字符映射重新上色（主题换色） */
export function remapRows(rows, map) {
    if (!map) return rows;
    return rows.map(row => [...row].map(ch => map[ch] || ch).join(''));
}

/** 把 overlay 叠到 base 上（overlay 中的 '.' 不覆盖） */
export function overlay(base, patch, ox, oy) {
    const out = base.map(row => [...row]);
    patch.forEach((row, y) => {
        [...row].forEach((ch, x) => {
            if (ch === '.') return;
            const ty = y + oy;
            const tx = x + ox;
            if (out[ty] && tx < out[ty].length) out[ty][tx] = ch;
        });
    });
    return out.map(row => row.join(''));
}
