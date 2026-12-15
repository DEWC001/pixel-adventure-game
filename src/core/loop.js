// 固定步长主循环：物理始终按 60Hz 推进，渲染按剩余时间做插值，高刷新率屏幕上动作依然顺滑
export function createLoop({ stepsPerSecond = 60, maxSteps = 5 } = {}) {
    const stepMs = 1000 / stepsPerSecond;
    let last = 0;
    let accumulator = 0;

    return {
        stepMs,
        reset() {
            last = 0;
            accumulator = 0;
        },
        /**
         * @param {number} now requestAnimationFrame 时间戳
         * @param {() => void} update 固定步进更新
         * @param {(alpha: number) => void} render 渲染，alpha ∈ [0,1) 为插值系数
         */
        frame(now, update, render) {
            if (!last) last = now;
            // 切后台再回来时不追加大段时间，避免角色瞬移
            const delta = Math.min(now - last, 100);
            last = now;
            accumulator += delta;

            let steps = 0;
            while (accumulator >= stepMs && steps < maxSteps) {
                update();
                accumulator -= stepMs;
                steps++;
            }
            if (steps === maxSteps) accumulator = 0;

            render(accumulator / stepMs);
        }
    };
}
